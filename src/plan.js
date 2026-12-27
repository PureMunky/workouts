// The training plan, by date.
//
// Each day maps to a list of sessions. A session is one thing to do
// (a run, a strength circuit, a stretch routine) with clear steps.
// Dates outside every plan fall back to the randomizer.

// ---------- date helpers (local time, never UTC) ----------

export function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids DST edge cases
}

export function addDays(date, n) {
  const next = new Date(date);
  next.setDate(next.getDate() + n);
  return next;
}

function daysBetween(a, b) {
  return Math.round((fromKey(toKey(b)) - fromKey(toKey(a))) / 86400000);
}

// Monday of the week containing `date`
export function startOfWeek(date) {
  const day = (date.getDay() + 6) % 7; // Mon = 0 ... Sun = 6
  return addDays(fromKey(toKey(date)), -day);
}

// ---------- session builders ----------

const min = (n) => n * 60;

function runSession({ id, title, time, run, walk, reps, note }) {
  const segments = [{ kind: 'walk', label: 'Brisk walk', detail: 'Warm up', secs: min(5) }];
  for (let i = 1; i <= reps; i++) {
    segments.push({ kind: 'run', label: 'Run', detail: `Round ${i} of ${reps}`, secs: min(run) });
    segments.push({ kind: 'walk', label: 'Walk', detail: `Round ${i} of ${reps}`, secs: min(walk) });
  }
  segments.push({ kind: 'walk', label: 'Walk', detail: 'Cool down', secs: min(5) });

  const total = segments.reduce((sum, s) => sum + s.secs, 0);

  return {
    id,
    type: 'run',
    icon: '🏃',
    title,
    time,
    minutes: Math.round(total / 60),
    effort: 'Easy pace: you should be able to talk in full sentences. Walk more if anything aches.',
    note,
    steps: [
      { label: 'Warm up', text: 'Brisk walk, 5 min' },
      { label: 'Intervals', text: `Run ${run} min, walk ${walk} min. Do it ${reps} times.` },
      { label: 'Cool down', text: 'Easy walk, 5 min' }
    ],
    segments
  };
}

const STRENGTH_REPS = { squats: '10', pushups: '5 to 10', plank: '30 sec', bridges: '10' };

function strengthSession({ rounds, reps = STRENGTH_REPS, title = 'Bodyweight strength', skill = null }) {
  return {
    id: 'strength',
    type: 'circuit',
    icon: '💪',
    title,
    time: '8:00 AM',
    minutes: rounds === 3 ? 20 : 25,
    effort: skill
      ? 'Two parts. Do the skill first, while your legs and arms are fresh, then the calisthenics.'
      : 'Do every exercise once, rest 60 seconds, then go again.',
    skill,
    rounds,
    restSecs: 60,
    exercises: [
      { name: 'Squats', reps: reps.squats, tip: 'Sit back with your chest up and heels down' },
      { name: 'Push-ups', reps: reps.pushups, tip: 'Keep your body straight. Knees or hands on a sofa is fine' },
      { name: 'Reverse lunges', reps: '8 each leg', tip: 'Step back, lower gently, push up through the front heel' },
      { name: 'Plank', reps: reps.plank, tip: 'On your forearms. Drop your knees if your back sags' },
      { name: 'Glute bridges', reps: reps.bridges, tip: 'On your back, knees bent. Push through your heels and lift your hips' }
    ]
  };
}

function mobilitySession({ time = '8:30 PM' } = {}) {
  const stretches = [
    { name: 'Standing forward fold', secs: 90 },
    { name: 'Seated hamstring stretch', side: 'Left leg', secs: 60 },
    { name: 'Seated hamstring stretch', side: 'Right leg', secs: 60 },
    { name: 'Low lunge (hip flexor)', side: 'Left side', secs: 60 },
    { name: 'Low lunge (hip flexor)', side: 'Right side', secs: 60 },
    { name: 'Figure-four or pigeon', side: 'Left side', secs: 60 },
    { name: 'Figure-four or pigeon', side: 'Right side', secs: 60 },
    { name: 'Cat-cow', secs: 60 },
    { name: "Child's pose", secs: 60 }
  ];

  return {
    id: 'mobility',
    type: 'stretch',
    icon: '🧘',
    title: '10-min mobility',
    time,
    minutes: 10,
    effort: 'Gentle. Ease in and breathe, no bouncing.',
    steps: [
      { label: '1½ min', text: 'Standing forward fold (reach for your toes)' },
      { label: '1 min each', text: 'Seated hamstring stretch' },
      { label: '1 min each', text: 'Low lunge (hip flexor)' },
      { label: '1 min each', text: 'Figure-four or pigeon' },
      { label: '1 min each', text: "Cat-cow, then child's pose" }
    ],
    segments: stretches.map((s) => ({
      kind: 'stretch',
      label: s.name,
      detail: s.side || '',
      secs: s.secs
    }))
  };
}

function restSession() {
  return {
    id: 'rest',
    type: 'rest',
    icon: '😌',
    title: 'Rest day',
    time: '',
    minutes: 0,
    effort: 'Nothing scheduled. An easy walk is fine if you feel like moving.'
  };
}

// ---------- the comeback plan (Dec 1 to Dec 27, 2026) ----------

// Restarted twice: weeks 1-3 are all run 1 / walk 1 (Dec 15-19 is the
// restart), then run 2 / walk 1 for Dec 22-26. Run 3/1 and 5/1 move to the
// next block after Dec 27.
const COMEBACK_INTERVALS = {
  1: { run: 1, walk: 1, reps: 8 },
  2: { run: 1, walk: 1, reps: 8 },
  3: { run: 1, walk: 1, reps: 8 },
  4: { run: 2, walk: 1, reps: 7 }
};

// ---------- the winter build (Dec 28, 2026 to Jan 24, 2027) ----------

// One thing changes at a time: longer runs in week 2, a third run (Thursday) in
// week 3, longer runs and nothing else in week 4. Saturday adds one round.
const BUILD_INTERVALS = {
  1: { run: 1, walk: 1, reps: 8 },
  2: { run: 2, walk: 1, reps: 6 },
  3: { run: 2, walk: 1, reps: 6 },
  4: { run: 3, walk: 1, reps: 5 }
};
const BUILD_STRENGTH = { squats: '15', pushups: '8 to 12', plank: '40 sec', bridges: '15' }; // weeks 3 and 4
const BUILD_MOBILITY_DAYS = [0, 1, 4, 5]; // Sun, Mon, Thu, Fri
const BUILD_LATE_MOBILITY = ['2027-01-07', '2027-01-21']; // "Prepare for Cleaners" runs to 9 PM

// Skills go first in each strength session, about 6 minutes, and the session
// still takes 20. The week's first strength day is agility, Friday is
// acrobatics. They step up in weeks 2 and 4 and hold in week 3, when the
// Thursday run arrives.
// Agility follows ACE's drills (20 seconds on, 20 off, right after a warm-up).
// Acrobatics follows GMB's bear, frogger and cartwheel steps. Nothing goes
// upside down and nothing rolls over the neck in this block.
const DRILL_SECS = 20;

const AGILITY = {
  title: 'Agility',
  place: 'A dry floor that grips, about 10 feet long. Wear shoes, and put down two markers three big steps apart.',
  stop: 'Move only as fast as you can stop cleanly. Skip this part if a knee or ankle hurts or feels unsteady.',
  warmup: { name: 'March on the spot', how: 'Lift your knees and swing your arms.' },
  levels: [
    [
      { name: 'Side shuffle', sets: 3, how: 'Knees bent, step sideways from marker to marker. Never cross your feet.' },
      { name: 'Line steps', sets: 2, how: 'Step both feet over a line on the floor, then back. Small, quick steps.' },
      { name: 'Go and freeze', sets: 2, how: 'Take three quick steps, then stop still on bent knees. Turn and repeat.' }
    ],
    [
      { name: 'Shuffle and touch', sets: 3, how: 'Shuffle sideways and touch each marker with your outside hand. Bend your knees to reach.' },
      { name: 'Side line steps', sets: 2, how: 'Stand beside a line. Step both feet over it sideways, then back, quickly.' },
      { name: 'Figure 8', sets: 2, how: 'Walk fast or jog a figure 8 around the two markers.' }
    ],
    [
      { name: 'Fast shuffle and touch', sets: 3, how: 'The same shuffle, a little faster. Slow down before each marker.' },
      { name: 'Low line hops', sets: 2, how: 'Hop sideways over a line with both feet. Stay low and land softly on bent knees.' },
      { name: 'Quick figure 8', sets: 2, how: 'Jog the figure 8 with short steps. Change direction halfway.' }
    ]
  ]
};

const ACROBATICS = {
  title: 'Acrobatics',
  place: 'Carpet or a mat, about 6 by 8 feet and clear all around. Not bare wood, tile or concrete.',
  stop: 'Stop if your wrists or neck hurt, or if you feel dizzy.',
  warmup: { name: 'Wrist warm-up', how: 'On hands and knees, palms flat. Rock gently forward, back and side to side.' },
  levels: [
    [
      { name: 'Bear walk', sets: 3, how: 'Hands and feet on the floor, hips high, knees a little bent. Move opposite hand and foot together.' },
      { name: 'Squat and lean', sets: 2, how: 'Squat, put your palms flat in front of you and lean your weight onto straight arms. Lean back and repeat.' },
      { name: 'Cartwheel step-over', sets: 2, how: 'Hands on a line on the floor. Step one foot, then the other, across to the far side.' }
    ],
    [
      { name: 'Bear walk', sets: 2, how: 'Hips high. Go forward, then backward.' },
      { name: 'Frogger', sets: 2, how: 'Squat, reach your hands forward, lean onto them, then hop your feet up behind your hands.' },
      { name: 'Higher step-over', sets: 3, how: 'The same step-over with your hips higher and arms locked straight. Do both directions.' }
    ],
    [
      { name: 'Bear walk', sets: 2, how: 'Hips high. Try going sideways.' },
      { name: 'Frogger', sets: 2, how: 'Reach a little farther. Pull with your arms and land quietly.' },
      { name: 'Low cartwheel hop', sets: 3, how: 'Squat, hands on the line, arms straight. Hop both feet low across to the other side.' }
    ]
  ]
};

function skillBlock(skill, week) {
  const drills = skill.levels[week === 1 ? 0 : week < 4 ? 1 : 2];
  const segments = [{ kind: 'walk', label: skill.warmup.name, detail: skill.warmup.how, secs: min(1) }];
  for (const d of drills) {
    for (let i = 1; i <= d.sets; i++) {
      segments.push({ kind: 'run', label: d.name, detail: d.how, secs: DRILL_SECS });
      segments.push({ kind: 'walk', label: 'Rest', detail: `${d.name}: ${i} of ${d.sets} done`, secs: DRILL_SECS });
    }
  }
  return {
    title: skill.title,
    minutes: Math.round(segments.reduce((sum, s) => sum + s.secs, 0) / 60),
    place: skill.place,
    stop: skill.stop,
    drills: [
      { name: skill.warmup.name, amount: '1 min', how: skill.warmup.how },
      ...drills.map((d) => ({ name: d.name, amount: `${d.sets} × ${DRILL_SECS} sec`, how: d.how }))
    ],
    segments
  };
}

function buildMain(date, week) {
  const day = date.getDay();
  const iv = BUILD_INTERVALS[week];
  // Week 1 strength is Wednesday, not Monday: Dec 28 has appointments.
  const strengthDays = week === 1 ? [3, 5] : [1, 5];

  if (strengthDays.includes(day)) {
    const skill = day === 5 ? ACROBATICS : AGILITY;
    return strengthSession({
      rounds: 3,
      reps: week >= 3 ? BUILD_STRENGTH : undefined,
      title: `Calisthenics + ${skill.title.toLowerCase()}`,
      skill: skillBlock(skill, week)
    });
  }
  if (day === 2 || (day === 4 && week >= 3)) {
    return runSession({ id: 'run', title: 'Easy run/walk', time: '8:00 AM', ...iv });
  }
  if (day === 6) {
    return runSession({ id: 'run', title: 'Longer run/walk', time: '8:00 AM', ...iv, reps: iv.reps + 1 });
  }
  return null;
}

export const PLANS = [
  {
    name: 'Comeback plan',
    start: '2026-12-01',
    end: '2026-12-27',
    firstMonday: '2026-11-30',
    weeks: 4,
    sessionsFor(date, week) {
      const day = date.getDay(); // Sun = 0 ... Sat = 6
      const iv = COMEBACK_INTERVALS[week];
      const sessions = [];

      if (day === 2 || day === 4) {
        sessions.push(runSession({ id: 'run', title: 'Easy run/walk', time: '8:00 AM', ...iv }));
      } else if (day === 6) {
        sessions.push(
          runSession({
            id: 'run',
            title: 'Longer run/walk',
            time: '8:00 AM',
            ...iv,
            reps: iv.reps + 1,
            note: 'Feeling good? Add one more round before the cool down.'
          })
        );
      } else if (day === 1 || day === 5) {
        sessions.push(strengthSession({ rounds: 3 }));
      } else {
        sessions.push(restSession());
      }

      sessions.push(mobilitySession());
      return sessions;
    }
  },
  {
    name: 'Winter build',
    start: '2026-12-28',
    end: '2027-01-24',
    firstMonday: '2026-12-28',
    weeks: 4,
    sessionsFor(date, week) {
      const sessions = [buildMain(date, week) || restSession()];
      if (BUILD_MOBILITY_DAYS.includes(date.getDay())) {
        const late = BUILD_LATE_MOBILITY.includes(toKey(date));
        sessions.push(mobilitySession({ time: late ? '9:00 PM' : '8:30 PM' }));
      }
      return sessions;
    }
  }
];

// Returns { plan, week } for a date, or null when no plan covers it.
export function planFor(date) {
  const key = toKey(date);
  for (const plan of PLANS) {
    if (key >= plan.start && key <= plan.end) {
      const week = Math.floor(daysBetween(fromKey(plan.firstMonday), date) / 7) + 1;
      return { plan, week };
    }
  }
  return null;
}

// Returns the sessions for a date, or null when no plan covers it.
export function sessionsFor(date) {
  const found = planFor(date);
  if (!found) return null;
  return found.plan.sessionsFor(date, found.week);
}
