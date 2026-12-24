// Made-up histories for the game. Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, fromKey, toKey } from '../src/plan.js';
import { playGame } from '../src/game/engine.js';
import { classify, summarize } from '../src/game/garmin.js';
import { CAMP_EVERY, LEAD, PEAK } from '../src/game/rules.js';

const START = '2026-12-28'; // a Monday
const day = (n) => toKey(addDays(fromKey(START), n));
const at = (key, hour) => { const d = fromKey(key); d.setHours(hour, 5, 0, 0); return d.toISOString(); };

// Same shape as the real plan: Mon/Fri strength, Tue/Thu/Sat run, daily mobility.
const plan = (date) => {
  const main = [null, 'strength', 'run', null, 'run', 'strength', 'run'][date.getDay()];
  return [main ? { id: main, type: main } : { id: 'rest', type: 'rest' }, { id: 'mobility', type: 'stretch' }];
};
const wants = (n) => plan(fromKey(day(n)))[0].type !== 'rest';

function play(n, doneOn, opts = {}) {
  const days = {};
  for (let i = 0; i <= n; i++) {
    const d = doneOn(i);
    if (d) days[day(i)] = d;
  }
  const { checked = at(day(n), 23), since = START, ...rest } = opts;
  return playGame({ today: day(n), results: { checkedAt: checked, since, days }, sessionsFor: plan, start: START, ...rest });
}
const perfect = (i) => [wants(i) ? 1 : 0, 1];

test('perfect week: climbs, earns gear and the bonus, Slouch stays far back', () => {
  const g = play(6, perfect);
  assert.equal(g.height, 5 * 300 + 7 * 100 + 300);
  assert.equal(g.lead, LEAD.max);
  assert.equal(g.gear.length, 1);
  assert.equal(g.streak, 5);
  assert.ok(g.week.perfect);
});

test('a perfect month reaches the first summit', () => {
  const g = play(27, perfect);
  assert.ok(g.best >= PEAK);
  assert.equal(g.summits, 1);
  assert.equal(g.gear.length, 4);
});

test('everything missed: caught, but never below zero', () => {
  const g = play(8, () => null);
  assert.equal(g.height, 0);
  assert.ok(g.events.some((e) => e.type === 'caught'));
  assert.ok(g.lead >= 1 && g.lead <= LEAD.max);
});

test('one bad week after three good ones is recoverable', () => {
  const before = play(20, perfect);
  const after = play(28, (i) => (i <= 20 ? perfect(i) : null));
  assert.equal(after.height, before.camp, 'falls to the last camp and no further');
  assert.ok(before.height - after.height < CAMP_EVERY);
  assert.equal(after.gear.length, before.gear.length - 1, 'loses one piece of gear');
  const back = play(34, (i) => (i <= 20 || i >= 28 ? perfect(i) : null));
  assert.equal(back.stolen.length, 0, 'three sessions in a row win it back');
  assert.ok(back.height > before.height, 'one good week more than repairs it');
});

test('four of five sessions still earns gear, without the bonus', () => {
  const g = play(6, (i) => (i === 1 ? [0, 1] : perfect(i)), { checked: at(day(7), 13) });
  assert.equal(g.gear.length, 1);
  assert.ok(!g.week.perfect);
});

test('a day is not missed until it was checked after noon the next day', () => {
  assert.equal(play(1, () => null, { checked: at(day(1), 9) }).days[day(0)].main, 'pending');
  assert.equal(play(1, () => null, { checked: at(day(1), 13) }).days[day(0)].main, 'missed');
});

test('if checks stop, nothing more counts as missed', () => {
  const g = play(20, () => null, { checked: at(day(1), 9) });
  assert.equal(g.lead, LEAD.start);
  assert.ok(Object.values(g.days).every((d) => d.main !== 'missed'));
});

test('a workout that syncs late undoes the miss completely', () => {
  const onTime = play(6, perfect);
  const before = play(6, (i) => (i === 0 ? null : perfect(i)));
  assert.equal(before.days[day(0)].main, 'missed');
  assert.equal(onTime.days[day(0)].main, 'done');
  assert.ok(before.height < onTime.height);
  assert.equal(onTime.height, 2500);
});

test('a missed session can be made up on a rest day, for half the climb', () => {
  // Miss Tuesday, do it on Wednesday.
  const g = play(2, (i) => [[1, 1], [0, 1], [1, 1]][i]);
  assert.equal(g.days[day(1)].main, 'madeup');
  assert.equal(g.days[day(2)].makesUpFor, day(1));
  assert.equal(g.height, 300 + 150 + 300);
  assert.equal(g.lead, LEAD.max);
});

test('Friday strength moved to Saturday beside the run', () => {
  const g = play(5, (i) => (i === 4 ? [0, 1] : i === 5 ? [2, 1] : perfect(i)));
  assert.equal(g.days[day(4)].main, 'madeup');
  assert.equal(g.days[day(5)].main, 'done');
});

test('a make-up three days later is too late', () => {
  const g = play(4, (i) => [[1, 1], [0, 1], [0, 1], [1, 1], [2, 1]][i]);
  assert.equal(g.days[day(1)].main, 'missed');
});

test('extra workouts never score, so there is no reward for overtraining', () => {
  const normal = play(6, perfect);
  const daily = play(6, () => [2, 2]);
  assert.equal(daily.height, normal.height);
  assert.equal(daily.gear.length, normal.gear.length);
});

test('sheltered days cost nothing and gear can still be earned', () => {
  const shelters = [1, 2, 3].map(day);
  const g = play(6, (i) => (i >= 1 && i <= 3 ? null : perfect(i)), { shelters, checked: at(day(7), 13) });
  assert.ok(!g.events.some((e) => e.type === 'miss' || e.type === 'caught'));
  assert.equal(g.days[day(1)].main, 'sheltered');
  assert.equal(g.gear.length, 1);
});

test('a workout done on a sheltered day still counts', () => {
  assert.equal(play(1, perfect, { shelters: [day(1)] }).days[day(1)].main, 'done');
});

test('a gap between plans costs nothing, and up to four workouts a week score', () => {
  const none = { sessionsFor: () => null };
  const idle = play(13, () => null, none);
  assert.equal(idle.height, 0);
  assert.equal(idle.lead, LEAD.start);
  assert.equal(play(6, () => [1, 0], none).height, 4 * 300);
});

test('the game carries on across a gap and into a new block', () => {
  const gap = { sessionsFor: (d) => (toKey(d) >= day(7) && toKey(d) <= day(13) ? null : plan(d)) };
  const g = play(20, (i) => (i >= 7 && i <= 13 ? null : perfect(i)), gap);
  assert.equal(g.gear.length, 2);
  assert.equal(g.height, 2 * 2500);
});

test('days before the start, or before Garmin was connected, never count', () => {
  assert.equal(playGame({ today: '2026-12-26', results: { checkedAt: at('2026-12-26', 13), since: '2026-12-26', days: {} }, sessionsFor: plan, start: START }).status, 'before');
  const late = play(9, () => null, { since: day(9) });
  assert.equal(Object.keys(late.days).length, 1);
  assert.equal(late.lead, LEAD.start);
  assert.equal(playGame({ today: day(5), results: null, sessionsFor: plan, start: START }).status, 'unconnected');
});

test('it runs on the real plan file, including dates past its end', () => {
  const g = playGame({ today: '2027-01-10', results: { checkedAt: at('2027-01-10', 13), since: '2026-12-15', days: { '2026-12-15': [1, 1] } }, start: '2026-12-15' });
  assert.equal(g.status, 'live');
  assert.equal(g.days['2026-12-15'].main, 'done');
});

const act = (typeKey, duration, elapsedDuration = duration, date = START) => ({
  activityType: { typeKey }, duration, elapsedDuration, startTimeLocal: `${date} 08:10:00`
});

test('Garmin activities are read by type and elapsed time', () => {
  assert.equal(classify(act('running', 71, 1505)), 'main', 'the Dec 1 treadmill run');
  assert.equal(classify(act('treadmill_running', 1600)), 'main');
  assert.equal(classify(act('strength_training', 1200)), 'main');
  assert.equal(classify(act('walking', 1800)), 'main');
  assert.equal(classify(act('yoga', 596)), 'mobility', 'the Dec 23 yoga, just under 10 minutes');
  assert.equal(classify(act('yoga', 245)), null);
  assert.equal(classify(act('running', 120)), null);
  assert.equal(classify(act('breathwork', 1200)), null);
});

test('only a date and two small numbers are kept', () => {
  const days = summarize([act('running', 1600), act('yoga', 600), act('running', 1600), act('running', 1600), { ...act('running', 1600), startTimeLocal: undefined }]);
  assert.deepEqual(days, { [START]: [2, 1] });
});
