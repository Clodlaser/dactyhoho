import { Router } from 'express';
import type Database from 'better-sqlite3';
import {
  FIRST_LESSON_ID,
  getLessonById,
  MODULES,
  type AvatarColor,
  type KeyboardLayoutId,
  type ParentCurriculumAction,
  type ParentDashboardResponse,
  type SessionMode,
} from '../../../shared/src/index.js';
import {
  checkLoginRateLimit,
  clearFailedLogins,
  clearParentCookie,
  createParentSession,
  createRequireParentAuth,
  deleteParentSession,
  hashPin,
  isValidParentSession,
  PARENT_COOKIE_NAME,
  recordFailedLogin,
  setParentCookie,
  verifyPin,
} from '../auth.js';
import {
  createUser,
  getAllUsers,
  getLessonProgressMap,
  getLocalDateStr,
  getRawSettings,
  getUserByIdOrDefault,
  setSetting,
  toParentSettingsDTO,
  VALID_AVATAR_COLORS,
} from '../db.js';
import { calculateStreak, getChart30Days, getHeatmap90Days, toggleVacationMode } from '../streak.js';
import { maybeTriggerDailyNtfy, sendNtfyNotification } from '../ntfy.js';
import { buildChildrenOverview, getTodaySummary, getTopKeyErrors } from './child.js';

export function createParentRouter(db: Database.Database): Router {
  const router = Router();
  const requireAuth = createRequireParentAuth(db);

  // Auth routes
  router.get('/parent/auth/status', (req, res) => {
    const token = req.cookies?.[PARENT_COOKIE_NAME] as string | undefined;
    res.json({ authenticated: isValidParentSession(db, token) });
  });

  router.post('/parent/auth/login', (req, res) => {
    const ip = req.ip || 'local';
    const rate = checkLoginRateLimit(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Trop de tentatives. Réessayez dans ${rate.retryAfterSec} s.`,
      });
      return;
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    const settings = getRawSettings(db);

    if (!pin || !verifyPin(pin, settings.parent_pin_hash)) {
      recordFailedLogin(ip);
      res.status(401).json({ error: 'Code PIN incorrect.' });
      return;
    }

    clearFailedLogins(ip);
    const token = createParentSession(db);
    setParentCookie(res, token);
    res.json({ authenticated: true });
  });

  router.post('/parent/auth/logout', (req, res) => {
    const token = req.cookies?.[PARENT_COOKIE_NAME] as string | undefined;
    deleteParentSession(db, token);
    clearParentCookie(res);
    res.json({ authenticated: false });
  });

  // Protected parent dashboard
  router.get('/parent/dashboard', requireAuth, (req, res) => {
    const user = getUserByIdOrDefault(db, req.query.userId as string | undefined);
    const rawSettings = getRawSettings(db);
    const todayStr = getLocalDateStr();
    const today = getTodaySummary(db, user.id, todayStr);
    const streak = calculateStreak(
      db,
      user.id,
      todayStr,
      rawSettings.required_days,
      rawSettings.vacation_mode
    );
    const progress = getLessonProgressMap(db, user.id);
    const heatmap = getHeatmap90Days(
      db,
      user.id,
      todayStr,
      rawSettings.required_days,
      rawSettings.vacation_mode
    );
    const chart = getChart30Days(db, user.id, todayStr);
    const top7 = getTopKeyErrors(db, user.id, 7, 5);
    const top30 = getTopKeyErrors(db, user.id, 30, 5);
    const childrenOverview = buildChildrenOverview(db, todayStr);

    const sessionRows = db
      .prepare(
        `SELECT id, lesson_id, mode, started_at, ended_at, active_ms, valid_chars, error_chars, net_wpm, accuracy, completed
         FROM sessions
         WHERE user_id = ? AND (active_ms > 0 OR completed = 1)
         ORDER BY id DESC
         LIMIT 50`
      )
      .all(user.id) as Array<{
      id: number;
      lesson_id: string | null;
      mode: SessionMode;
      started_at: string;
      ended_at: string | null;
      active_ms: number;
      valid_chars: number;
      error_chars: number;
      net_wpm: number;
      accuracy: number;
      completed: number;
    }>;

    const response: ParentDashboardResponse = {
      user,
      children_overview: childrenOverview,
      today,
      streak,
      progress,
      heatmap_90d: heatmap,
      chart_30d: chart,
      top_errors_7d: top7,
      top_errors_30d: top30,
      recent_sessions: sessionRows.map((s) => ({
        ...s,
        net_wpm: Math.round(s.net_wpm * 10) / 10,
        accuracy: Math.round(s.accuracy * 10) / 10,
        completed: s.completed === 1,
      })),
      settings: toParentSettingsDTO(rawSettings),
    };

    res.json(response);
  });

  // Update settings hot-reloaded in DB
  router.put('/parent/settings', requireAuth, async (req, res) => {
    const body = req.body ?? {};
    const todayStr = getLocalDateStr();
    const user = getUserByIdOrDefault(db, body.user_id);

    if (typeof body.parent_pin === 'string' && body.parent_pin.trim().length > 0) {
      const cleanPin = body.parent_pin.trim();
      if (cleanPin.length < 4 || cleanPin.length > 16) {
        res.status(400).json({ error: 'Le code PIN doit contenir entre 4 et 16 caractères.' });
        return;
      }
      setSetting(db, 'parent_pin_hash', hashPin(cleanPin));
    }

    if (body.daily_goal_minutes !== undefined) {
      const mins = Math.round(Number(body.daily_goal_minutes));
      if (!Number.isFinite(mins) || mins < 1 || mins > 120) {
        res.status(400).json({ error: "L'objectif quotidien doit être entre 1 et 120 minutes." });
        return;
      }
      setSetting(db, 'daily_goal_minutes', String(mins));
    }

    if (body.min_daily_accuracy !== undefined) {
      const acc = Math.round(Number(body.min_daily_accuracy));
      if (!Number.isFinite(acc) || acc < 50 || acc > 100) {
        res.status(400).json({ error: 'La précision minimale doit être entre 50 % et 100 %.' });
        return;
      }
      setSetting(db, 'min_daily_accuracy', String(acc));
    }

    if (typeof body.ntfy_server_url === 'string') {
      const url = body.ntfy_server_url.trim();
      if (url && !/^https?:\/\//i.test(url)) {
        res.status(400).json({ error: "L'URL ntfy doit commencer par http:// ou https://." });
        return;
      }
      setSetting(db, 'ntfy_server_url', url || 'https://ntfy.sh');
    }

    if (typeof body.ntfy_topic === 'string') {
      setSetting(db, 'ntfy_topic', body.ntfy_topic.trim());
    }

    if (typeof body.ntfy_token === 'string') {
      // Allow explicit clearing when clear_ntfy_token is true, or setting a new token
      if (body.ntfy_token.trim().length > 0) {
        setSetting(db, 'ntfy_token', body.ntfy_token.trim());
      } else if (body.clear_ntfy_token === true) {
        setSetting(db, 'ntfy_token', '');
      }
    }

    if (Array.isArray(body.required_days)) {
      const days: number[] = Array.from(
        new Set(
          (body.required_days as unknown[])
            .map((v) => Number(v))
            .filter((d) => Number.isFinite(d) && d >= 1 && d <= 7)
        )
      ).sort((a, b) => a - b);
      setSetting(db, 'required_days', JSON.stringify(days));
    }

    if (typeof body.vacation_mode === 'boolean') {
      setSetting(db, 'vacation_mode', body.vacation_mode ? '1' : '0');
      toggleVacationMode(db, body.vacation_mode, todayStr);
    }

    if (typeof body.child_name === 'string' && body.child_name.trim().length > 0) {
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run(
        body.child_name.trim().slice(0, 40),
        user.id
      );
    }

    // Re-evaluate today's goal status for all children if thresholds changed
    for (const u of getAllUsers(db)) {
      await maybeTriggerDailyNtfy(db, u.id, todayStr);
    }

    const updatedRaw = getRawSettings(db);
    res.json({
      settings: toParentSettingsDTO(updatedRaw),
      streak: calculateStreak(
        db,
        user.id,
        todayStr,
        updatedRaw.required_days,
        updatedRaw.vacation_mode
      ),
      today: getTodaySummary(db, user.id, todayStr),
    });
  });

  // Child profiles CRUD
  router.post('/parent/users', requireAuth, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 1 || name.length > 40) {
      res.status(400).json({ error: 'Le prénom doit contenir entre 1 et 40 caractères.' });
      return;
    }
    const avatarColor = req.body?.avatar_color as AvatarColor | undefined;
    const layout = req.body?.keyboard_layout as KeyboardLayoutId | undefined;
    const created = createUser(db, {
      name,
      avatar_color: avatarColor,
      keyboard_layout: layout,
    });
    res.status(201).json({
      user: created,
      children_overview: buildChildrenOverview(db, getLocalDateStr()),
    });
  });

  router.patch('/parent/users/:id', requireAuth, (req, res) => {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      res.status(400).json({ error: 'Identifiant utilisateur invalide.' });
      return;
    }
    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId) as
      | { id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Profil introuvable.' });
      return;
    }

    const body = req.body ?? {};
    if (typeof body.name === 'string') {
      const cleanName = body.name.trim();
      if (cleanName.length < 1 || cleanName.length > 40) {
        res.status(400).json({ error: 'Le prénom doit contenir entre 1 et 40 caractères.' });
        return;
      }
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run(cleanName, targetId);
    }
    if (typeof body.avatar_color === 'string' && VALID_AVATAR_COLORS.includes(body.avatar_color as AvatarColor)) {
      db.prepare('UPDATE users SET avatar_color = ? WHERE id = ?').run(body.avatar_color, targetId);
    }
    if (body.keyboard_layout === 'qwertz_ch' || body.keyboard_layout === 'azerty_fr') {
      db.prepare('UPDATE users SET keyboard_layout = ? WHERE id = ?').run(
        body.keyboard_layout,
        targetId
      );
    }

    res.json({
      user: getUserByIdOrDefault(db, targetId),
      children_overview: buildChildrenOverview(db, getLocalDateStr()),
    });
  });

  router.delete('/parent/users/:id', requireAuth, (req, res) => {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      res.status(400).json({ error: 'Identifiant utilisateur invalide.' });
      return;
    }
    const all = getAllUsers(db);
    if (all.length <= 1) {
      res.status(400).json({ error: 'Impossible de supprimer le dernier profil enfant.' });
      return;
    }
    const info = db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Profil introuvable.' });
      return;
    }
    res.json({
      deleted_id: targetId,
      children_overview: buildChildrenOverview(db, getLocalDateStr()),
    });
  });

  // One-click curriculum management
  router.post('/parent/curriculum/action', requireAuth, (req, res) => {
    const action = req.body?.action as ParentCurriculumAction;
    const lessonId = typeof req.body?.lesson_id === 'string' ? req.body.lesson_id : undefined;
    const moduleId = req.body?.module_id !== undefined ? Number(req.body.module_id) : undefined;
    const user = getUserByIdOrDefault(db, req.body?.user_id);
    const nowIso = new Date().toISOString();

    if (action === 'unlock_module') {
      const mod = MODULES.find((m) => m.id === moduleId);
      if (!mod) {
        res.status(400).json({ error: 'Module introuvable.' });
        return;
      }
      const tx = db.transaction(() => {
        for (const l of mod.lessons) {
          db.prepare(
            `UPDATE lesson_progress
             SET status = CASE WHEN status = 'locked' THEN 'in_progress' ELSE status END,
                 updated_at = ?
             WHERE user_id = ? AND lesson_id = ?`
          ).run(nowIso, user.id, l.id);
        }
      });
      tx();
      res.json({
        user: getUserByIdOrDefault(db, user.id),
        progress: getLessonProgressMap(db, user.id),
      });
      return;
    }

    if (!lessonId || !getLessonById(lessonId)) {
      res.status(400).json({ error: 'Leçon introuvable.' });
      return;
    }

    const tx = db.transaction(() => {
      switch (action) {
        case 'unlock':
          db.prepare(
            `UPDATE lesson_progress SET status = 'in_progress', updated_at = ?
             WHERE user_id = ? AND lesson_id = ?`
          ).run(nowIso, user.id, lessonId);
          break;

        case 'complete':
          db.prepare(
            `UPDATE lesson_progress
             SET status = 'completed', completed_at = COALESCE(completed_at, ?), updated_at = ?
             WHERE user_id = ? AND lesson_id = ?`
          ).run(nowIso, nowIso, user.id, lessonId);
          break;

        case 'skip':
          db.prepare(
            `UPDATE lesson_progress SET status = 'skipped', updated_at = ?
             WHERE user_id = ? AND lesson_id = ?`
          ).run(nowIso, user.id, lessonId);
          break;

        case 'reset': {
          const resetStatus = lessonId === FIRST_LESSON_ID ? 'in_progress' : 'locked';
          db.prepare(
            `UPDATE lesson_progress
             SET status = ?, best_wpm = 0, best_accuracy = 0, attempts = 0, completed_at = NULL, updated_at = ?
             WHERE user_id = ? AND lesson_id = ?`
          ).run(resetStatus, nowIso, user.id, lessonId);
          break;
        }

        case 'set_active':
          db.prepare(
            `UPDATE lesson_progress
             SET status = CASE WHEN status = 'locked' THEN 'in_progress' ELSE status END,
                 updated_at = ?
             WHERE user_id = ? AND lesson_id = ?`
          ).run(nowIso, user.id, lessonId);
          db.prepare('UPDATE users SET active_lesson_id = ? WHERE id = ?').run(lessonId, user.id);
          break;

        default:
          throw new Error('Action invalide.');
      }
    });

    try {
      tx();
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur.' });
      return;
    }

    res.json({
      user: getUserByIdOrDefault(db, user.id),
      progress: getLessonProgressMap(db, user.id),
    });
  });

  // Trigger a live ntfy test notification
  router.post('/parent/ntfy/test', requireAuth, async (req, res) => {
    const rawSettings = getRawSettings(db);
    const body = req.body ?? {};

    const serverUrl =
      typeof body.ntfy_server_url === 'string' && body.ntfy_server_url.trim().length > 0
        ? body.ntfy_server_url.trim()
        : rawSettings.ntfy_server_url;

    const topic =
      typeof body.ntfy_topic === 'string' && body.ntfy_topic.trim().length > 0
        ? body.ntfy_topic.trim()
        : rawSettings.ntfy_topic;

    const token =
      typeof body.ntfy_token === 'string' && body.ntfy_token.trim().length > 0
        ? body.ntfy_token.trim()
        : rawSettings.ntfy_token;

    const result = await sendNtfyNotification({
      serverUrl,
      topic,
      token,
      title: 'Séance dactylo validée (Test)',
      body: `Notification de test envoyée depuis l'espace parent à ${new Date().toLocaleTimeString('fr-CH')}.\nLa connexion avec ${serverUrl}/${topic} fonctionne !`,
      priority: 'default',
      tags: 'white_check_mark,keyboard',
    });

    if (!result.ok) {
      res.status(502).json(result);
      return;
    }
    res.json(result);
  });

  return router;
}
