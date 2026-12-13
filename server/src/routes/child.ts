import { Router } from 'express';
import type Database from 'better-sqlite3';
import {
  ALL_LESSONS,
  buildTargetedDrillText,
  calculateAccuracy,
  calculateNetWpm,
  getLessonById,
  getNextLesson,
  isLessonValidated,
  type ChildOverviewItem,
  type ChildProfileCard,
  type ChildStateResponse,
  type CompleteSessionPayload,
  type CompleteSessionResponse,
  type DailyProgressSummary,
  type HeartbeatPayload,
  type KeyboardLayoutId,
  type TargetedDrillResponse,
} from '../../../shared/src/index.js';
import {
  getAllUsers,
  getLessonProgressMap,
  getLocalDateStr,
  getRawSettings,
  getUserByIdOrDefault,
  shiftDateStr,
} from '../db.js';
import { calculateStreak } from '../streak.js';
import { maybeTriggerDailyNtfy } from '../ntfy.js';

export function getTopKeyErrors(
  db: Database.Database,
  userId: number,
  days: number,
  limit: number
): Array<{ char: string; count: number }> {
  const cutoffDate = shiftDateStr(getLocalDateStr(), -days);
  const cutoffIso = `${cutoffDate}T00:00:00.000Z`;
  return db
    .prepare(
      `SELECT expected_char AS char, COUNT(*) AS count
       FROM key_errors
       WHERE user_id = ? AND created_at >= ?
       GROUP BY expected_char
       ORDER BY count DESC, expected_char ASC
       LIMIT ?`
    )
    .all(userId, cutoffIso, limit) as Array<{ char: string; count: number }>;
}

export function getTodaySummary(
  db: Database.Database,
  userId: number,
  todayStr: string
): DailyProgressSummary {
  const settings = getRawSettings(db);
  const row = db
    .prepare(
      `SELECT date, active_ms, valid_chars, error_chars, avg_wpm, avg_accuracy, goal_met, notified_at
       FROM daily_progress WHERE user_id = ? AND date = ?`
    )
    .get(userId, todayStr) as
    | {
        date: string;
        active_ms: number;
        valid_chars: number;
        error_chars: number;
        avg_wpm: number;
        avg_accuracy: number;
        goal_met: number;
        notified_at: string | null;
      }
    | undefined;

  if (!row) {
    return {
      date: todayStr,
      active_ms: 0,
      valid_chars: 0,
      error_chars: 0,
      avg_wpm: 0,
      avg_accuracy: 100,
      goal_met: false,
      notified_at: null,
      daily_goal_minutes: settings.daily_goal_minutes,
      min_daily_accuracy: settings.min_daily_accuracy,
    };
  }

  return {
    date: row.date,
    active_ms: row.active_ms,
    valid_chars: row.valid_chars,
    error_chars: row.error_chars,
    avg_wpm: Math.round(row.avg_wpm * 10) / 10,
    avg_accuracy: Math.round(row.avg_accuracy * 10) / 10,
    goal_met: row.goal_met === 1,
    notified_at: row.notified_at,
    daily_goal_minutes: settings.daily_goal_minutes,
    min_daily_accuracy: settings.min_daily_accuracy,
  };
}

export function buildChildrenOverview(
  db: Database.Database,
  todayStr: string
): ChildOverviewItem[] {
  const users = getAllUsers(db);
  const settings = getRawSettings(db);

  return users.map((u) => {
    const today = getTodaySummary(db, u.id, todayStr);
    const streak = calculateStreak(
      db,
      u.id,
      todayStr,
      settings.required_days,
      settings.vacation_mode
    );
    const completedRow = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM lesson_progress WHERE user_id = ? AND status = 'completed'`
      )
      .get(u.id) as { cnt: number };

    return {
      ...u,
      today_active_ms: today.active_ms,
      today_goal_met: today.goal_met,
      today_avg_wpm: today.avg_wpm,
      today_avg_accuracy: today.avg_accuracy,
      daily_goal_minutes: settings.daily_goal_minutes,
      current_streak: streak.current_streak,
      completed_lessons_count: completedRow.cnt,
    };
  });
}

interface ProgressTxResult {
  sessionId: number;
  netWpm: number;
  accuracy: number;
  lessonValidated: boolean;
  nextLessonId: string | null;
}

function applyProgressTransaction(
  db: Database.Database,
  userId: number,
  todayStr: string,
  payload: HeartbeatPayload,
  markCompleted: boolean
): ProgressTxResult {
  const settings = getRawSettings(db);
  const nowIso = new Date().toISOString();
  const safeActiveMs = Math.max(0, Math.min(3_600_000, Math.round(payload.cumulative_active_ms || 0)));
  const safeValid = Math.max(0, Math.min(100_000, Math.round(payload.cumulative_valid_chars || 0)));
  const safeErrors = Math.max(0, Math.min(100_000, Math.round(payload.cumulative_error_chars || 0)));
  const mode = payload.mode === 'targeted' ? 'targeted' : 'lesson';
  const lessonId = payload.lesson_id && getLessonById(payload.lesson_id) ? payload.lesson_id : null;

  const tx = db.transaction((): ProgressTxResult => {
    let session = db
      .prepare(
        'SELECT id, active_ms, valid_chars, error_chars, completed FROM sessions WHERE attempt_uuid = ?'
      )
      .get(payload.attempt_uuid) as
      | {
          id: number;
          active_ms: number;
          valid_chars: number;
          error_chars: number;
          completed: number;
        }
      | undefined;

    if (!session) {
      const info = db
        .prepare(
          `INSERT INTO sessions (user_id, attempt_uuid, lesson_id, mode, started_at, ended_at, active_ms, valid_chars, error_chars, net_wpm, accuracy, completed)
           VALUES (?, ?, ?, ?, ?, NULL, 0, 0, 0, 0, 100, 0)`
        )
        .run(userId, payload.attempt_uuid, lessonId, mode, nowIso);
      session = {
        id: Number(info.lastInsertRowid),
        active_ms: 0,
        valid_chars: 0,
        error_chars: 0,
        completed: 0,
      };
    }

    const deltaActiveMs = Math.max(0, safeActiveMs - session.active_ms);
    const deltaValid = Math.max(0, safeValid - session.valid_chars);
    const deltaErrors = Math.max(0, safeErrors - session.error_chars);

    const newSessionActive = session.active_ms + deltaActiveMs;
    const newSessionValid = session.valid_chars + deltaValid;
    const newSessionErrors = session.error_chars + deltaErrors;
    const sessionWpm = calculateNetWpm(newSessionValid, newSessionActive);
    const sessionAcc = calculateAccuracy(newSessionValid, newSessionErrors);
    const wasCompleted = session.completed === 1;
    const isNowCompleted = markCompleted || wasCompleted;

    db.prepare(
      `UPDATE sessions
       SET active_ms = ?, valid_chars = ?, error_chars = ?, net_wpm = ?, accuracy = ?,
           completed = ?, ended_at = CASE WHEN ? = 1 THEN COALESCE(ended_at, ?) ELSE ended_at END
       WHERE id = ?`
    ).run(
      newSessionActive,
      newSessionValid,
      newSessionErrors,
      sessionWpm,
      sessionAcc,
      isNowCompleted ? 1 : 0,
      isNowCompleted ? 1 : 0,
      nowIso,
      session.id
    );

    if (Array.isArray(payload.new_key_errors) && payload.new_key_errors.length > 0) {
      const insertErr = db.prepare(
        'INSERT INTO key_errors (user_id, session_id, expected_char, typed_char, created_at) VALUES (?, ?, ?, ?, ?)'
      );
      for (const err of payload.new_key_errors.slice(0, 200)) {
        if (typeof err.expected_char === 'string' && err.expected_char.length > 0) {
          insertErr.run(
            userId,
            session.id,
            err.expected_char.slice(0, 4),
            typeof err.typed_char === 'string' ? err.typed_char.slice(0, 4) : '',
            nowIso
          );
        }
      }
    }

    // Update daily_progress monotonically
    const existingDaily = db
      .prepare(
        `SELECT id, active_ms, valid_chars, error_chars, goal_met, notified_at
         FROM daily_progress WHERE user_id = ? AND date = ?`
      )
      .get(userId, todayStr) as
      | {
          id: number;
          active_ms: number;
          valid_chars: number;
          error_chars: number;
          goal_met: number;
          notified_at: string | null;
        }
      | undefined;

    const totalDailyActive = (existingDaily?.active_ms ?? 0) + deltaActiveMs;
    const totalDailyValid = (existingDaily?.valid_chars ?? 0) + deltaValid;
    const totalDailyErrors = (existingDaily?.error_chars ?? 0) + deltaErrors;
    const dailyWpm = calculateNetWpm(totalDailyValid, totalDailyActive);
    const dailyAcc = calculateAccuracy(totalDailyValid, totalDailyErrors);

    const goalMs = settings.daily_goal_minutes * 60_000;
    const meetsGoalNow =
      totalDailyActive >= goalMs && dailyAcc >= settings.min_daily_accuracy;
    const finalGoalMet = existingDaily?.notified_at ? 1 : meetsGoalNow ? 1 : 0;

    if (!existingDaily) {
      db.prepare(
        `INSERT INTO daily_progress
         (user_id, date, active_ms, valid_chars, error_chars, avg_wpm, avg_accuracy, goal_met, notified_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
      ).run(
        userId,
        todayStr,
        totalDailyActive,
        totalDailyValid,
        totalDailyErrors,
        dailyWpm,
        dailyAcc,
        finalGoalMet,
        nowIso
      );
    } else {
      db.prepare(
        `UPDATE daily_progress
         SET active_ms = ?, valid_chars = ?, error_chars = ?, avg_wpm = ?, avg_accuracy = ?,
             goal_met = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        totalDailyActive,
        totalDailyValid,
        totalDailyErrors,
        dailyWpm,
        dailyAcc,
        finalGoalMet,
        nowIso,
        existingDaily.id
      );
    }

    let lessonValidated = false;
    let nextLessonId: string | null = null;

    if (markCompleted && !wasCompleted && mode === 'lesson' && lessonId) {
      const currentProgress = db
        .prepare(
          'SELECT status, best_wpm, best_accuracy, attempts, completed_at FROM lesson_progress WHERE user_id = ? AND lesson_id = ?'
        )
        .get(userId, lessonId) as
        | {
            status: string;
            best_wpm: number;
            best_accuracy: number;
            attempts: number;
            completed_at: string | null;
          }
        | undefined;

      lessonValidated = isLessonValidated(sessionWpm, sessionAcc);
      const bestWpm = Math.max(currentProgress?.best_wpm ?? 0, sessionWpm);
      const bestAcc = Math.max(currentProgress?.best_accuracy ?? 0, sessionAcc);
      const attempts = (currentProgress?.attempts ?? 0) + 1;
      const newStatus =
        lessonValidated || currentProgress?.status === 'completed'
          ? 'completed'
          : 'in_progress';
      const completedAt =
        newStatus === 'completed' ? (currentProgress?.completed_at ?? nowIso) : null;

      db.prepare(
        `INSERT INTO lesson_progress (user_id, lesson_id, status, best_wpm, best_accuracy, attempts, completed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, lesson_id) DO UPDATE SET
           status = excluded.status,
           best_wpm = excluded.best_wpm,
           best_accuracy = excluded.best_accuracy,
           attempts = excluded.attempts,
           completed_at = excluded.completed_at,
           updated_at = excluded.updated_at`
      ).run(userId, lessonId, newStatus, bestWpm, bestAcc, attempts, completedAt, nowIso);

      if (lessonValidated) {
        const next = getNextLesson(lessonId);
        if (next) {
          nextLessonId = next.id;
          db.prepare(
            `UPDATE lesson_progress SET status = 'in_progress', updated_at = ?
             WHERE user_id = ? AND lesson_id = ? AND status = 'locked'`
          ).run(nowIso, userId, next.id);

          const user = getUserByIdOrDefault(db, userId);
          if (user.active_lesson_id === lessonId) {
            db.prepare('UPDATE users SET active_lesson_id = ? WHERE id = ?').run(next.id, userId);
          }
        }
      }
    }

    return {
      sessionId: session.id,
      netWpm: sessionWpm,
      accuracy: sessionAcc,
      lessonValidated,
      nextLessonId,
    };
  });

  return tx();
}

export function createChildRouter(db: Database.Database): Router {
  const router = Router();

  router.get('/child/users', (_req, res) => {
    const todayStr = getLocalDateStr();
    const overview = buildChildrenOverview(db, todayStr);
    const users: ChildProfileCard[] = overview.map(
      ({ today_avg_wpm: _w, today_avg_accuracy: _a, ...card }) => card
    );
    res.json({ users });
  });

  router.get('/child/state', (req, res) => {
    const requestedUserId = req.query.userId as string | undefined;
    const user = getUserByIdOrDefault(db, requestedUserId);
    const settings = getRawSettings(db);
    const todayStr = getLocalDateStr();
    const today = getTodaySummary(db, user.id, todayStr);
    const streak = calculateStreak(
      db,
      user.id,
      todayStr,
      settings.required_days,
      settings.vacation_mode
    );
    const progress = getLessonProgressMap(db, user.id);
    const topErrors = getTopKeyErrors(db, user.id, 7, 5);
    const users: ChildProfileCard[] = buildChildrenOverview(db, todayStr).map(
      ({ today_avg_wpm: _w, today_avg_accuracy: _a, ...card }) => card
    );

    const response: ChildStateResponse = {
      user,
      users,
      today,
      streak,
      progress,
      top_errors_7d: topErrors,
    };
    res.json(response);
  });

  router.patch('/child/layout', (req, res) => {
    const layout = req.body?.keyboard_layout as KeyboardLayoutId;
    if (layout !== 'qwertz_ch' && layout !== 'azerty_fr') {
      res.status(400).json({ error: 'Disposition clavier invalide.' });
      return;
    }
    const user = getUserByIdOrDefault(db, req.body?.user_id);
    db.prepare('UPDATE users SET keyboard_layout = ? WHERE id = ?').run(layout, user.id);
    res.json({ user_id: user.id, keyboard_layout: layout });
  });

  router.get('/child/targeted-drill', (req, res) => {
    const user = getUserByIdOrDefault(db, req.query.userId as string | undefined);
    const top3 = getTopKeyErrors(db, user.id, 7, 3);
    let targetChars: string[];
    let source: 'errors_7d' | 'fallback';

    if (top3.length > 0) {
      targetChars = top3.map((e) => e.char);
      source = 'errors_7d';
    } else {
      const activeLesson = getLessonById(user.active_lesson_id) ?? ALL_LESSONS[0];
      targetChars = activeLesson.focusKeys.slice(0, 3);
      source = 'fallback';
    }

    const response: TargetedDrillResponse = {
      target_chars: targetChars,
      text: buildTargetedDrillText(targetChars),
      duration_seconds: 120,
      source,
    };
    res.json(response);
  });

  router.post('/progress/heartbeat', async (req, res) => {
    const payload = req.body as HeartbeatPayload;
    if (!payload || typeof payload.attempt_uuid !== 'string' || payload.attempt_uuid.length < 4) {
      res.status(400).json({ error: 'attempt_uuid requis.' });
      return;
    }

    const user = getUserByIdOrDefault(db, payload.user_id);
    const todayStr = getLocalDateStr();
    applyProgressTransaction(db, user.id, todayStr, payload, false);

    const ntfySent = await maybeTriggerDailyNtfy(db, user.id, todayStr);
    const settings = getRawSettings(db);
    const today = getTodaySummary(db, user.id, todayStr);
    const streak = calculateStreak(
      db,
      user.id,
      todayStr,
      settings.required_days,
      settings.vacation_mode
    );

    res.json({ today, streak, ntfy_sent: ntfySent });
  });

  router.post('/sessions/complete', async (req, res) => {
    const payload = req.body as CompleteSessionPayload;
    if (!payload || typeof payload.attempt_uuid !== 'string' || payload.attempt_uuid.length < 4) {
      res.status(400).json({ error: 'attempt_uuid requis.' });
      return;
    }

    const user = getUserByIdOrDefault(db, payload.user_id);
    const todayStr = getLocalDateStr();
    const txRes = applyProgressTransaction(db, user.id, todayStr, payload, true);

    const ntfySent = await maybeTriggerDailyNtfy(db, user.id, todayStr);
    const settings = getRawSettings(db);
    const today = getTodaySummary(db, user.id, todayStr);
    const streak = calculateStreak(
      db,
      user.id,
      todayStr,
      settings.required_days,
      settings.vacation_mode
    );

    const response: CompleteSessionResponse = {
      session_id: txRes.sessionId,
      net_wpm: txRes.netWpm,
      accuracy: txRes.accuracy,
      lesson_validated: txRes.lessonValidated,
      next_lesson_id: txRes.nextLessonId,
      today,
      streak,
      ntfy_sent: ntfySent,
    };
    res.json(response);
  });

  return router;
}
