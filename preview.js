// Stands in for the calendar and for Garmin, so the real page can be played a day at a time.
const RealDate = Date;
let fakeStart = 0, realStart = RealDate.now();
const now = () => fakeStart + (RealDate.now() - realStart);
window.Date = class extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(now()); }
  static now() { return now(); }
};

const { PLANS, addDays, fromKey, sessionsFor, toKey } = await import('./plan.js');
const { GAME_START, RESULTS_URL } = await import('./game/rules.js');

// The next block isn't planned yet, so the preview borrows this one's days.
PLANS.push({
  name: 'Sample next block', start: GAME_START, end: '2027-03-21', firstMonday: GAME_START, weeks: 12,
  sessionsFor: (date) => PLANS[0].sessionsFor(date, 3)
});

let sim;
const realFetch = window.fetch.bind(window);
window.fetch = async (url, ...rest) => {
  if (!String(url).startsWith(RESULTS_URL)) return realFetch(url, ...rest);
  if (!sim.connected) return new Response('', { status: 404 });
  return new Response(JSON.stringify({ checkedAt: new RealDate(fakeStart - 60000).toISOString(), since: GAME_START, days: sim.days }));
};

const { playGame } = await import('./game/engine.js');
const { default: Widget } = await import('./Widget.js');
const e = React.createElement;
const root = ReactDOM.createRoot(document.getElementById('root'));
const $ = (id) => document.getElementById(id);
const PREFIX = 'workoutsWidget:';
const clear = () => { try { Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k)); } catch (err) { /* ignore */ } };

let run = 0;
function show() {
  const at = fromKey(sim.today);
  at.setHours(13, 20, 0, 0); // just after the midday check, so yesterday is settled
  fakeStart = at.getTime();
  realStart = RealDate.now();
  root.render(e('main', { className: 'app', key: ++run }, e(Widget)));
  const sessions = sessionsFor(fromKey(sim.today)) || [];
  const rest = sessions.some((s) => s.type === 'rest');
  $('do').textContent = rest ? 'Rest, and stretch' : 'Do today’s workout';
  $('do').disabled = $('skip').disabled = !sim.connected;
  $('do').style.opacity = $('skip').style.opacity = sim.connected ? 1 : 0.4;
}
const wants = (key) => (sessionsFor(fromKey(key)) || []).some((s) => s.id !== 'mobility' && s.type !== 'rest');
function pass(done) {
  if (done) sim.days[sim.today] = [wants(sim.today) ? 1 : 0, 1];
  sim.today = toKey(addDays(fromKey(sim.today), 1));
}
function jump(plan) {
  clear();
  sim = { today: GAME_START, connected: true, days: {} };
  for (const c of plan) pass(c === '1');
  // Treat the days jumped over as already seen, so only your own moves are news.
  const checked = fromKey(sim.today);
  checked.setHours(13, 19, 0, 0);
  const g = playGame({ today: sim.today, start: GAME_START, results: { checkedAt: checked.toISOString(), since: GAME_START, days: sim.days } });
  try { localStorage.setItem('workoutsWidget:game:seen', JSON.stringify({ height: g.height, events: g.events.length })); } catch (err) { /* ignore */ }
}

const move = (done) => {
  pass(done);
  show();
  setTimeout(() => document.querySelector('.workouts-widget-game')?.scrollIntoView({ block: 'start' }), 250);
};
$('do').onclick = () => move(true);
$('skip').onclick = () => move(false);
$('j-start').onclick = () => { jump(''); show(); scrollTo(0, 0); };
$('j-bad').onclick = () => { jump('11111111111111' + '0000000'); show(); scrollTo(0, 0); };
$('j-top').onclick = () => { jump('1'.repeat(23)); show(); scrollTo(0, 0); };
$('j-off').onclick = () => { clear(); sim = { today: '2026-12-24', connected: false, days: {} }; show(); scrollTo(0, 0); };

function start(saved) {
  jump('1111111111'); // opens a week and a half in
  if (saved && saved.today) sim = saved;
  show();
}
window.claude?.hot?.snapshot?.(() => sim);
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
