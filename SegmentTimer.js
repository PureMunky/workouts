import React from './react.js';
import { useEffect, useRef, useState } from './react.js';
// Guided timer: walks through a list of segments ({ label, detail, secs, kind }),
// shows what to do now and what's next, and beeps/vibrates at each change.
// Uses wall-clock end times so it stays right if the phone locks briefly.
function formatClock(totalSecs) {
    const s = Math.max(0, Math.ceil(totalSecs));
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, '0')}`;
}
function cue(final = false) {
    try {
        if (navigator.vibrate)
            navigator.vibrate(final ? [300, 100, 300] : 250);
    }
    catch (e) { /* not supported */ }
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx)
            return;
        const ctx = cue.ctx || (cue.ctx = new Ctx());
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = final ? 660 : 880;
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
    }
    catch (e) { /* audio blocked */ }
}
export default function SegmentTimer({ segments, onComplete, onClose }) {
    const [index, setIndex] = useState(0);
    const [endsAt, setEndsAt] = useState(() => Date.now() + segments[0].secs * 1000);
    const [pausedLeft, setPausedLeft] = useState(null); // seconds left while paused
    const [now, setNow] = useState(Date.now());
    const [finished, setFinished] = useState(false);
    const wakeLock = useRef(null);
    const running = pausedLeft === null && !finished;
    // Keep the screen on while the timer runs (where the browser allows it).
    useEffect(() => {
        if (!running || !('wakeLock' in navigator))
            return undefined;
        let released = false;
        navigator.wakeLock.request('screen').then((lock) => {
            if (released)
                lock.release();
            else
                wakeLock.current = lock;
        }).catch(() => { });
        return () => {
            released = true;
            if (wakeLock.current)
                wakeLock.current.release().catch(() => { });
            wakeLock.current = null;
        };
    }, [running]);
    useEffect(() => {
        if (!running)
            return undefined;
        const tick = setInterval(() => setNow(Date.now()), 250);
        return () => clearInterval(tick);
    }, [running]);
    // Advance when the current segment runs out.
    useEffect(() => {
        if (!running || now < endsAt)
            return;
        if (index + 1 >= segments.length) {
            setFinished(true);
            cue(true);
            if (onComplete)
                onComplete();
            return;
        }
        const next = index + 1;
        setIndex(next);
        setEndsAt(endsAt + segments[next].secs * 1000);
        cue();
    }, [now, endsAt, running, index, segments, onComplete]);
    const seg = segments[index];
    const upNext = segments[index + 1];
    const left = pausedLeft !== null ? pausedLeft : (endsAt - now) / 1000;
    const remainingTotal = left + segments.slice(index + 1).reduce((sum, s) => sum + s.secs, 0);
    const progress = 1 - Math.max(0, left) / seg.secs;
    const togglePause = () => {
        if (pausedLeft === null) {
            setPausedLeft(Math.max(0, (endsAt - Date.now()) / 1000));
        }
        else {
            setEndsAt(Date.now() + pausedLeft * 1000);
            setNow(Date.now());
            setPausedLeft(null);
        }
    };
    const skip = () => {
        if (index + 1 >= segments.length) {
            setFinished(true);
            if (onComplete)
                onComplete();
            return;
        }
        const next = index + 1;
        setIndex(next);
        const t = Date.now();
        setNow(t);
        if (pausedLeft !== null)
            setPausedLeft(segments[next].secs);
        else
            setEndsAt(t + segments[next].secs * 1000);
    };
    if (finished) {
        return (React.createElement("div", { className: "workouts-widget-timer workouts-widget-timer-done" },
            React.createElement("div", { className: "workouts-widget-timer-now" }, "Done! \uD83C\uDF89"),
            React.createElement("div", { className: "workouts-widget-timer-detail" }, "Nice work. It's marked as done."),
            React.createElement("div", { className: "workouts-widget-timer-buttons" },
                React.createElement("button", { className: "workouts-widget-btn", onClick: onClose }, "Close"))));
    }
    return (React.createElement("div", { className: `workouts-widget-timer workouts-widget-timer-${seg.kind}` },
        React.createElement("div", { className: "workouts-widget-timer-step" },
            "Step ",
            index + 1,
            " of ",
            segments.length,
            " \u00B7 ",
            formatClock(remainingTotal),
            " left in total"),
        React.createElement("div", { className: "workouts-widget-timer-now" }, seg.label),
        seg.detail && React.createElement("div", { className: "workouts-widget-timer-detail" }, seg.detail),
        React.createElement("div", { className: "workouts-widget-timer-clock" }, formatClock(left)),
        React.createElement("div", { className: "workouts-widget-timer-bar" },
            React.createElement("div", { style: { width: `${Math.min(100, progress * 100)}%` } })),
        React.createElement("div", { className: "workouts-widget-timer-next" }, upNext ? React.createElement(React.Fragment, null,
            "Next: ",
            upNext.label,
            upNext.detail ? ` (${upNext.detail})` : '') : 'Last step'),
        React.createElement("div", { className: "workouts-widget-timer-buttons" },
            React.createElement("button", { className: "workouts-widget-btn", onClick: togglePause }, pausedLeft === null ? 'Pause' : 'Resume'),
            React.createElement("button", { className: "workouts-widget-btn workouts-widget-btn-quiet", onClick: skip }, "Skip"),
            React.createElement("button", { className: "workouts-widget-btn workouts-widget-btn-quiet", onClick: onClose }, "Stop"))));
}
