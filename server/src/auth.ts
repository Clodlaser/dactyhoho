import crypto from 'node:crypto';
import type Database from 'better-sqlite3';
import type { NextFunction, Request, Response } from 'express';

export const PARENT_COOKIE_NAME = 'dactylo_parent_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createParentSession(db: Database.Database): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);

  // Prune expired sessions opportunistically
  db.prepare('DELETE FROM parent_sessions WHERE expires_at <= ?').run(now.toISOString());

  db.prepare(
    'INSERT INTO parent_sessions (token, created_at, expires_at) VALUES (?, ?, ?)'
  ).run(token, now.toISOString(), expires.toISOString());

  return token;
}

export function isValidParentSession(db: Database.Database, token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const row = db
    .prepare('SELECT token, expires_at FROM parent_sessions WHERE token = ?')
    .get(token) as { token: string; expires_at: string } | undefined;

  if (!row) return false;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM parent_sessions WHERE token = ?').run(token);
    return false;
  }
  return true;
}

export function deleteParentSession(db: Database.Database, token: string | undefined): void {
  if (!token) return;
  db.prepare('DELETE FROM parent_sessions WHERE token = ?').run(token);
}

export function setParentCookie(res: Response, token: string): void {
  res.cookie(PARENT_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

export function clearParentCookie(res: Response): void {
  res.clearCookie(PARENT_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
  });
}

// Lightweight in-memory brute-force protection for PIN login
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= 12) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLogins(ip: string): void {
  loginAttempts.delete(ip);
}

export function createRequireParentAuth(db: Database.Database) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = req.cookies?.[PARENT_COOKIE_NAME] as string | undefined;
    if (!isValidParentSession(db, token)) {
      res.status(401).json({ error: 'Authentification parent requise.' });
      return;
    }
    next();
  };
}
