import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  ALL_LESSONS,
  buildTargetedDrillText,
  calculateAccuracy,
  calculateNetWpm,
  getCharacterInstruction,
  getLessonById,
  getLessonTextForLayout,
  isLessonValidated,
  MODULES,
} from '../../shared/src/index.js';
import { createUser, getAllUsers, getLessonProgressMap, initDatabase, setSetting } from './db.js';
import { calculateStreak, toggleVacationMode } from './streak.js';
import { maybeTriggerDailyNtfy } from './ntfy.js';

test('Metrics: Net WPM, accuracy and lesson validation threshold', () => {
  // 60 valid chars in 60s = 12 WPM
  assert.equal(calculateNetWpm(60, 60_000), 12);
  assert.equal(calculateNetWpm(100, 60_000), 20);
  assert.equal(calculateNetWpm(5, 100), 0); // < 500ms guard

  assert.equal(calculateAccuracy(90, 10), 90);
  assert.equal(calculateAccuracy(0, 0), 100);

  assert.equal(isLessonValidated(12, 90), true);
  assert.equal(isLessonValidated(11.9, 95), false);
  assert.equal(isLessonValidated(20, 89.9), false);
});

test('QWERTZ CH-FR & AZERTY FR layouts: opposite Shift and dead-key decomposition', () => {
  // Left-hand uppercase 'A' requires ShiftRight
  const upperA = getCharacterInstruction('qwertz_ch', 'A');
  assert.ok(upperA);
  assert.equal(upperA.steps.length, 1);
  assert.equal(upperA.steps[0].code, 'KeyA');
  assert.equal(upperA.steps[0].shiftCode, 'ShiftRight');

  // Right-hand uppercase 'J' requires ShiftLeft
  const upperJ = getCharacterInstruction('qwertz_ch', 'J');
  assert.ok(upperJ);
  assert.equal(upperJ.steps[0].code, 'KeyJ');
  assert.equal(upperJ.steps[0].shiftCode, 'ShiftLeft');

  // Swiss French ç = Digit4 (left_index) + ShiftRight
  const cedilla = getCharacterInstruction('qwertz_ch', 'ç');
  assert.ok(cedilla);
  assert.equal(cedilla.steps[0].code, 'Digit4');
  assert.equal(cedilla.steps[0].shiftCode, 'ShiftRight');

  // Swiss French dedicated home-row é = Semicolon without Shift
  const eAcute = getCharacterInstruction('qwertz_ch', 'é');
  assert.ok(eAcute);
  assert.equal(eAcute.steps[0].code, 'Semicolon');
  assert.equal(eAcute.steps[0].shiftCode, null);

  // Dead-key composition for ê in forêt: Equal(^) then KeyE(e)
  const eCirc = getCharacterInstruction('qwertz_ch', 'ê');
  assert.ok(eCirc);
  assert.equal(eCirc.steps.length, 2);
  assert.equal(eCirc.steps[0].code, 'Equal');
  assert.equal(eCirc.steps[0].deadKeySymbol, '^');
  assert.equal(eCirc.steps[1].code, 'KeyE');

  // AZERTY FR: ê uses BracketLeft(^) then KeyE(e)
  const azertyECirc = getCharacterInstruction('azerty_fr', 'ê');
  assert.ok(azertyECirc);
  assert.equal(azertyECirc.steps.length, 2);
  assert.equal(azertyECirc.steps[0].code, 'BracketLeft');
  assert.equal(azertyECirc.steps[1].code, 'KeyE');
});

test('Curriculum: 6 modules populated, all chars typeable, real words in reviews & targeted drills', () => {
  assert.equal(MODULES.length, 6);
  assert.ok(ALL_LESSONS.length >= 30);

  // Every character in every lesson must be resolvable on both QWERTZ CH-FR and AZERTY FR
  for (const layout of ['qwertz_ch', 'azerty_fr'] as const) {
    for (const lesson of ALL_LESSONS) {
      const txt = getLessonTextForLayout(lesson, layout);
      for (const ch of Array.from(txt)) {
        assert.ok(
          getCharacterInstruction(layout, ch),
          `Untypeable char "${ch}" in lesson ${lesson.id} on layout ${layout}`
        );
      }
    }
  }

  // Module 1 review uses strictly home-row keys + spaces
  const m1Review = getLessonById('m1-l6')!;
  const homeRowChars = new Set(['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'é', ' ']);
  for (const ch of Array.from(m1Review.text)) {
    assert.ok(homeRowChars.has(ch), `Unexpected non-home-row char "${ch}" in m1-l6`);
  }

  // Targeted drill uses real words only (no synthetic "êê êa êe" warmup)
  const drill = buildTargetedDrillText(['ê', 'z', 'q']);
  assert.ok(drill.length >= 350);
  assert.ok(drill.includes('ê'));
  assert.ok(!drill.includes('êê'));
  assert.ok(!drill.includes('zz za'));
});

test('Streak calculation respects optional weekends and vacation mode freeze', () => {
  const db = initDatabase(':memory:');
  const now = new Date().toISOString();

  // Suppose today is Monday 2026-12-14 (ISO weekday 1), Fri 2026-12-11 and Thu 2026-12-10 validated, Sat/Sun optional
  const insertDaily = db.prepare(
    `INSERT INTO daily_progress (user_id, date, active_ms, valid_chars, error_chars, avg_wpm, avg_accuracy, goal_met, updated_at)
     VALUES (1, ?, 600000, 600, 10, 12, 98, 1, ?)`
  );
  insertDaily.run('2026-12-10', now); // Thu
  insertDaily.run('2026-12-11', now); // Fri
  // Sat 12-12 & Sun 12-13 skipped (optional!)

  const streak = calculateStreak(db, 1, '2026-12-14', [1, 2, 3, 4, 5], false);
  assert.equal(streak.current_streak, 2);

  // Now simulate vacation on Mon 12-14 and check Tue 12-15: streak stays frozen at 2!
  toggleVacationMode(db, true, '2026-12-14');
  const streakDuringVacation = calculateStreak(db, 1, '2026-12-15', [1, 2, 3, 4, 5], true);
  assert.equal(streakDuringVacation.current_streak, 2);

  db.close();
});

test('ntfy daily notification triggers once atomically and sends expected headers/body', async () => {
  const received: Array<{
    url?: string;
    headers: http.IncomingHttpHeaders;
    body: string;
  }> = [];

  const mockServer = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      received.push({ url: req.url, headers: req.headers, body });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"id":"ok"}');
    });
  });

  await new Promise<void>((resolve) => mockServer.listen(0, '127.0.0.1', () => resolve()));
  const addr = mockServer.address();
  assert.ok(addr && typeof addr === 'object');
  const mockUrl = `http://127.0.0.1:${addr.port}`;

  const db = initDatabase(':memory:');
  setSetting(db, 'ntfy_server_url', mockUrl);
  setSetting(db, 'ntfy_topic', 'test-topic-xyz');
  setSetting(db, 'ntfy_token', 'secret-token-123');
  setSetting(db, 'daily_goal_minutes', '10');
  setSetting(db, 'min_daily_accuracy', '85');

  const todayStr = '2026-12-13';
  db.prepare(
    `INSERT INTO daily_progress (user_id, date, active_ms, valid_chars, error_chars, avg_wpm, avg_accuracy, goal_met, notified_at, updated_at)
     VALUES (1, ?, 610000, 900, 30, 18, 96.8, 0, NULL, ?)`
  ).run(todayStr, new Date().toISOString());

  const first = await maybeTriggerDailyNtfy(db, 1, todayStr);
  const second = await maybeTriggerDailyNtfy(db, 1, todayStr);

  assert.equal(first, true);
  assert.equal(second, false); // Idempotent: never duplicates!
  assert.equal(received.length, 1);
  assert.equal(received[0].url, '/test-topic-xyz');
  assert.equal(received[0].headers['authorization'], 'Bearer secret-token-123');
  assert.equal(received[0].headers['tags'], 'white_check_mark,keyboard');
  assert.equal(received[0].headers['priority'], 'default');
  assert.ok(String(received[0].headers['title']).includes('Enfant'));
  assert.ok(received[0].body.includes('Temps actif'));
  assert.ok(received[0].body.includes('Précision'));

  // Multi-user isolation: create 2nd child Emma and verify independent lessons & ntfy
  const emma = createUser(db, { name: 'Emma', avatar_color: 'emerald', keyboard_layout: 'qwertz_ch' });
  assert.equal(getAllUsers(db).length, 2);
  const emmaProgress = getLessonProgressMap(db, emma.id);
  assert.equal(Object.keys(emmaProgress).length, ALL_LESSONS.length);
  assert.equal(emmaProgress['m1-l1'].status, 'in_progress');
  assert.equal(emmaProgress['m1-l2'].status, 'locked');

  db.prepare(
    `INSERT INTO daily_progress (user_id, date, active_ms, valid_chars, error_chars, avg_wpm, avg_accuracy, goal_met, notified_at, updated_at)
     VALUES (?, ?, 620000, 950, 20, 19, 97.9, 0, NULL, ?)`
  ).run(emma.id, todayStr, new Date().toISOString());

  const emmaNotif = await maybeTriggerDailyNtfy(db, emma.id, todayStr);
  assert.equal(emmaNotif, true);
  assert.equal(received.length, 2);
  assert.ok(String(received[1].headers['title']).includes('Emma'));

  db.close();
  await new Promise<void>((resolve) => mockServer.close(() => resolve()));
});
