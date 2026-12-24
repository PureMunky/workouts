import React from '../react.js';
import { useCallback, useEffect, useMemo, useRef, useState } from '../react.js';
import { playGame } from './engine.js';
import { GAME_START, RESULTS_URL } from './rules.js';
const KEY = 'workoutsWidget:game:';
function read(name, fallback) {
    try {
        const v = JSON.parse(localStorage.getItem(KEY + name));
        return v === null ? fallback : v;
    }
    catch (e) {
        return fallback;
    }
}
function write(name, value) {
    try {
        localStorage.setItem(KEY + name, JSON.stringify(value));
    }
    catch (e) { /* ignore */ }
}
function valid(r) {
    return Boolean(r && typeof r === 'object' && !Number.isNaN(Date.parse(r.checkedAt)) &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.since) && r.days && typeof r.days === 'object');
}
// Results come from the "Check Garmin" workflow. The last good copy is kept
// so the game still shows without a connection.
function useResults() {
    const [results, setResults] = useState(() => {
        const saved = read('results', null);
        return valid(saved) ? saved : null;
    });
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        let live = true;
        const get = async () => {
            if (document.visibilityState === 'hidden')
                return;
            try {
                const res = await fetch(`${RESULTS_URL}?t=${Date.now()}`, { cache: 'no-store' });
                const data = res.ok ? await res.json() : null;
                if (live && valid(data)) {
                    setResults(data);
                    write('results', data);
                }
            }
            catch (e) { /* offline: keep the saved copy */ }
            if (live)
                setLoaded(true);
        };
        get();
        document.addEventListener('visibilitychange', get);
        return () => {
            live = false;
            document.removeEventListener('visibilitychange', get);
        };
    }, []);
    return { results, loaded };
}
export default function useGame(todayKey) {
    const { results, loaded } = useResults();
    const [shelters, setShelters] = useState(() => {
        const saved = read('shelters', []);
        return Array.isArray(saved) ? saved : [];
    });
    const [news, setNews] = useState(null);
    const toggleShelter = useCallback((key) => {
        setShelters((prev) => {
            const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key].sort();
            write('shelters', next);
            return next;
        });
    }, []);
    const game = useMemo(() => playGame({ results, today: todayKey, shelters, start: GAME_START }), [results, todayKey, shelters]);
    // What changed since the page was last open. Said once per Garmin check, so
    // moving a day in or out of the shelter does not count as news.
    const announced = useRef(null);
    useEffect(() => {
        if (!loaded || game.status !== 'live')
            return;
        const seen = read('seen', { height: 0, events: 0 });
        const fresh = game.events.slice(seen.events);
        const feet = game.height - seen.height;
        if (announced.current !== results.checkedAt && (fresh.length || feet))
            setNews({ feet, events: fresh });
        announced.current = results.checkedAt;
        write('seen', { height: game.height, events: game.events.length });
    }, [loaded, game, results]);
    return {
        game,
        loaded,
        checkedAt: results ? new Date(results.checkedAt) : null,
        shelters,
        toggleShelter,
        news,
        clearNews: () => setNews(null)
    };
}
