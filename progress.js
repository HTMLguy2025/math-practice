// My progress — a month calendar drawn from the daily points ledger (points.js).
(() => {
    'use strict';

    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                    'August', 'September', 'October', 'November', 'December'];
    const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const pad = (n) => String(n).padStart(2, '0');
    const keyOf = (y, m, d) => y + '-' + pad(m + 1) + '-' + pad(d);   // m is 0-based

    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    };

    const today = MPPoints.todayDate();
    const todayKey = MPPoints.dstr(today);
    let view = { y: today.getFullYear(), m: today.getMonth() };
    let selected = todayKey;

    // ---------- helpers ----------
    const statusOf = (day, date) => {
        const key = MPPoints.dstr(date);
        if (key > todayKey) return 'future';
        if (day && day.b) return 'bonus';
        if (day && day.p >= day.g && day.p > 0) return 'goal';
        if (day && day.p > 0) return 'started';
        return 'none';
    };

    const earliestMonth = (ledger) => {
        const keys = Object.keys(ledger.days).filter(k => ledger.days[k].p > 0 || ledger.days[k].a > 0).sort();
        const first = keys.length ? keys[0] : todayKey;
        return { y: +first.slice(0, 4), m: +first.slice(5, 7) - 1 };
    };

    const sameOrBefore = (a, b) => a.y < b.y || (a.y === b.y && a.m <= b.m);

    // ---------- top stats ----------
    const renderStats = (ledger) => {
        const s = MPPoints.summary();
        const box = document.getElementById('stats');
        box.innerHTML = '';
        [
            [s.streak + (s.streak === 1 ? ' day' : ' days'), 'Current streak', s.streak > 0 ? 'flame' : ''],
            [s.best + (s.best === 1 ? ' day' : ' days'), 'Best streak', ''],
            [String(s.bonuses), s.bonuses === 1 ? 'Bonus this streak' : 'Bonuses this streak', s.bonuses > 0 ? 'gold' : ''],
            [s.points + ' / ' + s.goal, "Today's points", ''],
        ].forEach(([value, label, cls]) => {
            const card = el('div', 'card stat');
            card.appendChild(el('div', 'stat-value' + (cls ? ' ' + cls : ''), value));
            card.appendChild(el('div', 'stat-label', label));
            box.appendChild(card);
        });
    };

    // ---------- calendar ----------
    const renderCalendar = (ledger) => {
        const { y, m } = view;
        document.getElementById('monthTitle').textContent = MONTHS[m] + ' ' + y;

        const first = new Date(y, m, 1);
        const daysInMonth = new Date(y, m + 1, 0).getDate();
        const lead = first.getDay();                      // Sunday-first grid

        const grid = document.getElementById('grid');
        grid.innerHTML = '';
        for (let i = 0; i < lead; i++) grid.appendChild(el('div', 'pad'));

        let pts = 0, active = 0, goals = 0, bonuses = 0;
        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(y, m, d, 12);
            const key = keyOf(y, m, d);
            const day = ledger.days[key];
            const status = statusOf(day, date);
            const weekend = date.getDay() === 0 || date.getDay() === 6;

            if (day) {
                pts += day.p;
                if (day.p > 0) active++;
                if (status === 'goal' || status === 'bonus') goals++;
                if (day.b) bonuses++;
            }

            const b = el('button', 'day');
            b.type = 'button';
            if (weekend) b.classList.add('rest');
            if (status === 'started' || status === 'goal' || status === 'bonus') b.classList.add(status);
            if (key === todayKey) b.classList.add('today');
            if (key === selected) b.classList.add('selected');
            if (status === 'future') b.disabled = true;
            b.dataset.key = key;

            b.appendChild(el('span', 'd-num', String(d)));
            if (day && day.p > 0) b.appendChild(el('span', 'd-pts', String(day.p)));
            else b.appendChild(el('span', 'd-pts', ''));
            const mark = { bonus: '★', goal: '✓', started: '•' }[status];
            if (mark) b.appendChild(el('span', 'd-mark', mark));

            const words = {
                bonus: 'bonus earned', goal: 'goal reached', started: 'started, goal not reached',
                none: weekend ? 'rest day, no practice' : 'no practice', future: 'upcoming',
            }[status];
            b.setAttribute('aria-label', MONTHS[m] + ' ' + d + ': ' + (day ? day.p + ' points, ' : '') + words);
            b.addEventListener('click', () => { selected = key; render(); });
            grid.appendChild(b);
        }

        const sum = document.getElementById('monthSum');
        sum.innerHTML = '';
        const parts = [[pts, 'points'], [active, active === 1 ? 'active day' : 'active days'],
                       [goals, goals === 1 ? 'goal day' : 'goal days'], [bonuses, bonuses === 1 ? 'bonus' : 'bonuses']];
        parts.forEach(([n, label], i) => {
            if (i) sum.appendChild(document.createTextNode('  ·  '));
            sum.appendChild(el('b', '', String(n)));
            sum.appendChild(document.createTextNode(' ' + label));
        });

        const earliest = earliestMonth(ledger);
        document.getElementById('prevBtn').disabled = sameOrBefore(view, earliest);
        document.getElementById('nextBtn').disabled = view.y === today.getFullYear() && view.m === today.getMonth();
    };

    // ---------- day details ----------
    const renderDetail = (ledger) => {
        const box = document.getElementById('detail');
        box.innerHTML = '';
        if (!selected || +selected.slice(0, 4) !== view.y || +selected.slice(5, 7) - 1 !== view.m) {
            box.appendChild(el('p', 'empty', 'Tap a day to see how it went.'));
            return;
        }
        const date = new Date(+selected.slice(0, 4), +selected.slice(5, 7) - 1, +selected.slice(8, 10), 12);
        const day = ledger.days[selected];
        const status = statusOf(day, date);
        const weekend = date.getDay() === 0 || date.getDay() === 6;

        box.appendChild(el('h3', '', WEEKDAYS[date.getDay()] + ', ' + MONTHS[date.getMonth()] + ' ' + date.getDate()));

        let text, cls = '';
        if (status === 'bonus') { text = 'Bonus earned' + (day.s ? ' · streak day' : ''); cls = 'bonus'; }
        else if (status === 'goal') { text = day.s ? 'Goal reached · streak day' : 'Goal reached'; cls = 'goal'; }
        else if (status === 'started') text = 'Started: ' + day.p + ' of ' + day.g + ' points toward the goal';
        else if (weekend) text = 'Rest day. Practice is optional on weekends.';
        else text = 'No practice this day.';
        box.appendChild(el('p', 'status ' + cls, text));

        if (!day || day.a === 0) return;

        const facts = el('div', 'facts');
        const fact = (label, value) => {
            const s = el('span');
            s.appendChild(document.createTextNode(label + ' '));
            s.appendChild(el('b', '', value));
            facts.appendChild(s);
        };
        fact('Points', day.p + ' (goal ' + day.g + ')');
        fact('Correct', day.c + ' of ' + day.a + (day.a ? ' (' + Math.round((day.c / day.a) * 100) + '%)' : ''));
        box.appendChild(facts);

        const rows = Object.keys(day.act).map(k => ({ key: k, p: day.act[k][0], a: day.act[k][1], c: day.act[k][2] }))
            .sort((x, y) => y.p - x.p || y.a - x.a).slice(0, 8);
        const max = Math.max(1, ...rows.map(r => r.p));
        rows.forEach(r => {
            const row = el('div', 'act');
            row.appendChild(el('div', 'act-name', MPActivities.labelForKey(r.key)));
            row.appendChild(el('div', 'act-pts', r.p + (r.p === 1 ? ' pt' : ' pts')));
            row.appendChild(el('div', 'act-sub', r.c + ' of ' + r.a + ' correct'));
            const bar = el('div', 'act-bar');
            const fill = document.createElement('i');
            fill.style.width = Math.round((r.p / max) * 100) + '%';
            bar.appendChild(fill);
            row.appendChild(bar);
            box.appendChild(row);
        });
        if (Object.keys(day.act).length > rows.length) {
            box.appendChild(el('p', 'empty', '+ ' + (Object.keys(day.act).length - rows.length) + ' more'));
        }
    };

    function render() {
        const ledger = MPPoints.load();
        renderStats(ledger);
        renderCalendar(ledger);
        renderDetail(ledger);
    }

    // ---------- month navigation ----------
    const shiftMonth = (delta) => {
        let m = view.m + delta, y = view.y;
        if (m < 0) { m = 11; y--; }
        if (m > 11) { m = 0; y++; }
        view = { y, m };
        // Keep a day selected: today if it is in view, otherwise none.
        selected = (y === today.getFullYear() && m === today.getMonth()) ? todayKey : null;
        render();
    };
    document.getElementById('prevBtn').addEventListener('click', () => shiftMonth(-1));
    document.getElementById('nextBtn').addEventListener('click', () => shiftMonth(1));

    // ---------- backup: save / load a copy ----------
    const msg = document.getElementById('backupMsg');
    const say = (text, kind) => { msg.textContent = text; msg.className = kind || ''; };

    const isDateKey = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);
    const num = (v) => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.floor(v) : null);

    // Accept only a well-formed ledger; rebuild it field by field so nothing odd gets in.
    const cleanLedger = (raw) => {
        if (!raw || raw.v !== 1 || typeof raw.days !== 'object' || !raw.days || typeof raw.streak !== 'object' || !raw.streak) {
            throw new Error('That file is not a Math Practice progress file.');
        }
        const keys = Object.keys(raw.days);
        if (keys.length > 5000) throw new Error('That file has too many days.');
        const out = { v: 1, days: {}, streak: { count: 0, last: null, best: 0 }, bonuses: 0 };
        keys.forEach(k => {
            const d = raw.days[k];
            if (!isDateKey(k) || !d || typeof d !== 'object') throw new Error('The file has a day that cannot be read (' + k + ').');
            const rec = { p: num(d.p), a: num(d.a), c: num(d.c), g: num(d.g) };
            if (Object.values(rec).some(v => v === null)) throw new Error('The file has a day with bad numbers (' + k + ').');
            rec.s = d.s ? 1 : 0;
            rec.b = d.b ? 1 : 0;
            rec.act = {};
            const acts = d.act && typeof d.act === 'object' ? Object.keys(d.act) : [];
            if (acts.length > 400) throw new Error('The file has a day with too many activities (' + k + ').');
            acts.forEach(a => {
                const t = d.act[a];
                if (typeof a !== 'string' || a.length > 200 || !Array.isArray(t) || t.length !== 3 || t.some(v => num(v) === null)) {
                    throw new Error('The file has an activity that cannot be read (' + k + ').');
                }
                rec.act[a] = t.map(num);
            });
            out.days[k] = rec;
        });
        const st = raw.streak;
        const count = num(st.count), best = num(st.best), bonuses = num(raw.bonuses);
        if (count === null || best === null || bonuses === null || !(st.last === null || (typeof st.last === 'string' && isDateKey(st.last)))) {
            throw new Error('The streak information in that file cannot be read.');
        }
        out.streak = { count, last: st.last, best };
        out.bonuses = bonuses;
        return out;
    };

    // ---------- the compact file format ----------
    // {"v":2,"from":"2026-12-01","names":[activity, ...],"days":[day, ...],"streak":[count,last,best,bonuses]}
    // Each day is one flat list: [days since the previous one, goal, flags, then
    // (activity number, points, answered, correct) for each activity].
    // flags: 1 streak day, 2 bonus, 4 the day's totals follow the flags because they
    // are not simply the sum of its activities (normally they are, so they are left out).
    const DAY_MS = 86400000;
    const dayNumber = (key) => Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / DAY_MS;
    const dayKey = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);

    const packLedger = (ledger) => {
        const names = [], index = new Map();
        const keys = Object.keys(ledger.days).sort();
        let previous = keys.length ? dayNumber(keys[0]) : 0;
        const days = keys.map(key => {
            const d = ledger.days[key];
            const sums = [0, 0, 0], acts = [];
            Object.keys(d.act || {}).forEach(name => {
                if (!index.has(name)) { index.set(name, names.length); names.push(name); }
                const t = d.act[name];
                t.forEach((v, i) => { sums[i] += v; });
                acts.push(index.get(name), t[0], t[1], t[2]);
            });
            const odd = sums[0] !== d.p || sums[1] !== d.a || sums[2] !== d.c;
            const n = dayNumber(key);
            const row = [n - previous, d.g, (d.s ? 1 : 0) + (d.b ? 2 : 0) + (odd ? 4 : 0)];
            previous = n;
            return odd ? row.concat([d.p, d.a, d.c], acts) : row.concat(acts);
        });
        const s = ledger.streak;
        return { v: 2, from: keys[0] || null, names, days, streak: [s.count, s.last, s.best, ledger.bonuses] };
    };

    // Turns a compact file back into the ledger layout. cleanLedger still checks every value.
    const unpackLedger = (file) => {
        const bad = () => new Error('That file is not a Math Practice progress file.');
        if (!Array.isArray(file.days) || !Array.isArray(file.names) || !Array.isArray(file.streak)) throw bad();
        if (file.days.length > 5000) throw new Error('That file has too many days.');
        if (file.days.length && !isDateKey(String(file.from))) throw bad();
        const days = {};
        let n = file.days.length ? dayNumber(file.from) : 0;
        file.days.forEach(row => {
            if (!Array.isArray(row) || row.length < 3 || row.some(v => num(v) === null)) throw bad();
            const [gap, g, flags] = row;
            n += gap;
            if (!(n >= 0 && n < 100000)) throw bad();
            const odd = flags & 4;
            const acts = row.slice(odd ? 6 : 3);
            if (acts.length % 4) throw bad();
            const act = {}, sums = [0, 0, 0];
            for (let i = 0; i < acts.length; i += 4) {
                const name = file.names[acts[i]];
                if (typeof name !== 'string' || name === '__proto__') throw bad();
                act[name] = acts.slice(i + 1, i + 4);
                act[name].forEach((v, k) => { sums[k] += v; });
            }
            const [p, a, c] = odd ? row.slice(3, 6) : sums;
            days[dayKey(n)] = { p, a, c, g, s: flags & 1 ? 1 : 0, b: flags & 2 ? 1 : 0, act };
        });
        const [count, last, best, bonuses] = file.streak;
        return { v: 1, days, streak: { count, last, best }, bonuses };
    };

    // Accepts both the compact files and the older, longer ones.
    const readFile = (text) => {
        const raw = JSON.parse(text);
        return cleanLedger(raw && raw.v === 2 ? unpackLedger(raw) : raw);
    };

    document.getElementById('exportBtn').addEventListener('click', () => {
        const ledger = MPPoints.load();
        const n = Object.keys(ledger.days).length;
        const blob = new Blob([JSON.stringify(packLedger(ledger))], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'math-practice-progress-' + todayKey + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        say('Saved ' + n + (n === 1 ? ' day' : ' days') + ' of progress.', 'ok');
    });

    const fileInput = document.getElementById('importFile');
    document.getElementById('importBtn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { say('That file is too big to be a progress file.', 'bad'); return; }
        const reader = new FileReader();
        reader.onload = () => {
            let clean;
            try { clean = readFile(String(reader.result)); }
            catch (e) { say(e instanceof SyntaxError ? 'That file is not a Math Practice progress file.' : e.message, 'bad'); return; }
            const n = Object.keys(clean.days).length;
            if (!window.confirm('Replace the progress saved in this browser with this copy (' + n + (n === 1 ? ' day' : ' days') + ')?')) {
                say('Nothing was changed.');
                return;
            }
            MPPoints.save(clean);
            selected = todayKey;
            view = { y: today.getFullYear(), m: today.getMonth() };
            render();
            say('Loaded ' + n + (n === 1 ? ' day' : ' days') + ' of progress.', 'ok');
        };
        reader.onerror = () => say('That file could not be read.', 'bad');
        reader.readAsText(file);
    });

    window.addEventListener('storage', (e) => { if (e.key === MPPoints.KEY) render(); });

    // Exposed so the import checks can be exercised without a file picker.
    window.MPProgress = { cleanLedger, packLedger, readFile, render };
    render();
})();
