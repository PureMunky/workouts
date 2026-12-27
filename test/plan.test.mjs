// The winter build: skills inside the strength sessions. Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, fromKey, sessionsFor, toKey } from '../src/plan.js';
import { playGame } from '../src/game/engine.js';
import { summarize } from '../src/game/garmin.js';

const START = '2026-12-28';
const days = Array.from({ length: 28 }, (_, i) => toKey(addDays(fromKey(START), i)));
const strength = days
  .map((k) => [k, sessionsFor(fromKey(k)).find((s) => s.id === 'strength')])
  .filter(([, s]) => s);

test('each week has one agility day and one acrobatics day, both with calisthenics', () => {
  assert.equal(strength.length, 8);
  for (let w = 0; w < 4; w++) {
    assert.deepEqual(strength.slice(w * 2, w * 2 + 2).map(([, s]) => s.title),
      ['Calisthenics + agility', 'Calisthenics + acrobatics']);
  }
  for (const [, s] of strength) {
    assert.equal(s.rounds, 3);
    assert.equal(s.exercises.length, 5);
    assert.equal(s.minutes, 20);
    assert.ok(s.skill.drills.every((d) => d.how && d.amount));
    const secs = s.skill.segments.reduce((sum, x) => sum + x.secs, 0);
    assert.ok(secs >= 330 && secs <= 360, `skill part is about 6 minutes, got ${secs}s`);
  }
});

test('skills step up in weeks 2 and 4 and hold in week 3', () => {
  const names = (i) => strength[i][1].skill.drills.map((d) => d.name).join();
  for (const d of [0, 1]) {
    assert.notEqual(names(d), names(2 + d));
    assert.equal(names(2 + d), names(4 + d));
    assert.notEqual(names(4 + d), names(6 + d));
  }
});

test('one 20-minute strength recording covers the whole session in the game', () => {
  const recorded = summarize(strength.map(([k]) => ({
    startTimeLocal: `${k} 08:00:00`, activityType: { typeKey: 'strength_training' }, duration: 1200
  })));
  const g = playGame({ today: '2027-01-26', results: { checkedAt: '2027-01-26T20:00:00Z', since: START, days: recorded } });
  for (const [k] of strength) assert.equal(g.days[k].main, 'done');
});
