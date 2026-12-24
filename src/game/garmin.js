// Turns Garmin activities into the only thing the game needs: for each date,
// how many main sessions and how many mobility sessions were done.

const MOBILITY = /yoga|pilates|stretch|mobility|flexib/i;
const NOT_EXERCISE = /breath|meditat|driving|gaming|esport|motor|flying|boating|sedentary/i;

export const MIN_MAIN_SECS = 10 * 60;
export const MIN_MOBILITY_SECS = 5 * 60;

// Any real exercise counts as the day's main session: a hike or a bike ride
// instead of the planned run is a good trade, not a miss. Elapsed time is used
// because distance and moving time go wrong on a treadmill.
export function classify(activity) {
  const type = String((activity.activityType && activity.activityType.typeKey) || '');
  const secs = Math.max(Number(activity.duration) || 0, Number(activity.elapsedDuration) || 0);
  if (NOT_EXERCISE.test(type)) return null;
  if (MOBILITY.test(type)) return secs >= MIN_MOBILITY_SECS ? 'mobility' : null;
  return secs >= MIN_MAIN_SECS ? 'main' : null;
}

export function summarize(activities) {
  const days = {};
  for (const a of activities) {
    const date = String(a.startTimeLocal || '').slice(0, 10);
    const kind = classify(a);
    if (!kind || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const day = days[date] || (days[date] = [0, 0]);
    const i = kind === 'main' ? 0 : 1;
    day[i] = Math.min(2, day[i] + 1); // two is all the game ever needs to know
  }
  return days;
}
