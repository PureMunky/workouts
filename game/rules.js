import React from '../react.js';
// Every number and name in the game lives here, so it is easy to tune.
// The game scores days from this date on. Earlier days never count.
// If Garmin is connected later than this, scoring starts that day instead.
export const GAME_START = '2026-12-28';
// Where the page reads results from. The "Check Garmin" workflow writes it.
export const RESULTS_URL = 'https://raw.githubusercontent.com/PureMunky/workouts/game-data/results.json';
export const SETUP_URL = 'https://github.com/PureMunky/workouts#connect-garmin';
export const CHECK_URL = 'https://github.com/PureMunky/workouts/actions/workflows/check-garmin.yml';
export const CLIMB = {
    main: 300, // the day's run or strength session
    madeUp: 150, // a missed main session done within MAKE_UP_DAYS
    mobility: 100,
    perfectWeek: 300,
    missedMain: -150,
    missedMobility: -50
};
export const CAMP_EVERY = 1500; // feet. You never fall below a camp you reached.
export const PEAK = 9000; // feet per mountain
export const LEAD = { max: 5, start: 4, afterCatch: 3 };
export const MAKE_UP_DAYS = 2; // days after a miss in which you can still undo it
export const GEAR_SHARE = 0.8; // share of the week's main sessions that earns gear
export const WIN_BACK = 3; // main sessions in a row that win back stolen gear
export const FREE_CLIMBS = 4; // most main sessions that score in a week with no plan
export const STALE_HOURS = 36; // with no check for this long, say so
export const GEAR = [
    { id: 'hat', icon: '🧶', name: 'Bobble hat' },
    { id: 'scarf', icon: '🧣', name: 'Red scarf' },
    { id: 'lamp', icon: '🔦', name: 'Headlamp' },
    { id: 'poles', icon: '🥢', name: 'Trail poles' },
    { id: 'goggles', icon: '🥽', name: 'Snow goggles' },
    { id: 'thermos', icon: '☕', name: 'Bottomless thermos' },
    { id: 'gloves', icon: '🧤', name: 'Lucky gloves' },
    { id: 'compass', icon: '🧭', name: 'Brass compass' },
    { id: 'rope', icon: '🪢', name: 'Very long rope' },
    { id: 'bell', icon: '🔔', name: 'Slouch alarm' },
    { id: 'map', icon: '🗺️', name: 'Map of shortcuts' },
    { id: 'boots', icon: '🥾', name: 'Golden boots' }
];
export const MOUNTAINS = [
    'Mount Snooze',
    'Cushion Ridge',
    'The Long Stair',
    'Old Grumbler',
    'Excuse Peak',
    'Mount Tomorrow'
];
