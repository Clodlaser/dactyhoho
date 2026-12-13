import type Database from 'better-sqlite3';
import type { StreakInfo } from '../../shared/src/index.js';
import { getIsoWeekday, shiftDateStr } from './db.js';

interface VacationPeriod {
  start_date: string;
  end_date: string | null;
}

export function getVacationPeriods(db: Database.Database): VacationPeriod[] {
  return db
    .prepare('SELECT start_date, end_date FROM vacation_periods ORDER BY start_date ASC')
    .all() as VacationPeriod[];
}

export function isDateInVacation(
  dateStr: string,
  periods: VacationPeriod[],
  currentVacationMode: boolean,
  todayStr: string
): boolean {
  if (currentVacationMode && dateStr === todayStr) {
    return true;
  }
  for (const p of periods) {
    if (dateStr >= p.start_date && (p.end_date === null || dateStr <= p.end_date)) {
      return true;
    }
  }
  return false;
}

export function toggleVacationMode(
  db: Database.Database,
  enable: boolean,
  todayStr: string
): void {
  const now = new Date().toISOString();
  const openPeriod = db
    .prepare('SELECT id, start_date FROM vacation_periods WHERE end_date IS NULL ORDER BY id DESC LIMIT 1')
    .get() as { id: number; start_date: string } | undefined;

  if (enable) {
    if (!openPeriod) {
      db.prepare(
        'INSERT INTO vacation_periods (start_date, end_date, created_at) VALUES (?, NULL, ?)'
      ).run(todayStr, now);
    }
  } else if (openPeriod) {
    // Close the period on yesterday if it started earlier, or today if started today
    const closeDate = openPeriod.start_date < todayStr ? shiftDateStr(todayStr, -1) : todayStr;
    db.prepare('UPDATE vacation_periods SET end_date = ? WHERE id = ?').run(closeDate, openPeriod.id);
  }
}

export function calculateStreak(
  db: Database.Database,
  userId: number,
  todayStr: string,
  requiredDays: number[],
  vacationMode: boolean
): StreakInfo {
  const rows = db
    .prepare(
      'SELECT date, goal_met FROM daily_progress WHERE user_id = ? AND date <= ? ORDER BY date ASC'
    )
    .all(userId, todayStr) as Array<{ date: string; goal_met: number }>;

  const goalMetDates = new Set(rows.filter((r) => r.goal_met === 1).map((r) => r.date));
  const periods = getVacationPeriods(db);
  const reqSet = new Set(requiredDays);

  // Current streak walking backwards from todayStr (up to 365 days)
  let currentStreak = 0;
  let cursor = todayStr;

  if (goalMetDates.has(todayStr)) {
    currentStreak += 1;
  }
  cursor = shiftDateStr(todayStr, -1);

  for (let i = 0; i < 365; i++) {
    if (goalMetDates.has(cursor)) {
      currentStreak += 1;
    } else {
      const weekday = getIsoWeekday(cursor);
      const isVacation = isDateInVacation(cursor, periods, false, todayStr);
      if (isVacation || !reqSet.has(weekday)) {
        // Frozen / optional day: skip without breaking streak
      } else {
        break;
      }
    }
    cursor = shiftDateStr(cursor, -1);
  }

  // Longest streak across recorded history (walking forward from earliest recorded day or 180 days ago)
  let longestStreak = currentStreak;
  if (rows.length > 0) {
    const startDate = rows[0].date;
    let running = 0;
    let scan = startDate;
    for (let i = 0; i < 1000 && scan <= todayStr; i++) {
      if (goalMetDates.has(scan)) {
        running += 1;
        if (running > longestStreak) longestStreak = running;
      } else {
        const weekday = getIsoWeekday(scan);
        const isVacation = isDateInVacation(scan, periods, vacationMode, todayStr);
        if (!isVacation && reqSet.has(weekday) && scan < todayStr) {
          running = 0;
        }
      }
      scan = shiftDateStr(scan, 1);
    }
  }

  return {
    current_streak: currentStreak,
    longest_streak: longestStreak,
    vacation_mode: vacationMode,
    required_days: requiredDays,
    today_is_required: reqSet.has(getIsoWeekday(todayStr)) && !vacationMode,
  };
}

export function getHeatmap90Days(
  db: Database.Database,
  userId: number,
  todayStr: string,
  requiredDays: number[],
  vacationMode: boolean
): Array<{
  date: string;
  active_ms: number;
  goal_met: boolean;
  is_vacation: boolean;
  is_required: boolean;
}> {
  const startStr = shiftDateStr(todayStr, -89);
  const rows = db
    .prepare(
      'SELECT date, active_ms, goal_met FROM daily_progress WHERE user_id = ? AND date >= ? AND date <= ?'
    )
    .all(userId, startStr, todayStr) as Array<{
    date: string;
    active_ms: number;
    goal_met: number;
  }>;

  const byDate = new Map(rows.map((r) => [r.date, r]));
  const periods = getVacationPeriods(db);
  const reqSet = new Set(requiredDays);

  const result = [];
  for (let offset = -89; offset <= 0; offset++) {
    const d = shiftDateStr(todayStr, offset);
    const rec = byDate.get(d);
    const isVacation = isDateInVacation(d, periods, vacationMode, todayStr);
    result.push({
      date: d,
      active_ms: rec?.active_ms ?? 0,
      goal_met: rec?.goal_met === 1,
      is_vacation: isVacation,
      is_required: reqSet.has(getIsoWeekday(d)) && !isVacation,
    });
  }
  return result;
}

export function getChart30Days(
  db: Database.Database,
  userId: number,
  todayStr: string
): Array<{
  date: string;
  avg_wpm: number;
  avg_accuracy: number;
  active_minutes: number;
}> {
  const startStr = shiftDateStr(todayStr, -29);
  const rows = db
    .prepare(
      'SELECT date, active_ms, avg_wpm, avg_accuracy FROM daily_progress WHERE user_id = ? AND date >= ? AND date <= ?'
    )
    .all(userId, startStr, todayStr) as Array<{
    date: string;
    active_ms: number;
    avg_wpm: number;
    avg_accuracy: number;
  }>;

  const byDate = new Map(rows.map((r) => [r.date, r]));
  const result = [];
  for (let offset = -29; offset <= 0; offset++) {
    const d = shiftDateStr(todayStr, offset);
    const rec = byDate.get(d);
    result.push({
      date: d,
      avg_wpm: rec ? Math.round(rec.avg_wpm * 10) / 10 : 0,
      avg_accuracy: rec ? Math.round(rec.avg_accuracy * 10) / 10 : 0,
      active_minutes: rec ? Math.round((rec.active_ms / 60_000) * 10) / 10 : 0,
    });
  }
  return result;
}
