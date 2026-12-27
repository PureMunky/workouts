import { useCallback, useEffect, useRef, useState } from 'react';
import './Widget.css';
import { addDays, fromKey, planFor, sessionsFor, startOfWeek, toKey } from './plan';
import { generateWorkout } from './randomizer';
import { geocodeCity, getWeatherForecast, isGoodRunningWeather } from './weather';
import SegmentTimer from './SegmentTimer';
import GamePanel, { dayLine, GameBar, GameMarker, GameNews } from './game/GamePanel';
import useGame from './game/useGame';

const STORAGE = 'workoutsWidget:';

// ---------- storage (wrapped: storage can be blocked) ----------

function load(key) {
  try { return localStorage.getItem(STORAGE + key); } catch (e) { return null; }
}
function save(key, value) {
  try {
    if (value === null) localStorage.removeItem(STORAGE + key);
    else localStorage.setItem(STORAGE + key, value);
  } catch (e) { /* ignore */ }
}

function loadDay(dateKey) {
  try { return JSON.parse(load(`day:${dateKey}`)) || { done: {}, rounds: {} }; }
  catch (e) { return { done: {}, rounds: {} }; }
}

// ---------- what to do on a date ----------

function getDay(date) {
  const planned = sessionsFor(date);
  if (planned) return { sessions: planned, found: planFor(date) };

  // No plan covers this date: fall back to the original randomizer.
  const workout = generateWorkout(date, generateWorkout(addDays(date, -1)));
  return {
    found: null,
    sessions: [{
      id: 'free',
      type: 'free',
      icon: workout[0].icon,
      title: workout.map((a) => a.name).join(' + '),
      time: '',
      minutes: 0,
      effort: 'No plan covers this day, so this is a random pick. Go at whatever pace feels good.'
    }]
  };
}

const mainSession = (sessions) => sessions.find((s) => s.id !== 'mobility') || sessions[0];

// ---------- formatting ----------

const fmtLong = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const fmtDay = (d) => d.toLocaleDateString('en-US', { weekday: 'narrow' });

function sessionMeta(s) {
  const parts = [];
  if (s.time) parts.push(s.time);
  if (s.minutes) parts.push(`about ${s.minutes} min`);
  return parts.join(' · ');
}

// ---------- pieces ----------

function WeatherChip({ forecast, hasLocation, onSetup }) {
  if (!hasLocation) {
    return (
      <button className="workouts-widget-link" onClick={onSetup}>
        Add your city to check the weather for this run
      </button>
    );
  }
  const weather = isGoodRunningWeather(forecast);
  if (!weather) return null;
  return (
    <div className={`workouts-widget-weather ${weather.good ? 'good' : 'bad'}`}>
      {weather.good ? `🌤️ ${weather.reason}, fine to go outside` : `⚠️ ${weather.reason}, consider the treadmill`}
    </div>
  );
}

function Circuit({ session, roundsDone, onRoundsChange }) {
  const [restLeft, setRestLeft] = useState(null);

  useEffect(() => {
    if (restLeft === null) return undefined;
    if (restLeft <= 0) {
      try { if (navigator.vibrate) navigator.vibrate(250); } catch (e) { /* not supported */ }
      setRestLeft(null);
      return undefined;
    }
    const t = setTimeout(() => setRestLeft(restLeft - 1), 1000);
    return () => clearTimeout(t);
  }, [restLeft]);

  const allDone = roundsDone >= session.rounds;

  return (
    <div className="workouts-widget-circuit">
      <ol className="workouts-widget-exercises">
        {session.exercises.map((ex) => (
          <li key={ex.name}>
            <span className="workouts-widget-ex-name">
              {ex.name}
              {ex.tip && <span className="workouts-widget-ex-tip">{ex.tip}</span>}
            </span>
            <span className="workouts-widget-ex-reps">{ex.reps}</span>
          </li>
        ))}
      </ol>

      <div className="workouts-widget-rounds-label">
        {allDone ? 'All rounds done 🎉' : `Tap a round when you finish it (${roundsDone} of ${session.rounds})`}
      </div>
      <div className="workouts-widget-rounds">
        {Array.from({ length: session.rounds }, (_, i) => {
          const done = i < roundsDone;
          return (
            <button
              key={i}
              className={`workouts-widget-round ${done ? 'done' : ''}`}
              aria-pressed={done}
              onClick={() => {
                const next = done ? i : i + 1;
                onRoundsChange(next);
                if (!done && next < session.rounds) setRestLeft(session.restSecs);
                else setRestLeft(null);
              }}
            >
              {done ? '✓' : `Round ${i + 1}`}
            </button>
          );
        })}
      </div>

      {restLeft !== null && (
        <div className="workouts-widget-rest">
          <span>Rest <strong>{restLeft}s</strong>, then round {roundsDone + 1}</span>
          <button className="workouts-widget-link" onClick={() => setRestLeft(null)}>Skip rest</button>
        </div>
      )}
    </div>
  );
}

// The skill part of a strength session: what to do, where, and its own timer.
// Finishing it does not finish the session, because the circuit comes next.
function SkillBlock({ skill }) {
  const [timing, setTiming] = useState(false);
  return (
    <div className="workouts-widget-part">
      <h3 className="workouts-widget-part-title">Part 1: {skill.title}, {skill.minutes} min</h3>
      <p className="workouts-widget-part-text"><strong>Where:</strong> {skill.place}</p>
      {timing ? (
        <SegmentTimer
          segments={skill.segments}
          doneText="Now do the calisthenics below."
          onClose={() => setTiming(false)}
        />
      ) : (
        <>
          <ol className="workouts-widget-exercises">
            {skill.drills.map((d) => (
              <li key={d.name}>
                <span className="workouts-widget-ex-name">
                  {d.name}
                  <span className="workouts-widget-ex-tip">{d.how}</span>
                </span>
                <span className="workouts-widget-ex-reps">{d.amount}</span>
              </li>
            ))}
          </ol>
          <p className="workouts-widget-part-text">Rest 20 seconds after each go. {skill.stop}</p>
          <button className="workouts-widget-btn workouts-widget-start" onClick={() => setTiming(true)}>
            ▶ Start {skill.title.toLowerCase()} timer
          </button>
        </>
      )}
    </div>
  );
}

function SessionCard({ session, done, confirmed, roundsDone, onDone, onRoundsChange, weather, featured }) {
  const [timing, setTiming] = useState(false);
  const [open, setOpen] = useState(featured || !done);

  const finish = useCallback(() => onDone(true), [onDone]);

  return (
    <section className={`workouts-widget-card ${featured ? 'featured' : ''} ${done ? 'is-done' : ''}`}>
      <header className="workouts-widget-card-head">
        <span className="workouts-widget-card-icon" aria-hidden="true">{session.icon}</span>
        <button
          className="workouts-widget-card-title"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          <span className="workouts-widget-card-name">{session.title}</span>
          {sessionMeta(session) && <span className="workouts-widget-card-meta">{sessionMeta(session)}</span>}
        </button>
        {confirmed && (
          <span className="workouts-widget-check">
            <span className="workouts-widget-confirmed" aria-hidden="true">✓</span>
            <span>On Garmin</span>
          </span>
        )}
        {session.type !== 'rest' && !confirmed && (
          <label className="workouts-widget-check">
            <input type="checkbox" checked={done} onChange={(e) => onDone(e.target.checked)} />
            <span>{done ? 'Done' : 'Done?'}</span>
          </label>
        )}
      </header>

      {open && (
        <div className="workouts-widget-card-body">
          <p className="workouts-widget-effort">{session.effort}</p>
          {weather}

          {timing && session.segments ? (
            <SegmentTimer segments={session.segments} onComplete={finish} onClose={() => setTiming(false)} />
          ) : (
            <>
              {session.steps && (
                <ol className="workouts-widget-steps">
                  {session.steps.map((step) => (
                    <li key={step.label + step.text}>
                      <span className="workouts-widget-step-label">{step.label}</span>
                      <span className="workouts-widget-step-text">{step.text}</span>
                    </li>
                  ))}
                </ol>
              )}
              {session.skill && (
                <>
                  <SkillBlock key={session.title} skill={session.skill} />
                  <h3 className="workouts-widget-part-title">
                    Part 2: Calisthenics, {session.rounds} rounds
                  </h3>
                  <p className="workouts-widget-part-text">Do every exercise once, rest 60 seconds, then go again.</p>
                </>
              )}
              {session.type === 'circuit' && (
                <Circuit session={session} roundsDone={roundsDone} onRoundsChange={onRoundsChange} />
              )}
              {session.note && <p className="workouts-widget-note">{session.note}</p>}
              {session.segments && (
                <button className="workouts-widget-btn workouts-widget-start" onClick={() => setTiming(true)}>
                  ▶ Start guided timer
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

// ---------- the widget ----------

/**
 * Workout Widget Component
 * Exposed via Module Federation - loaded dynamically by dashboard
 */
export default function Widget() {
  const [todayKey, setTodayKey] = useState(() => toKey(new Date()));
  const [dateKey, setDateKey] = useState(todayKey);
  const [dayState, setDayState] = useState(() => loadDay(dateKey));
  const [weatherCache, setWeatherCache] = useState({});
  const [location, setLocation] = useState(() => load('weatherLocation') || '');
  const [hasCoords, setHasCoords] = useState(() => Boolean(load('weatherLat') && load('weatherLon')));
  const [showSettings, setShowSettings] = useState(false);
  const [locationInput, setLocationInput] = useState(location);
  const [settingsMsg, setSettingsMsg] = useState('');
  const { game, loaded, checkedAt, shelters, toggleShelter, news, clearNews } = useGame(todayKey);
  const gameRef = useRef(null);

  const date = fromKey(dateKey);
  const isToday = dateKey === todayKey;
  const { sessions, found } = getDay(date);

  // Roll over to the new day if the page is left open past midnight.
  useEffect(() => {
    const check = () => {
      const k = toKey(new Date());
      if (k !== todayKey) {
        if (dateKey === todayKey) setDateKey(k);
        setTodayKey(k);
      }
    };
    const t = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', check);
    };
  }, [todayKey, dateKey]);

  useEffect(() => { setDayState(loadDay(dateKey)); }, [dateKey]);

  useEffect(() => {
    const lat = load('weatherLat');
    const lon = load('weatherLon');
    if (lat && lon) {
      getWeatherForecast(lat, lon).then((f) => { if (f) setWeatherCache(f); });
    }
  }, []);

  const updateDay = (change) => {
    setDayState((prev) => {
      const next = change(prev);
      save(`day:${dateKey}`, JSON.stringify(next));
      return next;
    });
  };

  const setDone = (id, value) => updateDay((d) => ({ ...d, done: { ...d.done, [id]: value } }));
  const setRounds = (id, session, n) => updateDay((d) => ({
    ...d,
    rounds: { ...d.rounds, [id]: n },
    done: { ...d.done, [id]: n >= session.rounds }
  }));

  const handleSaveLocation = async () => {
    if (!locationInput.trim()) {
      setSettingsMsg('Type a city name first.');
      return;
    }
    setSettingsMsg('Looking it up...');
    const coords = await geocodeCity(locationInput);
    if (!coords) {
      setSettingsMsg("Couldn't find that city. Try just the city name.");
      return;
    }
    save('weatherLocation', locationInput);
    save('weatherLat', String(coords.lat));
    save('weatherLon', String(coords.lon));
    setLocation(locationInput);
    setHasCoords(true);
    setSettingsMsg(`Saved: ${coords.name}, ${coords.country}`);
    const forecast = await getWeatherForecast(coords.lat, coords.lon);
    if (forecast) setWeatherCache(forecast);
  };

  const handleClearLocation = () => {
    save('weatherLocation', null);
    save('weatherLat', null);
    save('weatherLon', null);
    setLocation('');
    setLocationInput('');
    setHasCoords(false);
    setWeatherCache({});
    setSettingsMsg('Location cleared.');
  };

  const weekStart = startOfWeek(date);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const featuredId = mainSession(sessions).id;
  const gameLine = dayLine({
    game, loaded, dateKey, todayKey, sessions, planned: Boolean(found), doneHere: Boolean(dayState.done[featuredId])
  });

  // A workout Garmin has seen ticks its own box.
  const onGarmin = (id) => {
    const day = game.days[dateKey] || {};
    return (id === 'mobility' ? day.mobility : day.main) === 'done';
  };

  // The week strip shows what Garmin confirmed once the game is running, and
  // the Done box until then.
  const dayMark = (key, doneHere) => {
    const main = (game.days[key] || {}).main;
    if (main === 'done' || main === 'madeup') return 'on';
    if (main === 'missed' || main === 'sheltered') return main;
    if (main === 'pending') return doneHere ? 'waiting' : '';
    return doneHere ? 'on' : '';
  };

  let kicker = 'Today';
  if (dateKey < todayKey) kicker = 'Earlier';
  else if (dateKey > todayKey) kicker = 'Coming up';

  const openGame = () => { if (gameRef.current) gameRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  return (
    <div className="workouts-widget">
      <GameMarker game={game} onOpen={openGame} />
      <div className="workouts-widget-top">
        <button className="workouts-widget-nav" onClick={() => setDateKey(toKey(addDays(date, -1)))} aria-label="Previous day">‹</button>
        <div className="workouts-widget-heading">
          <div className="workouts-widget-kicker">{kicker}</div>
          <h1 className="workouts-widget-date">{fmtLong(date)}</h1>
          <div className="workouts-widget-plan">
            {found ? `${found.plan.name} · week ${found.week} of ${found.plan.weeks}` : 'No plan for this day'}
          </div>
        </div>
        <button className="workouts-widget-nav" onClick={() => setDateKey(toKey(addDays(date, 1)))} aria-label="Next day">›</button>
      </div>

      {!isToday && (
        <button className="workouts-widget-link workouts-widget-back" onClick={() => setDateKey(todayKey)}>
          ← Back to today
        </button>
      )}

      <GameNews news={news} onClose={clearNews} />
      <GameBar
        line={gameLine}
        game={game}
        onOpen={openGame}
      />

      <div className="workouts-widget-sessions">
        {sessions.map((s) => (
          <SessionCard
            key={`${dateKey}-${s.id}`}
            session={s}
            featured={s.id === featuredId}
            done={Boolean(dayState.done[s.id]) || onGarmin(s.id)}
            confirmed={onGarmin(s.id)}
            roundsDone={dayState.rounds[s.id] || 0}
            onDone={(v) => setDone(s.id, v)}
            onRoundsChange={(n) => setRounds(s.id, s, n)}
            weather={s.type === 'run' ? (
              <WeatherChip
                forecast={weatherCache[dateKey]}
                hasLocation={hasCoords}
                onSetup={() => setShowSettings(true)}
              />
            ) : null}
          />
        ))}
      </div>

      <nav className="workouts-widget-week" aria-label="This week">
        {week.map((d) => {
          const k = toKey(d);
          const main = mainSession(getDay(d).sessions);
          const saved = k === dateKey ? dayState : loadDay(k);
          const didMain = Boolean(saved.done[main.id]);
          return (
            <button
              key={k}
              className={`workouts-widget-day ${k === dateKey ? 'selected' : ''} ${k === todayKey ? 'today' : ''}`}
              onClick={() => setDateKey(k)}
              title={`${fmtLong(d)}: ${main.title}`}
            >
              <span className="workouts-widget-day-letter">{fmtDay(d)}</span>
              <span className="workouts-widget-day-icon" aria-hidden="true">{main.icon}</span>
              <span className="workouts-widget-day-num">{d.getDate()}</span>
              <span className={`workouts-widget-day-dot ${dayMark(k, didMain)}`} />
            </button>
          );
        })}
      </nav>

      {(loaded || game.status !== 'unconnected') && (
        <GamePanel
          game={game}
          checkedAt={checkedAt}
          dateKey={dateKey}
          todayKey={todayKey}
          sheltered={shelters.includes(dateKey)}
          onShelter={() => toggleShelter(dateKey)}
          panelRef={gameRef}
        />
      )}

      <div className="workouts-widget-footer">
        <button className="workouts-widget-link" onClick={() => setShowSettings(!showSettings)}>
          {showSettings ? 'Hide settings' : `⚙️ Weather location${location ? `: ${location}` : ''}`}
        </button>
      </div>

      {showSettings && (
        <div className="workouts-widget-settings">
          <label htmlFor="workouts-widget-city">Your city (for run-day weather)</label>
          <input
            id="workouts-widget-city"
            type="text"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSaveLocation(); }}
            placeholder="e.g. Chicago"
          />
          <div className="workouts-widget-settings-row">
            <button className="workouts-widget-btn" onClick={handleSaveLocation}>Save</button>
            {location && (
              <button className="workouts-widget-btn workouts-widget-btn-quiet" onClick={handleClearLocation}>Clear</button>
            )}
          </div>
          {settingsMsg && <div className="workouts-widget-settings-msg">{settingsMsg}</div>}
        </div>
      )}
    </div>
  );
}
