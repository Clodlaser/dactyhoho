import type Database from 'better-sqlite3';
import { formatDurationVerbose, getLessonById } from '../../shared/src/index.js';
import { getRawSettings, getUserByIdOrDefault } from './db.js';
import { calculateStreak } from './streak.js';

export interface NtfySendParams {
  serverUrl: string;
  topic: string;
  token?: string;
  title: string;
  body: string;
  tags?: string;
  priority?: string;
}

export interface NtfyResult {
  ok: boolean;
  status?: number;
  url?: string;
  error?: string;
}

export async function sendNtfyNotification(params: NtfySendParams): Promise<NtfyResult> {
  const cleanBase = params.serverUrl.trim().replace(/\/+$/, '');
  const cleanTopic = params.topic.trim().replace(/^\/+/, '');

  if (!cleanBase || !cleanTopic) {
    return { ok: false, error: 'URL serveur ntfy ou topic manquant.' };
  }

  const url = `${cleanBase}/${encodeURIComponent(cleanTopic)}`;
  const safeHeaderTitle = params.title.replace(/[^\x20-\xFF]/g, '-');
  const headers: Record<string, string> = {
    'Content-Type': 'text/plain; charset=utf-8',
    Title: safeHeaderTitle,
    Priority: params.priority ?? 'default',
    Tags: params.tags ?? 'white_check_mark,keyboard',
  };

  if (params.token && params.token.trim().length > 0) {
    headers.Authorization = `Bearer ${params.token.trim()}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: params.body,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      const respText = await response.text().catch(() => '');
      return {
        ok: false,
        status: response.status,
        url,
        error: `HTTP ${response.status}${respText ? `: ${respText.slice(0, 160)}` : ''}`,
      };
    }

    return { ok: true, status: response.status, url };
  } catch (err) {
    clearTimeout(timeout);
    return {
      ok: false,
      url,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Atomically checks if today's goal is newly met and sends the ntfy notification once per day.
 */
export async function maybeTriggerDailyNtfy(
  db: Database.Database,
  userId: number,
  todayStr: string
): Promise<boolean> {
  const settings = getRawSettings(db);
  const daily = db
    .prepare(
      `SELECT id, active_ms, avg_wpm, avg_accuracy, goal_met, notified_at
       FROM daily_progress WHERE user_id = ? AND date = ?`
    )
    .get(userId, todayStr) as
    | {
        id: number;
        active_ms: number;
        avg_wpm: number;
        avg_accuracy: number;
        goal_met: number;
        notified_at: string | null;
      }
    | undefined;

  if (!daily) return false;

  const goalMs = settings.daily_goal_minutes * 60_000;
  const meetsGoal = daily.active_ms >= goalMs && daily.avg_accuracy >= settings.min_daily_accuracy;

  if (!meetsGoal) {
    return false;
  }

  const nowIso = new Date().toISOString();

  // Atomically claim notification right to guarantee zero duplicates
  const claim = db
    .prepare(
      `UPDATE daily_progress
       SET goal_met = 1, notified_at = ?, updated_at = ?
       WHERE id = ? AND notified_at IS NULL`
    )
    .run(nowIso, nowIso, daily.id);

  if (claim.changes === 0) {
    // Already notified today (ensure goal_met=1)
    db.prepare('UPDATE daily_progress SET goal_met = 1 WHERE id = ?').run(daily.id);
    return false;
  }

  const user = getUserByIdOrDefault(db, userId);
  const lesson = getLessonById(user.active_lesson_id);
  const streak = calculateStreak(
    db,
    userId,
    todayStr,
    settings.required_days,
    settings.vacation_mode
  );

  const bodyLines = [
    `Séance quotidienne validée pour ${user.name} !`,
    `Temps actif : ${formatDurationVerbose(daily.active_ms)} (objectif : ${settings.daily_goal_minutes} min)`,
    `Vitesse moyenne : ${Math.round(daily.avg_wpm)} MPM nets`,
    `Précision : ${Math.round(daily.avg_accuracy)} %`,
    `Leçon atteinte : ${lesson ? `M${lesson.moduleId}.${lesson.orderInModule} — ${lesson.title}` : user.active_lesson_id}`,
    `Série en cours : ${streak.current_streak} jour${streak.current_streak > 1 ? 's' : ''}`,
  ];

  const result = await sendNtfyNotification({
    serverUrl: settings.ntfy_server_url,
    topic: settings.ntfy_topic,
    token: settings.ntfy_token,
    title: `Séance dactylo validée - ${user.name}`,
    body: bodyLines.join('\n'),
    priority: 'default',
    tags: 'white_check_mark,keyboard',
  });

  if (!result.ok) {
    console.error('[ntfy] Échec envoi notification quotidienne:', result.error);
    // Reset notified_at so next heartbeat/completion can retry
    db.prepare('UPDATE daily_progress SET notified_at = NULL WHERE id = ?').run(daily.id);
    return false;
  }

  return true;
}
