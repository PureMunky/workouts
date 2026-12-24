import React from '../react.js';
// The whole game, worked out fresh from the training plan and the results.
// Nothing is stored between visits, so a workout that syncs late simply
// repairs the past the next time the page loads.
import { addDays, fromKey, sessionsFor as planSessions, startOfWeek, toKey } from '../plan.js';
import { CAMP_EVERY, CLIMB, FREE_CLIMBS, GAME_START, GEAR, GEAR_SHARE, LEAD, MAKE_UP_DAYS, MOUNTAINS, PEAK, WIN_BACK } from './rules.js';
const next = (key, n = 1) => toKey(addDays(fromKey(key), n));
const isMain = (s) => s.id !== 'mobility' && s.type !== 'rest';
// A day can be judged once Garmin has been checked after noon the next day,
// which leaves the watch a morning to sync.
function judgedFrom(key) {
    const d = fromKey(next(key));
    d.setHours(12, 0, 0, 0);
    return d.getTime();
}
export function gearAt(i) {
    const item = GEAR[i % GEAR.length];
    const lap = Math.floor(i / GEAR.length);
    return lap === 0 ? item : { ...item, id: `${item.id}-${lap}`, name: `Golden ${item.name.toLowerCase()}` };
}
export const mountainName = (i) => MOUNTAINS[i % MOUNTAINS.length];
// results:  { checkedAt, since, days: { 'YYYY-MM-DD': [mainCount, mobilityCount] } } or null
// shelters: ['YYYY-MM-DD', ...] days marked sick, hurt or travelling
export function playGame({ results, today, shelters = [], sessionsFor = planSessions, start = GAME_START }) {
    const firstDay = results && results.since > start ? results.since : start;
    const checkedAt = results ? Date.parse(results.checkedAt) : NaN;
    const sheltered = new Set(shelters);
    const state = {
        status: !results ? 'unconnected' : today < firstDay ? 'before' : 'live',
        firstDay,
        height: 0,
        best: 0,
        lead: LEAD.start,
        streak: 0,
        gear: [],
        stolen: [],
        winBackLeft: 0,
        days: {},
        events: [],
        week: { done: 0, planned: 0, need: 0, earned: false }
    };
    if (state.status !== 'live')
        return finish(state);
    // ---------- 1. what was planned and what was done ----------
    const keys = [];
    for (let k = firstDay; k <= today; k = next(k))
        keys.push(k);
    const info = {};
    for (const k of keys) {
        const plan = sessionsFor(fromKey(k));
        const [mains, mobs] = (results.days && results.days[k]) || [0, 0];
        info[k] = {
            planned: Boolean(plan),
            wantsMain: Boolean(plan && plan.some(isMain)),
            wantsMobility: Boolean(plan && plan.some((s) => s.id === 'mobility')),
            mains,
            mobs,
            judged: checkedAt >= judgedFrom(k),
            sheltered: sheltered.has(k)
        };
    }
    // A spare main session makes up for one missed in the last couple of days.
    for (const k of keys) {
        const d = info[k];
        if (!d.planned || d.mains - (d.wantsMain ? 1 : 0) < 1)
            continue;
        for (let back = MAKE_UP_DAYS; back >= 1; back--) {
            const missed = info[next(k, -back)];
            if (missed && missed.wantsMain && !missed.mains && !missed.madeUpOn && !missed.sheltered) {
                missed.madeUpOn = k;
                d.makesUpFor = next(k, -back);
                break;
            }
        }
    }
    // ---------- 2. play the days in order ----------
    const say = (date, type, text) => state.events.push({ date, type, text });
    const floor = () => Math.floor(state.best / CAMP_EVERY) * CAMP_EVERY;
    const climb = (date, feet) => {
        const before = Math.floor(state.best / CAMP_EVERY);
        state.height = Math.max(floor(), state.height + feet);
        state.best = Math.max(state.best, state.height);
        const after = Math.floor(state.best / CAMP_EVERY);
        for (let c = before + 1; c <= after; c++) {
            if ((c * CAMP_EVERY) % PEAK === 0) {
                say(date, 'summit', `You reached the top of ${mountainName((c * CAMP_EVERY) / PEAK - 1)}!`);
            }
            else {
                say(date, 'camp', `New camp at ${((c * CAMP_EVERY) % PEAK).toLocaleString('en-US')} ft. You can't fall below it.`);
            }
        }
    };
    let sinceTheft = 0;
    let nextGear = 0;
    let week = null;
    for (const k of keys) {
        const d = info[k];
        const monday = toKey(startOfWeek(fromKey(k)));
        if (!week || week.monday !== monday)
            week = openWeek(monday, firstDay, sessionsFor, sheltered);
        const day = { main: null, mobility: null };
        if (d.makesUpFor)
            day.makesUpFor = d.makesUpFor;
        if (d.madeUpOn)
            day.madeUpOn = d.madeUpOn;
        state.days[k] = day;
        // Main session
        if (d.wantsMain || d.mains) {
            if (d.mains && (d.wantsMain || (!d.planned && week.free < FREE_CLIMBS))) {
                day.main = 'done';
                if (!d.planned)
                    week.free += 1;
                week.done += d.wantsMain ? 1 : 0;
                state.streak += 1;
                state.lead = Math.min(LEAD.max, state.lead + 1);
                climb(k, CLIMB.main);
                if (state.stolen.length && ++sinceTheft >= WIN_BACK) {
                    const back = state.stolen.pop();
                    state.gear.push(back);
                    sinceTheft = 0;
                    say(k, 'back', `You won back your ${back.name.toLowerCase()}.`);
                }
            }
            else if (!d.wantsMain) {
                day.main = 'extra'; // rest days are for resting: noted, never scored
            }
            else if (d.madeUpOn) {
                day.main = 'madeup';
                week.done += 1;
                climb(k, CLIMB.madeUp);
            }
            else if (d.sheltered) {
                day.main = 'sheltered';
            }
            else if (!d.judged) {
                day.main = 'pending';
            }
            else {
                day.main = 'missed';
                if (today <= next(k, MAKE_UP_DAYS))
                    day.undoBy = next(k, MAKE_UP_DAYS);
                state.streak = 0;
                sinceTheft = 0;
                climb(k, CLIMB.missedMain);
                state.lead -= 1;
                if (state.lead > 0) {
                    say(k, 'miss', `Missed session. You slid back and the Slouch gained a step.`);
                }
                else {
                    state.height = floor();
                    state.lead = LEAD.afterCatch;
                    const lost = state.gear.pop();
                    if (lost)
                        state.stolen.push(lost);
                    say(k, 'caught', lost
                        ? `The Slouch caught you and took your ${lost.name.toLowerCase()}.`
                        : 'The Slouch caught you. Your pack was empty, so it hugged you instead.');
                }
            }
        }
        // Mobility
        if (d.wantsMobility || (d.mobs && !d.planned)) {
            if (d.mobs) {
                day.mobility = 'done';
                climb(k, CLIMB.mobility);
            }
            else if (d.sheltered) {
                day.mobility = 'sheltered';
            }
            else if (!d.judged) {
                day.mobility = 'pending';
            }
            else {
                day.mobility = 'missed';
                climb(k, CLIMB.missedMobility);
            }
        }
        // Weekly rewards
        if (week.need && !week.earned && week.done >= week.need) {
            week.earned = true;
            const item = gearAt(nextGear++);
            state.gear.push(item);
            say(k, 'gear', `New gear: ${item.name.toLowerCase()}.`);
        }
        if (week.planned >= 3 && !week.perfect && week.done >= week.planned) {
            week.perfect = true;
            climb(k, CLIMB.perfectWeek);
            say(k, 'perfect', `Perfect week: ${CLIMB.perfectWeek} ft bonus.`);
        }
    }
    state.week = week;
    state.winBackLeft = state.stolen.length ? WIN_BACK - sinceTheft : 0;
    return finish(state);
}
// How many main sessions this week holds, and how many earn the gear.
function openWeek(monday, firstDay, sessionsFor, sheltered) {
    let planned = 0;
    for (let i = 0; i < 7; i++) {
        const k = next(monday, i);
        if (k < firstDay || sheltered.has(k))
            continue;
        const plan = sessionsFor(fromKey(k));
        if (plan && plan.some(isMain))
            planned += 1;
    }
    return {
        monday,
        planned,
        need: planned >= 2 ? Math.ceil(planned * GEAR_SHARE) : 0,
        done: 0,
        free: 0,
        earned: false,
        perfect: false
    };
}
function finish(state) {
    const mountain = Math.floor(state.height / PEAK);
    return {
        ...state,
        mountain,
        onMountain: state.height - mountain * PEAK,
        summits: Math.floor(state.best / PEAK),
        camp: Math.floor(state.best / CAMP_EVERY) * CAMP_EVERY
    };
}
