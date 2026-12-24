// One-off read-only check that Garmin's answers have the shape the game expects.
// This log is public: it prints yes or no only, never a date, type or number.
import { getActivities } from './check-garmin.mjs';
import { classify } from '../src/game/garmin.js';
import { addDays, toKey } from '../src/plan.js';
const yn = (b) => (b ? 'yes' : 'no');
const now = new Date();
try {
  const all = await getActivities((process.env.GARMIN_API_KEY || '').trim(), toKey(addDays(now, -45)), toKey(now));
  const good = (a) => /^\d{4}-\d{2}-\d{2}/.test(String(a.startTimeLocal)) && !!a.activityType?.typeKey && Number(a.duration) > 0;
  const newest = [...all].sort((a, b) => String(b.startTimeLocal).localeCompare(String(a.startTimeLocal)))[0];
  console.log('Garmin sent workouts:', yn(all.length > 0));
  console.log('Fields as expected on all:', yn(all.length > 0 && all.every(good)));
  console.log('Newest one would count in the game:', yn(newest && classify(newest)));
} catch (e) { console.error(e.message); process.exit(1); }
