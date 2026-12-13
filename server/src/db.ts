import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  ALL_LESSONS,
  FIRST_LESSON_ID,
  type AvatarColor,
  type KeyboardLayoutId,
  type LessonProgressRecord,
  type ParentSettingsDTO,
  type UserProfile,
} from '../../shared/src/index.js';
import { hashPin } from './auth.js';

export function getLocalDateStr(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return getLocalDateStr(dt);
}

/** ISO day of week: 1 = Monday .. 7 = Sunday */
export function getIsoWeekday(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const jsDay = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 7 : jsDay;
}

export interface RawSettings {
  parent_pin_hash: string;
  daily_goal_minutes: number;
  min_daily_accuracy: number;
  ntfy_server_url: string;
  ntfy_topic: string;
  ntfy_token: string;
  required_days: number[];
  vacation_mode: boolean;
}

export function initDatabase(dbPath?: string): Database.Database {
  const resolvedPath = dbPath ?? process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'dactylo.db');
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS parent_sessions (
      token TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT 'sky',
      keyboard_layout TEXT NOT NULL DEFAULT 'qwertz_ch',
      active_lesson_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      user_id INTEGER NOT NULL,
      lesson_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('locked', 'in_progress', 'completed', 'skipped')),
      best_wpm REAL NOT NULL DEFAULT 0,
      best_accuracy REAL NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, lesson_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      attempt_uuid TEXT UNIQUE NOT NULL,
      lesson_id TEXT,
      mode TEXT NOT NULL CHECK(mode IN ('lesson', 'targeted')),
      started_at TEXT NOT NULL,
      ended_at TEXT,
      active_ms INTEGER NOT NULL DEFAULT 0,
      valid_chars INTEGER NOT NULL DEFAULT 0,
      error_chars INTEGER NOT NULL DEFAULT 0,
      net_wpm REAL NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS key_errors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      session_id INTEGER,
      expected_char TEXT NOT NULL,
      typed_char TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS daily_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      active_ms INTEGER NOT NULL DEFAULT 0,
      valid_chars INTEGER NOT NULL DEFAULT 0,
      error_chars INTEGER NOT NULL DEFAULT 0,
      avg_wpm REAL NOT NULL DEFAULT 0,
      avg_accuracy REAL NOT NULL DEFAULT 100,
      goal_met INTEGER NOT NULL DEFAULT 0,
      notified_at TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vacation_periods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      start_date TEXT NOT NULL,
      end_date TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_key_errors_user_date ON key_errors(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_key_errors_user_char ON key_errors(user_id, expected_char);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_started ON sessions(user_id, started_at);
    CREATE INDEX IF NOT EXISTS idx_daily_progress_user_date ON daily_progress(user_id, date);
  `);

  // Safe idempotent migration for existing databases
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (!userCols.some((c) => c.name === 'avatar_color')) {
    db.exec(`ALTER TABLE users ADD COLUMN avatar_color TEXT NOT NULL DEFAULT 'sky'`);
  }

  seedDefaults(db);
  return db;
}

export const VALID_AVATAR_COLORS: AvatarColor[] = [
  'sky',
  'emerald',
  'violet',
  'amber',
  'rose',
  'indigo',
];

export function seedLessonsForUser(db: Database.Database, userId: number): void {
  const now = new Date().toISOString();
  const insertProgress = db.prepare(
    `INSERT OR IGNORE INTO lesson_progress
     (user_id, lesson_id, status, best_wpm, best_accuracy, attempts, completed_at, updated_at)
     VALUES (?, ?, ?, 0, 0, 0, NULL, ?)`
  );
  for (const lesson of ALL_LESSONS) {
    const initialStatus = lesson.id === FIRST_LESSON_ID ? 'in_progress' : 'locked';
    insertProgress.run(userId, lesson.id, initialStatus, now);
  }
}

function seedDefaults(db: Database.Database): void {
  const now = new Date().toISOString();
  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)'
  );

  const defaultPin = process.env.PARENT_PIN || '1234';
  const defaultGoal = process.env.DAILY_GOAL_MINUTES || '10';
  const defaultAcc = process.env.MIN_DAILY_ACCURACY || '85';
  const defaultNtfyUrl = process.env.NTFY_SERVER_URL || 'https://ntfy.sh';
  const defaultNtfyTopic = process.env.NTFY_TOPIC || 'richon-infra-k7x2m9';
  const defaultNtfyToken = process.env.NTFY_TOKEN || '';

  const seedTx = db.transaction(() => {
    insertSetting.run('parent_pin_hash', hashPin(defaultPin), now);
    insertSetting.run('daily_goal_minutes', defaultGoal, now);
    insertSetting.run('min_daily_accuracy', defaultAcc, now);
    insertSetting.run('ntfy_server_url', defaultNtfyUrl, now);
    insertSetting.run('ntfy_topic', defaultNtfyTopic, now);
    insertSetting.run('ntfy_token', defaultNtfyToken, now);
    insertSetting.run('required_days', JSON.stringify([1, 2, 3, 4, 5]), now);
    insertSetting.run('vacation_mode', '0', now);

    const existingUsers = db.prepare('SELECT id FROM users ORDER BY id ASC').all() as Array<{
      id: number;
    }>;

    if (existingUsers.length === 0) {
      const info = db
        .prepare(
          `INSERT INTO users (name, avatar_color, keyboard_layout, active_lesson_id, created_at)
           VALUES (?, 'sky', 'qwertz_ch', ?, ?)`
        )
        .run('Enfant', FIRST_LESSON_ID, now);
      seedLessonsForUser(db, Number(info.lastInsertRowid));
    } else {
      for (const u of existingUsers) {
        seedLessonsForUser(db, u.id);
      }
    }
  });

  seedTx();
}

export function getRawSettings(db: Database.Database): RawSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));

  let requiredDays: number[] = [1, 2, 3, 4, 5];
  try {
    const parsed = JSON.parse(map.get('required_days') ?? '[1,2,3,4,5]');
    if (Array.isArray(parsed)) {
      requiredDays = parsed.map(Number).filter((d) => d >= 1 && d <= 7);
    }
  } catch {
    requiredDays = [1, 2, 3, 4, 5];
  }

  return {
    parent_pin_hash: map.get('parent_pin_hash') ?? hashPin('1234'),
    daily_goal_minutes: Math.max(1, Number(map.get('daily_goal_minutes') ?? '10') || 10),
    min_daily_accuracy: Math.min(100, Math.max(50, Number(map.get('min_daily_accuracy') ?? '85') || 85)),
    ntfy_server_url: map.get('ntfy_server_url') ?? 'https://ntfy.sh',
    ntfy_topic: map.get('ntfy_topic') ?? 'richon-infra-k7x2m9',
    ntfy_token: map.get('ntfy_token') ?? '',
    required_days: requiredDays,
    vacation_mode: map.get('vacation_mode') === '1',
  };
}

export function toParentSettingsDTO(raw: RawSettings): ParentSettingsDTO {
  return {
    daily_goal_minutes: raw.daily_goal_minutes,
    min_daily_accuracy: raw.min_daily_accuracy,
    ntfy_server_url: raw.ntfy_server_url,
    ntfy_topic: raw.ntfy_topic,
    ntfy_token_set: raw.ntfy_token.trim().length > 0,
    required_days: raw.required_days,
    vacation_mode: raw.vacation_mode,
  };
}

export function setSetting(db: Database.Database, key: string, value: string): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run(key, value, now);
}

export function getAllUsers(db: Database.Database): UserProfile[] {
  return db
    .prepare(
      'SELECT id, name, avatar_color, keyboard_layout, active_lesson_id FROM users ORDER BY id ASC'
    )
    .all() as UserProfile[];
}

export function getUserByIdOrDefault(
  db: Database.Database,
  requestedId?: number | string | null
): UserProfile {
  const numId =
    requestedId !== undefined && requestedId !== null && String(requestedId).trim() !== ''
      ? Number(requestedId)
      : NaN;

  if (Number.isInteger(numId) && numId > 0) {
    const found = db
      .prepare(
        'SELECT id, name, avatar_color, keyboard_layout, active_lesson_id FROM users WHERE id = ?'
      )
      .get(numId) as UserProfile | undefined;
    if (found) return found;
  }

  return db
    .prepare(
      'SELECT id, name, avatar_color, keyboard_layout, active_lesson_id FROM users ORDER BY id ASC LIMIT 1'
    )
    .get() as UserProfile;
}

export function getActiveUser(db: Database.Database, requestedId?: number | string | null): UserProfile {
  return getUserByIdOrDefault(db, requestedId);
}

export function createUser(
  db: Database.Database,
  params: { name: string; avatar_color?: AvatarColor; keyboard_layout?: KeyboardLayoutId }
): UserProfile {
  const now = new Date().toISOString();
  const cleanName = params.name.trim().slice(0, 40);
  const existingCount = (db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number })
    .cnt;
  const color: AvatarColor =
    params.avatar_color && VALID_AVATAR_COLORS.includes(params.avatar_color)
      ? params.avatar_color
      : VALID_AVATAR_COLORS[existingCount % VALID_AVATAR_COLORS.length];
  const layout: KeyboardLayoutId =
    params.keyboard_layout === 'azerty_fr' ? 'azerty_fr' : 'qwertz_ch';

  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO users (name, avatar_color, keyboard_layout, active_lesson_id, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(cleanName, color, layout, FIRST_LESSON_ID, now);
    const id = Number(info.lastInsertRowid);
    seedLessonsForUser(db, id);
    return getUserByIdOrDefault(db, id);
  });

  return tx();
}

export function getLessonProgressMap(
  db: Database.Database,
  userId: number
): Record<string, LessonProgressRecord> {
  const rows = db
    .prepare(
      `SELECT lesson_id, status, best_wpm, best_accuracy, attempts, completed_at, updated_at
       FROM lesson_progress WHERE user_id = ?`
    )
    .all(userId) as LessonProgressRecord[];

  const map: Record<string, LessonProgressRecord> = {};
  for (const r of rows) {
    map[r.lesson_id] = r;
  }
  return map;
}
