import React from '../react.js';
import { addDays, fromKey, toKey } from '../plan.js';
import { mountainName } from './engine.js';
import { CAMP_EVERY, CHECK_URL, CLIMB, FREE_CLIMBS, MAKE_UP_DAYS, PEAK, SETUP_URL, STALE_HOURS, WIN_BACK } from './rules.js';
import Scene from './Scene.js';
const feet = (n) => `${Math.abs(n).toLocaleString('en-US')} ft`;
const signed = (n) => `${n < 0 ? '−' : '+'}${feet(n)}`;
const weekday = (key) => fromKey(key).toLocaleDateString('en-US', { weekday: 'long' });
const shortDate = (key) => fromKey(key).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const steps = (n) => `${n} step${n === 1 ? '' : 's'}`;
// The one line that says what this day means in the game.
export function dayLine({ game, loaded, dateKey, todayKey, sessions, planned, doneHere }) {
    if (!loaded && game.status === 'unconnected')
        return null;
    if (game.status === 'unconnected')
        return { tone: 'quiet', text: 'The Slouch is asleep until Garmin is connected.' };
    if (game.status === 'before')
        return { tone: 'quiet', text: `The climb starts ${shortDate(game.firstDay)}. Nothing counts before then.` };
    if (dateKey < game.firstDay)
        return { tone: 'quiet', text: 'From before the climb. It never counts against you.' };
    const main = sessions.find((s) => s.id !== 'mobility' && s.type !== 'rest');
    if (dateKey > todayKey) {
        return main && planned
            ? { tone: 'quiet', text: `Worth ${signed(CLIMB.main)} on the day.` }
            : { tone: 'quiet', text: 'Nothing to lose on this day.' };
    }
    const day = game.days[dateKey] || {};
    if (day.makesUpFor)
        return { tone: 'good', text: `Garmin saw it. That makes up for ${weekday(day.makesUpFor)}.` };
    switch (day.main) {
        case 'done': return { tone: 'good', text: `Garmin saw it. ${signed(CLIMB.main)}` };
        case 'madeup': return { tone: 'good', text: `Made up on ${weekday(day.madeUpOn)}. ${signed(CLIMB.madeUp)}` };
        case 'missed': return {
            tone: 'bad',
            text: day.undoBy ? `Missed. Do it by ${day.undoBy === todayKey ? 'tonight' : weekday(day.undoBy)} to undo it.` : `Missed. ${signed(CLIMB.missedMain)}`
        };
        case 'sheltered': return { tone: 'quiet', text: 'In the shelter. Nothing is lost on this day.' };
        case 'extra': return { tone: 'quiet', text: 'Garmin saw it. Rest days don’t score, so rest easy.' };
        case 'pending': return doneHere
            ? { tone: 'quiet', text: 'Marked done. Waiting for Garmin to confirm it.' }
            : { tone: 'play', text: dateKey === todayKey ? `Do it: ${signed(CLIMB.main)}. Skip it: the Slouch ${game.lead > 1 ? 'gains a step' : 'catches you'}.` : 'Waiting for the next Garmin check.' };
        default: return planned
            ? { tone: 'quiet', text: 'Rest day. The Slouch rests too.' }
            : { tone: 'play', text: `No plan, nothing to lose. Any workout is ${signed(CLIMB.main)}.` };
    }
}
// The small marker at the very top: you on the way to the summit, with the
// Slouch behind. A tap goes to the full picture.
export function GameMarker({ game, onOpen }) {
    const live = game.status === 'live';
    const you = 15 + (game.onMountain / PEAK) * 81; // percent, with room behind for the Slouch
    const slouch = you - 3 - game.lead * 2.2;
    const where = live ? feet(game.onMountain) : 'Base camp';
    const label = live
        ? `You are at ${where} of ${feet(PEAK)} on ${mountainName(game.mountain)}, with the Slouch ${steps(game.lead)} behind you. See the climb.`
        : 'You are at base camp. See the climb.';
    return (React.createElement("button", { className: "workouts-widget-game-marker", onClick: onOpen, "aria-label": label },
        React.createElement("span", { className: "workouts-widget-game-marker-track" },
            React.createElement("i", { className: "path" }),
            React.createElement("i", { className: "climbed", style: { width: `${you - 15}%` } }),
            Array.from({ length: PEAK / CAMP_EVERY - 1 }, (_, i) => (React.createElement("i", { key: i, className: `camp ${game.camp - game.mountain * PEAK >= (i + 1) * CAMP_EVERY ? 'on' : ''}`, style: { left: `${15 + ((i + 1) * CAMP_EVERY * 81) / PEAK}%` } }))),
            React.createElement("svg", { className: "flag", viewBox: "0 0 12 16", "aria-hidden": "true" },
                React.createElement("path", { d: "M2 15V1l9 3.5L2 8", fill: "#ff3b4e", stroke: "#1b2354", strokeWidth: "1.6", strokeLinejoin: "round", strokeLinecap: "round" })),
            React.createElement("svg", { className: "slouch", style: { left: `${slouch}%` }, viewBox: "0 0 20 18", "aria-hidden": "true" },
                React.createElement("path", { d: "M1 17Q0 2 10 2t9 15z", fill: "#8f7bd6" }),
                live
                    ? React.createElement("g", null,
                        React.createElement("circle", { cx: "9", cy: "9", r: "2.6", fill: "#fff" }),
                        React.createElement("circle", { cx: "15", cy: "9", r: "2.4", fill: "#fff" }),
                        React.createElement("circle", { cx: "10", cy: "9.4", r: "1.2", fill: "#2b2150" }),
                        React.createElement("circle", { cx: "15.8", cy: "9.4", r: "1.2", fill: "#2b2150" }))
                    : React.createElement("path", { d: "M7 9.5q2 1.6 4 0M13 9.5q2 1.6 4 0", stroke: "#2b2150", strokeWidth: "1.3", fill: "none", strokeLinecap: "round" })),
            React.createElement("i", { className: "you", style: { left: `${you}%` } })),
        React.createElement("span", { className: "workouts-widget-game-marker-text" }, where)));
}
export function GameBar({ line, game, onOpen }) {
    if (!line)
        return null;
    return (React.createElement("button", { className: `workouts-widget-game-bar ${line.tone}`, onClick: onOpen },
        React.createElement("span", { className: "workouts-widget-game-bar-text" }, line.text),
        game.status === 'live' && (React.createElement("span", { className: "workouts-widget-game-bar-stats" },
            "\uD83D\uDC3E ",
            steps(game.lead),
            " behind you",
            game.streak > 1 ? ` · 🔥 ${game.streak} in a row` : ''))));
}
export function GameNews({ news, onClose }) {
    if (!news)
        return null;
    const caught = news.events.some((e) => e.type === 'caught');
    const list = news.events.filter((e) => e.type !== 'miss').slice(-3);
    if (!list.length && !news.feet)
        return null;
    return (React.createElement("div", { className: `workouts-widget-game-news ${caught ? 'caught' : ''}`, role: "status" },
        React.createElement("div", null,
            React.createElement("strong", null, news.feet ? `${signed(news.feet)} since last time` : 'Since last time'),
            list.map((e, i) => React.createElement("div", { key: i }, e.text))),
        React.createElement("button", { onClick: onClose, "aria-label": "Close this news" }, "\u00D7")));
}
function checkedText(checkedAt) {
    const time = checkedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const key = toKey(checkedAt);
    const now = new Date();
    if (key === toKey(now))
        return `Garmin was checked today at ${time}.`;
    if (key === toKey(addDays(now, -1)))
        return `Garmin was checked yesterday at ${time}.`;
    return `Garmin was last checked ${shortDate(key)}.`;
}
export default function GamePanel({ game, checkedAt, dateKey, todayKey, sheltered, onShelter, panelRef }) {
    const live = game.status === 'live';
    const toCamp = CAMP_EVERY - (game.height % CAMP_EVERY);
    const stale = live && checkedAt && Date.now() - checkedAt.getTime() > STALE_HOURS * 3600000;
    const { week } = game;
    const day = game.days[dateKey] || {};
    const allDone = ![day.main, day.mobility].some((s) => s && s !== 'done' && s !== 'madeup' && s !== 'extra');
    const canShelter = live && !(dateKey <= todayKey && allDone) && dateKey >= game.firstDay && dateKey >= toKey(addDays(fromKey(todayKey), -2)) &&
        dateKey <= toKey(addDays(fromKey(todayKey), 14));
    const label = live
        ? `You are at ${feet(game.onMountain)} on ${mountainName(game.mountain)}, with the Slouch ${steps(game.lead)} behind you.`
        : 'You at the foot of the mountain. The Slouch is asleep behind you.';
    return (React.createElement("section", { className: "workouts-widget-game", ref: panelRef, "aria-label": "The climb" },
        React.createElement(Scene, { game: game, asleep: !live || sheltered, label: label }),
        React.createElement("div", { className: "workouts-widget-game-body" },
            React.createElement("div", { className: "workouts-widget-game-title" },
                React.createElement("h2", null, mountainName(game.mountain)),
                game.summits > 0 && React.createElement("span", null,
                    "\uD83D\uDEA9 ",
                    game.summits,
                    " climbed")),
            live ? (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "workouts-widget-game-height" },
                    React.createElement("strong", null, feet(game.onMountain)),
                    " of ",
                    feet(PEAK)),
                React.createElement("div", { className: "workouts-widget-game-meter" },
                    React.createElement("div", { style: { width: `${(game.onMountain / PEAK) * 100}%` } })),
                React.createElement("p", { className: "workouts-widget-game-small" },
                    feet(toCamp),
                    " to the ",
                    (game.height + toCamp) % PEAK === 0 ? 'summit' : 'next camp',
                    ". You can\u2019t fall below ",
                    game.camp % PEAK ? `the camp at ${feet(game.camp % PEAK)}` : game.summits ? 'this base camp' : 'base camp',
                    "."),
                week.need > 0 && (React.createElement("div", { className: "workouts-widget-game-row" },
                    React.createElement("span", null, week.earned ? 'This week’s gear is yours' : `${week.need - week.done} more for new gear this week`),
                    React.createElement("span", { className: "workouts-widget-game-pips", "aria-hidden": "true" }, Array.from({ length: week.planned }, (_, i) => React.createElement("i", { key: i, className: i < week.done ? 'on' : i < week.need ? 'need' : '' }))))),
                React.createElement("h3", null, "Your pack"),
                game.gear.length || game.stolen.length ? (React.createElement("ul", { className: "workouts-widget-game-gear" },
                    game.gear.map((g) => React.createElement("li", { key: g.id },
                        React.createElement("span", { "aria-hidden": "true" }, g.icon),
                        g.name)),
                    game.stolen.map((g) => React.createElement("li", { key: g.id, className: "stolen" },
                        React.createElement("span", { "aria-hidden": "true" }, g.icon),
                        g.name,
                        ", stolen")))) : React.createElement("p", { className: "workouts-widget-game-small" }, "Empty for now. A good week earns the first piece of gear."),
                game.stolen.length > 0 && (React.createElement("p", { className: "workouts-widget-game-small" },
                    "Do ",
                    game.winBackLeft,
                    " session",
                    game.winBackLeft === 1 ? '' : 's',
                    " in a row to win back your ",
                    game.stolen[game.stolen.length - 1].name.toLowerCase(),
                    ".")),
                game.events.length > 0 && (React.createElement(React.Fragment, null,
                    React.createElement("h3", null, "Trail log"),
                    React.createElement("ol", { className: "workouts-widget-game-log" }, game.events.slice(-5).reverse().map((e, i) => (React.createElement("li", { key: i, className: e.type },
                        React.createElement("time", null, shortDate(e.date)),
                        e.text)))))))) : (React.createElement("p", { className: "workouts-widget-game-small" }, game.status === 'before'
                ? `The climb starts ${shortDate(game.firstDay)}.`
                : React.createElement(React.Fragment, null,
                    "The climb starts once Garmin is connected. ",
                    React.createElement("a", { href: SETUP_URL, target: "_blank", rel: "noreferrer" }, "See how")))),
            canShelter && (React.createElement("button", { className: "workouts-widget-game-shelter", "aria-pressed": sheltered, onClick: onShelter }, sheltered
                ? `⛺ Leave the shelter ${dateKey === todayKey ? 'today' : `on ${weekday(dateKey)}`}`
                : `⛺ Sick, hurt or travelling ${dateKey === todayKey ? 'today' : `on ${weekday(dateKey)}`}?`)),
            React.createElement("details", { className: "workouts-widget-game-rules" },
                React.createElement("summary", null, "How the climb works"),
                React.createElement("ul", null,
                    React.createElement("li", null,
                        React.createElement("b", null, "Do the day\u2019s session:"),
                        " ",
                        signed(CLIMB.main),
                        " and the Slouch falls back a step. Mobility is ",
                        signed(CLIMB.mobility),
                        "."),
                    React.createElement("li", null,
                        React.createElement("b", null, "Miss it:"),
                        " ",
                        signed(CLIMB.missedMain),
                        " and the Slouch gains a step. A missed mobility is ",
                        signed(CLIMB.missedMobility),
                        "."),
                    React.createElement("li", null,
                        React.createElement("b", null, "Get caught:"),
                        " you slide to your last camp and it takes your newest gear. Win it back with ",
                        WIN_BACK,
                        " sessions in a row."),
                    React.createElement("li", null,
                        React.createElement("b", null, "Undo a miss:"),
                        " do it within ",
                        MAKE_UP_DAYS,
                        " days for ",
                        signed(CLIMB.madeUp),
                        " and no penalty."),
                    React.createElement("li", null,
                        React.createElement("b", null, "Proof:"),
                        " only Garmin counts, not the Done box. Any workout of 10 minutes or more does for the day\u2019s session, and 5 minutes of yoga or stretching for mobility."),
                    React.createElement("li", null,
                        React.createElement("b", null, "Rest:"),
                        " rest days are free and extra workouts don\u2019t score. With no plan, up to ",
                        FREE_CLIMBS,
                        " workouts a week do."),
                    React.createElement("li", null,
                        React.createElement("b", null, "Shelter:"),
                        " days you were sick, hurt or travelling cost nothing. They are saved on this phone only."))),
            live && checkedAt && (React.createElement("p", { className: `workouts-widget-game-small ${stale ? 'stale' : ''}` },
                checkedText(checkedAt),
                " ",
                stale ? 'Nothing more counts as missed until it is checked again. ' : '',
                React.createElement("a", { href: CHECK_URL, target: "_blank", rel: "noreferrer" }, "Check now"))))));
}
