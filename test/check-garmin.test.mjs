// The Garmin check against a stand-in for Garmin. Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildResults, getActivities } from '../scripts/check-garmin.mjs';

const run = (date) => ({ activityName: 'Secret route', startLatitude: 1, averageHR: 150, activityType: { typeKey: 'running' }, duration: 1600, elapsedDuration: 1600, startTimeLocal: `${date} 08:10:00` });

function garmin(activities, { status = 200 } = {}) {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    if (status !== 200) return { ok: false, status };
    if (url.endsWith('/token')) return { ok: true, status, text: async () => 'eyJ.test\n' };
    const q = new URL(url).searchParams;
    const start = Number(q.get('start'));
    return { ok: true, status, json: async () => activities.slice(start, start + Number(q.get('limit'))) };
  };
  return { fetcher, calls };
}

test('signs in with the key, then reads every page', async () => {
  const { fetcher, calls } = garmin(Array.from({ length: 150 }, () => run('2027-01-04')));
  const got = await getActivities('k', '2026-12-01', '2027-01-04', fetcher);
  assert.equal(got.length, 150);
  assert.equal(calls[0].options.headers.Authorization, 'ApiKey k');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer eyJ.test');
  assert.equal(calls.length, 3);
});

test('an expired key says what to do and never prints the key', async () => {
  const { fetcher } = garmin([], { status: 401 });
  await assert.rejects(getActivities('sekrit', 'a', 'b', fetcher), (e) => /make a new one/.test(e.message) && !/sekrit/.test(e.message));
});

// Fails the first requests with the given answers, then works.
function shaky(problems, activities) {
  const { fetcher } = garmin(activities);
  const left = [...problems];
  const waits = [];
  return {
    waits,
    wait: async (secs) => { waits.push(secs); },
    fetcher: async (url, options) => {
      if (!left.length) return fetcher(url, options);
      const status = left.shift();
      if (!status) throw new TypeError('fetch failed');
      return { ok: false, status };
    }
  };
}

test('a slow or unreachable Garmin is tried again', async () => {
  const { fetcher, wait, waits } = shaky([504, null, 429], [run('2027-01-04')]);
  assert.equal((await getActivities('k', 'a', 'b', fetcher, wait)).length, 1);
  assert.deepEqual(waits, [5, 20, 60]);
});

test('it gives up after four tries, and at once on a refused key', async () => {
  const down = shaky([504, 504, 504, 504, 504], []);
  await assert.rejects(getActivities('k', 'a', 'b', down.fetcher, down.wait), /answered 504 \(sign-in\)/);
  assert.equal(down.waits.length, 3);
  const refused = shaky([401], []);
  await assert.rejects(getActivities('k', 'a', 'b', refused.fetcher, refused.wait), /refused the key/);
  assert.equal(refused.waits.length, 0);
});

test('only dates and counts are published', () => {
  const r = buildResults(null, [run('2026-12-28')], new Date('2026-12-28T18:17:00Z'), '2026-11-13');
  assert.deepEqual(r, { checkedAt: '2026-12-28T18:17:00.000Z', since: '2026-12-28', days: { '2026-12-28': [1, 0] } });
});

test('workouts from before the game starts are not published', () => {
  const r = buildResults(null, [run('2026-12-23')], new Date('2026-12-24T18:17:00Z'), '2026-11-09');
  assert.deepEqual(r.days, {});
});

test('older days are kept, recent ones are read again', () => {
  const previous = { since: '2026-12-24', days: { '2026-12-28': [1, 1], '2027-03-01': [1, 0] } };
  const r = buildResults(previous, [run('2027-03-02')], new Date('2027-03-03T18:17:00Z'), '2027-01-17');
  assert.deepEqual(r.days, { '2026-12-28': [1, 1], '2027-03-02': [1, 0] });
  assert.equal(r.since, '2026-12-24');
});
