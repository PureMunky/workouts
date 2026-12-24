import React from '../react.js';
import { CAMP_EVERY, PEAK } from './rules.js';
// The picture: a mountain with the trail and your marker behind, and you with
// the Slouch on your heels in front. Everything is drawn from the game state.
const TRAIL = [
    [70, 172], [190, 158], [120, 134], [255, 118], [165, 92], [268, 76], [205, 54], [238, 30]
];
const LEGS = TRAIL.slice(1).map((p, i) => Math.hypot(p[0] - TRAIL[i][0], p[1] - TRAIL[i][1]));
const LENGTH = LEGS.reduce((a, b) => a + b, 0);
export function pointOnTrail(share) {
    let left = Math.min(1, Math.max(0, share)) * LENGTH;
    for (let i = 0; i < LEGS.length; i++) {
        if (left <= LEGS[i]) {
            const t = left / LEGS[i];
            const [a, b] = [TRAIL[i], TRAIL[i + 1]];
            return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        }
        left -= LEGS[i];
    }
    return TRAIL[TRAIL.length - 1];
}
const STARS = [[24, 22], [58, 48], [92, 18], [128, 40], [20, 82], [60, 100], [300, 20], [336, 44], [318, 74], [170, 16]];
const FLAKES = [[30, 9], [88, 13], [140, 11], [196, 15], [246, 10], [300, 14], [342, 12]];
function Climber({ has }) {
    return (React.createElement("g", null,
        React.createElement("ellipse", { cx: "0", cy: "1", rx: "19", ry: "4", fill: "#0d1438", opacity: "0.35" }),
        has('lamp') && React.createElement("path", { d: "M8 -52 L64 -70 L64 -34 Z", fill: "#ffe9a8", opacity: "0.35" }),
        has('poles') && (React.createElement("g", { stroke: "#d9dff5", strokeWidth: "2", strokeLinecap: "round" },
            React.createElement("path", { d: "M14 -28 L22 1" }),
            React.createElement("path", { d: "M-10 -26 L-18 1" }))),
        React.createElement("g", { className: "workouts-widget-game-climber" },
            React.createElement("path", { d: "M-5 -16 L-8 -1", stroke: "#27336b", strokeWidth: "7", strokeLinecap: "round" }),
            React.createElement("path", { d: "M5 -16 L9 -2", stroke: "#27336b", strokeWidth: "7", strokeLinecap: "round" }),
            React.createElement("path", { d: "M-12 0 h9 M5 -1 h9", stroke: has('boots') ? '#ffc93c' : '#141b45', strokeWidth: "6", strokeLinecap: "round" }),
            React.createElement("rect", { x: "-19", y: "-42", width: "13", height: "24", rx: "6", fill: "#2fb7a3" }),
            has('rope') && React.createElement("circle", { cx: "-13", cy: "-24", r: "6", fill: "none", stroke: "#f4d9a4", strokeWidth: "2.5" }),
            React.createElement("rect", { x: "-10", y: "-44", width: "21", height: "31", rx: "9", fill: "#ff7a3d" }),
            React.createElement("path", { d: "M4 -44 h-2 v31 h1 a8 8 0 0 0 8 -8 v-15 a8 8 0 0 0 -7 -8z", fill: "#e35f24" }),
            React.createElement("path", { d: "M7 -36 L15 -27", stroke: "#ff7a3d", strokeWidth: "7", strokeLinecap: "round" }),
            React.createElement("circle", { cx: "16", cy: "-26", r: "4", fill: has('gloves') ? '#ffc93c' : '#f3c7a1' }),
            React.createElement("circle", { cx: "2", cy: "-54", r: "10.5", fill: "#f3c7a1" }),
            React.createElement("circle", { cx: "7", cy: "-54", r: "1.5", fill: "#1b1f3a" }),
            React.createElement("path", { d: "M5 -49 q3 2 6 0", stroke: "#1b1f3a", strokeWidth: "1.4", fill: "none", strokeLinecap: "round" }),
            has('goggles') && React.createElement("rect", { x: "1", y: "-58.5", width: "12", height: "7", rx: "3.5", fill: "#46c6ff", stroke: "#1b1f3a", strokeWidth: "1.2" }),
            has('hat') ? (React.createElement("g", null,
                React.createElement("path", { d: "M-9 -57 a11 11 0 0 1 22 0 z", fill: "#e8346a" }),
                React.createElement("rect", { x: "-10.5", y: "-60", width: "25", height: "5", rx: "2.5", fill: "#fff" }),
                React.createElement("circle", { cx: "2", cy: "-69", r: "4", fill: "#fff" }))) : (React.createElement("path", { d: "M-8.5 -55 a10.5 10.5 0 0 1 19 -5 q-9 0 -19 5z", fill: "#5b3a29" })),
            has('lamp') && React.createElement("circle", { cx: "11", cy: "-61", r: "3", fill: "#ffe28a", stroke: "#1b1f3a" }),
            has('scarf') && (React.createElement("g", { fill: "#ff3b4e" },
                React.createElement("rect", { x: "-8", y: "-46", width: "19", height: "6", rx: "3" }),
                React.createElement("path", { className: "workouts-widget-game-scarf", d: "M-6 -44 q-14 -2 -22 6 q1 4 5 4 q8 -7 18 -5z" }))))));
}
function Slouch({ near, asleep, loot }) {
    return (React.createElement("g", null,
        React.createElement("ellipse", { cx: "0", cy: "1", rx: "33", ry: "5", fill: "#0d1438", opacity: "0.35" }),
        React.createElement("g", { className: asleep ? '' : 'workouts-widget-game-slouch' },
            React.createElement("path", { d: "M-20 -2 h13 M7 -2 h13", stroke: "#ff9ec4", strokeWidth: "8", strokeLinecap: "round" }),
            React.createElement("path", { d: "M-31 -10 q-6 -30 9 -47 q8 -10 22 -10 q15 0 23 11 q14 18 8 46 q-5 5 -8 1 q-4 6 -9 1 q-5 5 -9 0 q-5 5 -9 0 q-5 5 -9 0 q-6 5 -10 -1 q-5 4 -8 -1z", fill: "#8f7bd6" }),
            React.createElement("path", { d: "M31 -10 q6 -28 -8 -46 q-6 -8 -14 -10 q14 24 8 58 q4 4 6 -1 q4 4 8 -1z", fill: "#6f5bb8" }),
            React.createElement("path", { d: "M-14 -61 q2 -20 26 -17 q14 2 18 12 q-9 -5 -14 2 q-14 -6 -30 3z", fill: "#46c6ff" }),
            React.createElement("circle", { cx: "31", cy: "-65", r: "4.5", fill: "#fff" }),
            React.createElement("ellipse", { cx: "6", cy: "-41", rx: "8", ry: "9", fill: "#fff" }),
            React.createElement("ellipse", { cx: "22", cy: "-41", rx: "7", ry: "8.5", fill: "#fff" }),
            asleep ? (React.createElement("g", { fill: "#8f7bd6", stroke: "#2b2150", strokeWidth: "1.8", strokeLinecap: "round" },
                React.createElement("ellipse", { cx: "6", cy: "-41", rx: "8.4", ry: "9.4", stroke: "none" }),
                React.createElement("ellipse", { cx: "22", cy: "-41", rx: "7.6", ry: "9", stroke: "none" }),
                React.createElement("path", { d: "M0 -40 q6 4 12 0 M16 -40 q6 4 11 0", fill: "none" }))) : (React.createElement("g", null,
                React.createElement("circle", { cx: "9", cy: "-39", r: "3.4", fill: "#2b2150" }),
                React.createElement("circle", { cx: "24.5", cy: "-39", r: "3.2", fill: "#2b2150" }),
                !near && (React.createElement("g", { fill: "#6f5bb8" },
                    React.createElement("path", { d: "M-3 -43 a9 9.5 0 0 1 18 0z" }),
                    React.createElement("path", { d: "M14 -43 a8 9 0 0 1 16 0z" }))))),
            near && !asleep
                ? React.createElement("path", { d: "M4 -27 q11 11 23 0 q-2 11 -11 11 q-10 0 -12 -11z", fill: "#2b2150" })
                : React.createElement("path", { d: "M8 -26 q7 4 14 0", stroke: "#2b2150", strokeWidth: "2", fill: "none", strokeLinecap: "round" }),
            React.createElement("path", { d: near ? 'M28 -30 L44 -36' : 'M27 -24 L38 -18', stroke: "#8f7bd6", strokeWidth: "10", strokeLinecap: "round" }),
            loot && React.createElement("text", { x: "-34", y: "-30", fontSize: "20", textAnchor: "middle" }, loot.icon)),
        asleep && (React.createElement("g", { fill: "#cfd8ff", fontWeight: "700", fontFamily: "inherit" },
            React.createElement("text", { x: "34", y: "-66", fontSize: "12" }, "z"),
            React.createElement("text", { x: "44", y: "-76", fontSize: "15" }, "z"),
            React.createElement("text", { x: "56", y: "-89", fontSize: "19" }, "z")))));
}
export default function Scene({ game, asleep, label }) {
    const owned = new Set(game.gear.map((g) => g.id.replace(/-\d+$/, '')));
    const [mx, my] = pointOnTrail(game.onMountain / PEAK);
    const camps = PEAK / CAMP_EVERY;
    const heroX = 300;
    const slouchX = heroX - 62 - (game.lead - 1) * 47;
    const near = game.lead <= 2;
    return (React.createElement("svg", { className: "workouts-widget-game-scene", viewBox: "0 0 360 262", role: "img", "aria-label": label },
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "wwg-sky", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0", stopColor: "#141b4d" }),
                React.createElement("stop", { offset: "0.65", stopColor: "#4a3f96" }),
                React.createElement("stop", { offset: "1", stopColor: "#b86aa8" })),
            React.createElement("linearGradient", { id: "wwg-rock", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0", stopColor: "#7f8fd6" }),
                React.createElement("stop", { offset: "1", stopColor: "#3b4a94" })),
            React.createElement("linearGradient", { id: "wwg-snow", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0", stopColor: "#f3f6ff" }),
                React.createElement("stop", { offset: "1", stopColor: "#b9c6f2" }))),
        React.createElement("rect", { width: "360", height: "262", fill: "url(#wwg-sky)" }),
        STARS.map(([x, y], i) => React.createElement("circle", { key: i, cx: x, cy: y, r: i % 3 ? 1 : 1.7, fill: "#fff", opacity: "0.8" })),
        React.createElement("circle", { cx: "48", cy: "46", r: "17", fill: "#fff3cf" }),
        React.createElement("circle", { cx: "55", cy: "41", r: "15", fill: "#232a63" }),
        React.createElement("path", { d: "M0 182 L0 130 Q30 104 58 124 T120 128 L160 182z M250 182 Q300 110 330 122 T360 112 V182z", fill: "#5a4fa3" }),
        React.createElement("path", { d: "M10 190 L95 128 L120 118 L165 80 L200 48 L238 22 L262 46 L285 72 L318 110 L360 150 V190z", fill: "url(#wwg-rock)" }),
        React.createElement("path", { d: "M238 22 L262 46 L285 72 L318 110 L360 150 V190 H262 Q246 150 258 118 T236 62z", fill: "#2c3878", opacity: "0.55" }),
        React.createElement("path", { d: "M238 22 L200 48 L182 65 L197 62 L206 72 L220 58 L232 70 L244 56 L258 66 L276 61 L262 46z", fill: "#fff" }),
        React.createElement("polyline", { points: TRAIL.map((p) => p.join(',')).join(' '), fill: "none", stroke: "#fff", strokeOpacity: "0.55", strokeWidth: "2", strokeDasharray: "1 5", strokeLinecap: "round" }),
        Array.from({ length: camps - 1 }, (_, i) => {
            const [x, y] = pointOnTrail((i + 1) / camps);
            const reached = game.camp - game.mountain * PEAK >= (i + 1) * CAMP_EVERY;
            return (React.createElement("g", { key: i, transform: `translate(${x} ${y})` },
                React.createElement("path", { d: "M-7 1 L0 -10 L7 1z", fill: reached ? '#ffc93c' : '#aab4e6', opacity: reached ? 1 : 0.55 }),
                React.createElement("path", { d: "M-2 1 L0 -4 L2 1z", fill: "#1b2354" })));
        }),
        React.createElement("path", { d: "M238 28 v-16 l12 4 -12 4", fill: "#ff3b4e", stroke: "#fff", strokeWidth: "1.4", strokeLinejoin: "round" }),
        React.createElement("g", { transform: `translate(${mx} ${my})` },
            React.createElement("circle", { className: "workouts-widget-game-pulse", r: "8", fill: "#ff7a3d", opacity: "0.35" }),
            React.createElement("circle", { r: "5", fill: "#ff7a3d", stroke: "#fff", strokeWidth: "2" })),
        React.createElement("path", { d: "M0 206 Q70 186 150 196 T360 180 V262 H0z", fill: "url(#wwg-snow)" }),
        React.createElement("path", { d: "M0 246 Q120 232 230 240 T360 232 V262 H0z", fill: "#a4b3ea", opacity: "0.7" }),
        Array.from({ length: Math.max(0, game.lead - 1) }, (_, i) => (React.createElement("g", { key: i, fill: "#8493d1", transform: `translate(${heroX - 40 - i * 47} 240)` },
            React.createElement("ellipse", { rx: "5", ry: "2.4" }),
            React.createElement("ellipse", { cx: "13", cy: "-4", rx: "5", ry: "2.4" })))),
        React.createElement("g", { transform: `translate(${slouchX} 240)` },
            React.createElement(Slouch, { near: near, asleep: asleep, loot: game.stolen[game.stolen.length - 1] })),
        React.createElement("g", { transform: `translate(${heroX} 238)` },
            React.createElement(Climber, { has: (id) => owned.has(id) })),
        FLAKES.map(([x, s], i) => (React.createElement("circle", { key: i, className: "workouts-widget-game-flake", cx: x, cy: "-4", r: i % 2 ? 1.6 : 2.2, fill: "#fff", style: { animationDuration: `${s}s`, animationDelay: `-${i * 2.3}s` } })))));
}
