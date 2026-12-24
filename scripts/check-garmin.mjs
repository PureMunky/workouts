// Asks Garmin which workouts were done and writes results.json for the page.
// Runs in the "Check Garmin" workflow. Uses only what Node has built in.
//
//   GARMIN_API_KEY=... node scripts/check-garmin.mjs previous.json results.json
//
// The logs of a public repo are public, so nothing about the workouts is
// printed, and error replies are never echoed.

import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { addDays, fromKey, toKey } from '../src/plan.js';
import { GAME_START } from '../src/game/rules.js';
import { summarize } from '../src/game/garmin.js';

const API = 'https://personal.connectapi.garmin.com';
const PAGE = 99;
const LOOK_BACK = 45; // days re-read each time, so late syncs and deletions are seen

const WAITS = [5, 20, 60]; // seconds before each new try when Garmin is slow or down
const sleep = (secs) => new Promise((done) => setTimeout(done, secs * 1000));

async function ask(fetcher, url, options, what, wait = sleep) {
  for (let tries = 0; ; tries++) {
    let res = null;
    try {
      res = await fetcher(url, { ...options, signal: AbortSignal.timeout(30000) });
    } catch (e) { /* no connection or no answer in time: treated like a 5xx below */ }
    if (res && res.ok) return res;
    if (res && (res.status === 401 || res.status === 403)) {
      throw new Error(`Garmin refused the key (${what}). It has probably expired: make a new one in Garmin Connect and update the GARMIN_API_KEY secret.`);
    }
    const passing = !res || res.status === 429 || res.status >= 500;
    if (!passing || tries >= WAITS.length) {
      throw new Error(`Garmin ${res ? `answered ${res.status}` : 'did not answer'} (${what}). The next run will try again.`);
    }
    await wait(WAITS[tries]);
  }
}

export async function getActivities(key, from, to, fetcher = fetch, wait = sleep) {
  const tokenRes = await ask(
    fetcher,
    `${API}/personalapitoken-service/personal-api/personal-api-key/token`,
    { method: 'POST', headers: { Authorization: `ApiKey ${key}` } },
    'sign-in',
    wait
  );
  const token = (await tokenRes.text()).trim(); // the token comes as plain text

  const all = [];
  for (let start = 0; start < PAGE * 20; start += PAGE) {
    const query = new URLSearchParams({ start, limit: PAGE, startDate: from, endDate: to });
    const res = await ask(
      fetcher,
      `${API}/activitylist-service/activities/search/activities?${query}`,
      { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } },
      'activities',
      wait
    );
    const page = await res.json();
    if (!Array.isArray(page)) throw new Error('Garmin sent something unexpected. The next run will try again.');
    all.push(...page);
    if (page.length < PAGE) return all;
  }
  return all;
}

export function buildResults(previous, activities, now, from) {
  const today = toKey(now);
  const since = (previous && previous.since) || today;
  const firstDay = since > GAME_START ? since : GAME_START;
  const days = {};
  // Keep what is older than this check's window, replace what is inside it.
  for (const [k, v] of Object.entries((previous && previous.days) || {})) if (k < from) days[k] = v;
  for (const [k, v] of Object.entries(summarize(activities))) if (k >= from) days[k] = v;
  const kept = Object.keys(days).filter((k) => k >= firstDay).sort();
  return {
    checkedAt: now.toISOString(),
    since,
    days: Object.fromEntries(kept.map((k) => [k, days[k]]))
  };
}

async function main() {
  const [, , previousPath, outPath] = process.argv;
  const key = (process.env.GARMIN_API_KEY || '').trim();
  if (!key) {
    console.log('Garmin is not connected yet: add the GARMIN_API_KEY secret to start the game.');
    return;
  }
  let previous = null;
  try {
    previous = JSON.parse(await readFile(previousPath, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw new Error('The earlier results could not be read, so nothing was changed.');
  }

  const now = new Date();
  const from = toKey(addDays(now, -LOOK_BACK));
  const activities = await getActivities(key, from, toKey(now));
  await writeFile(outPath, JSON.stringify(buildResults(previous, activities, now, from)) + '\n');
  console.log('Garmin checked.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
