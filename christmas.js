// Seasonal Christmas decorations for the home page: strings of lights beside the
// title, and a tree on the right that the player decorates.
//
// Season: SEASON_START to SEASON_END (both included), every year. Outside it this
// file does nothing.
//
// Ornament points (separate from the streak): for each day in the season, 1 point
// for reaching the daily goal and 1 more for earning the bonus. They are counted
// from the daily records in points.js, so nothing else has to award them. Each
// ornament on the tree uses one point; ornaments can be moved for free.
(() => {
    'use strict';

    const SEASON_START = { month: 11, day: 25 };
    const SEASON_END   = { month: 12, day: 26 };
    const KEY = 'mpXmasTree';      // { "2026": [ {x, y, t}, ... ] }

    const today = () => (typeof getToday === 'function' ? getToday() : new Date());
    const md = (month, day) => month * 100 + day;
    const inSeason = (d) => {
        const v = md(d.getMonth() + 1, d.getDate());
        return v >= md(SEASON_START.month, SEASON_START.day) && v <= md(SEASON_END.month, SEASON_END.day);
    };

    if (!inSeason(today())) return;

    // ---------- points and saved ornaments ----------
    const year = () => String(today().getFullYear());

    const earned = () => {
        if (!window.MPPoints) return 0;
        const days = MPPoints.load().days;
        return Object.keys(days).reduce((sum, key) => {
            const [y, m, d] = key.split('-').map(Number);
            if (String(y) !== year() || !inSeason(new Date(y, m - 1, d))) return sum;
            const day = days[key];
            return sum + (day.p >= day.g ? 1 : 0) + (day.b ? 1 : 0);
        }, 0);
    };

    const readAll = () => {
        try {
            const o = JSON.parse(localStorage.getItem(KEY));
            return o && typeof o === 'object' ? o : {};
        } catch (e) { return {}; }
    };
    const ornaments = () => (readAll()[year()] || []).filter(o => o && isFinite(o.x) && isFinite(o.y));
    const saveOrnaments = (list) => {
        const all = readAll();
        all[year()] = list;
        try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
    };
    const available = () => Math.max(0, earned() - ornaments().length);

    // ---------- drawing helpers ----------
    const NS = 'http://www.w3.org/2000/svg';
    const sv = (tag, attrs, parent) => {
        const n = document.createElementNS(NS, tag);
        for (const k in attrs) n.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(n);
        return n;
    };
    const el = (tag, cls, text, parent) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        if (parent) parent.appendChild(n);
        return n;
    };
    const BULBS = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#ea80fc'];
    const twinkle = (node, i) => {
        node.classList.add('xm-bulb');
        node.style.animationDelay = (-(i * 0.37) % 2.4).toFixed(2) + 's';
        node.style.animationDuration = (1.4 + (i * 7 % 10) / 10).toFixed(1) + 's';
    };

    // ---------- strings of lights beside the title ----------
    const drawString = (host, width) => {
        host.textContent = '';
        if (width < 30) return;
        const H = 46;
        const svg = sv('svg', { width, height: H, viewBox: '0 0 ' + width + ' ' + H, 'aria-hidden': 'true' }, host);
        const swags = Math.max(1, Math.round(width / 150)), w = width / swags;
        let n = 0;
        for (let s = 0; s < swags; s++) {
            const x0 = s * w, x1 = x0 + w, top = 6, sag = 22;
            sv('path', { d: 'M ' + x0 + ' ' + top + ' Q ' + (x0 + w / 2) + ' ' + (top + sag * 2) + ' ' + x1 + ' ' + top, class: 'xm-wire' }, svg);
            const count = Math.max(2, Math.round(w / 34));
            for (let i = 0; i < count; i++) {
                const t = (i + 0.5) / count;
                const x = x0 + w * t, y = top + 4 * sag * t * (1 - t);
                sv('rect', { x: x - 2.5, y: y - 1, width: 5, height: 5, rx: 1, class: 'xm-cap' }, svg);
                const color = BULBS[(n + s) % BULBS.length];
                const bulb = sv('ellipse', { cx: x, cy: y + 10, rx: 4.5, ry: 6.5, fill: color }, svg);
                bulb.style.color = color;
                twinkle(bulb, n++);
            }
        }
    };

    let stringL, stringR, title;
    const placeStrings = () => {
        const t = title.getBoundingClientRect();
        // measure the words themselves (the heading box spans the page)
        const range = document.createRange();
        range.selectNodeContents(title);
        const words = range.getBoundingClientRect();
        const pageW = document.documentElement.clientWidth;
        const gearSpace = 66, pad = 18;
        const leftW = words.left - pad;
        const rightX = words.right + pad;
        const rightW = pageW - rightX - gearSpace;
        const narrow = Math.min(leftW, rightW) < 60;     // phones: hang them above the title
        const y = narrow ? 0 : t.top + window.scrollY + 4;
        Object.assign(stringL.style, { left: '0px', top: y + 'px' });
        Object.assign(stringR.style, { left: (narrow ? pageW / 2 : rightX) + 'px', top: y + 'px' });
        drawString(stringL, narrow ? pageW / 2 - 4 : leftW);
        drawString(stringR, narrow ? pageW / 2 - gearSpace : rightW);
    };

    // ---------- the tree ----------
    // outline of the branches, in the drawing's own units (400 x 540)
    const OUTLINE = [[200, 52], [262, 150], [236, 146], [305, 250], [270, 244], [346, 355], [305, 346], [385, 462], [300, 448], [250, 468],
        [200, 452], [150, 468], [100, 448], [15, 462], [95, 346], [54, 355], [130, 244], [95, 250], [164, 146], [138, 150]];
    const inside = (x, y) => {
        let hit = false;
        for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
            const [xi, yi] = OUTLINE[i], [xj, yj] = OUTLINE[j];
            if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
        }
        return hit;
    };
    // keep an ornament on the branches: pull a stray point back toward the middle
    const onTree = (x, y) => {
        if (inside(x, y)) return { x, y };
        const cx = 200, cy = Math.min(430, Math.max(90, y));
        for (let t = 0.95; t > 0; t -= 0.05) {
            const px = cx + (x - cx) * t, py = cy + (y - cy) * t;
            if (inside(px, py)) return { x: px, y: py };
        }
        return { x: cx, y: cy };
    };

    const ORNAMENTS = [
        { name: 'red bauble', ball: '#e53935', band: '#ffcdd2' },
        { name: 'gold bauble', ball: '#ffb300', band: '#fff3c4' },
        { name: 'blue bauble', ball: '#1e88e5', band: '#bbdefb' },
        { name: 'star', shape: 'star' },
        { name: 'purple bauble', ball: '#8e24aa', band: '#e1bee7' },
        { name: 'candy cane', shape: 'cane' },
        { name: 'silver bauble', ball: '#b0bec5', band: '#ffffff' },
        { name: 'bell', shape: 'bell' },
    ];
    const starPoints = (r) => Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
        return (Math.cos(a) * rr).toFixed(1) + ',' + (Math.sin(a) * rr).toFixed(1);
    }).join(' ');

    const drawOrnament = (parent, type) => {
        const d = ORNAMENTS[type % ORNAMENTS.length];
        sv('circle', { cx: 0, cy: 0, r: 19, class: 'xm-hit' }, parent);          // generous grab area
        sv('path', { d: 'M 0 -21 q 5 0 3 5 l -3 3', class: 'xm-hook' }, parent);
        if (d.shape === 'star') {
            sv('polygon', { points: starPoints(15), fill: '#ffe082', stroke: '#ffa000', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, parent);
        } else if (d.shape === 'cane') {
            sv('path', { d: 'M 6 14 L 6 -5 q 0 -9 -8 -9 q -7 0 -7 8', fill: 'none', stroke: '#fafafa', 'stroke-width': 6, 'stroke-linecap': 'round' }, parent);
            sv('path', { d: 'M 6 14 L 6 -5 q 0 -9 -8 -9 q -7 0 -7 8', fill: 'none', stroke: '#e53935', 'stroke-width': 6, 'stroke-dasharray': '4 6' }, parent);
        } else if (d.shape === 'bell') {
            sv('path', { d: 'M -13 9 Q -9 5 -9 -3 Q -9 -13 0 -13 Q 9 -13 9 -3 Q 9 5 13 9 Z', fill: '#ffca28', stroke: '#ff8f00', 'stroke-width': 1.5 }, parent);
            sv('circle', { cx: 0, cy: 12, r: 3.5, fill: '#ff8f00' }, parent);
        } else {
            sv('rect', { x: -4, y: -17, width: 8, height: 5, rx: 1.5, fill: '#cfd8dc' }, parent);
            sv('circle', { cx: 0, cy: 0, r: 13.5, fill: d.ball }, parent);
            sv('path', { d: 'M -13 0 Q 0 7 13 0', fill: 'none', stroke: d.band, 'stroke-width': 3, opacity: 0.85 }, parent);
            sv('circle', { cx: -5, cy: -5, r: 3.2, fill: '#fff', opacity: 0.7 }, parent);
        }
    };

    let aside, svg, ornLayer, countEl, helpEl, calloutEl, tip, live;

    const drawTree = () => {
        // trunk and pot
        sv('rect', { x: 180, y: 450, width: 40, height: 46, fill: '#5d4037' }, svg);
        sv('path', { d: 'M 148 490 L 252 490 L 238 532 L 162 532 Z', fill: '#8d3b2b' }, svg);
        sv('rect', { x: 142, y: 482, width: 116, height: 14, rx: 4, fill: '#a84a37' }, svg);
        // branches, bottom tier first
        const tiers = [
            ['M 200 262 L 305 346 L 385 462 Q 340 446 300 448 Q 276 466 250 468 Q 224 452 200 452 Q 176 452 150 468 Q 124 466 100 448 Q 60 446 15 462 L 95 346 Z', '#1b5e20'],
            ['M 200 175 L 270 244 L 346 355 Q 300 338 262 352 Q 232 366 200 346 Q 168 366 138 352 Q 100 338 54 355 L 130 244 Z', '#23702a'],
            ['M 200 105 L 236 146 L 305 250 Q 262 236 235 252 Q 216 262 200 244 Q 184 262 165 252 Q 138 236 95 250 L 164 146 Z', '#2b8233'],
            ['M 200 50 L 262 150 Q 232 138 218 152 Q 208 160 200 146 Q 192 160 182 152 Q 168 138 138 150 Z', '#34943c'],
        ];
        tiers.forEach(([d, fill]) => sv('path', { d, fill, stroke: '#12451a', 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg));
        // twinkling lights draped across the tree
        const swags = [[168, 130, 232, 112, 12], [132, 222, 262, 186, 24], [108, 316, 304, 276, 30], [66, 424, 332, 372, 34], [150, 448, 344, 428, 16]];
        let n = 0;
        swags.forEach(([x0, y0, x1, y1, sag]) => {
            const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag * 2;
            sv('path', { d: 'M ' + x0 + ' ' + y0 + ' Q ' + mx + ' ' + my + ' ' + x1 + ' ' + y1, class: 'xm-wire xm-treewire' }, svg);
            const count = Math.round((x1 - x0) / 28);
            for (let i = 0; i <= count; i++) {
                const t = i / count, u = 1 - t;
                const color = BULBS[n % BULBS.length];
                const bulb = sv('circle', { cx: u * u * x0 + 2 * u * t * mx + t * t * x1, cy: u * u * y0 + 2 * u * t * my + t * t * y1, r: 5, fill: color }, svg);
                bulb.style.color = color;
                twinkle(bulb, n++);
            }
        });
        // star on top
        const star = sv('g', { transform: 'translate(200 44)' }, svg);
        const s = sv('polygon', { points: starPoints(28), fill: '#ffd54f', stroke: '#ffb300', 'stroke-width': 2, 'stroke-linejoin': 'round', class: 'xm-star' }, star);
        s.style.color = '#ffd54f';
        // a few presents
        [[44, 492, 62, 40, '#c62828', '#ffd54f'], [292, 500, 48, 32, '#1565c0', '#e3f2fd'], [336, 484, 40, 48, '#2e7d32', '#ffcdd2']].forEach(([x, y, w, h, box, ribbon]) => {
            sv('rect', { x, y, width: w, height: h, rx: 3, fill: box }, svg);
            sv('rect', { x: x + w / 2 - 4, y, width: 8, height: h, fill: ribbon }, svg);
            sv('path', { d: 'M ' + (x + w / 2) + ' ' + y + ' q -16 -16 -2 -14 q 4 2 2 14 q -2 -12 2 -14 q 14 -2 -2 14', fill: 'none', stroke: ribbon, 'stroke-width': 3 }, svg);
        });
        ornLayer = sv('g', {}, svg);
    };

    // ---------- pointers (hover / focus help) ----------
    const showTip = (text, x, y) => {
        tip.textContent = text;
        tip.hidden = false;
        const w = tip.offsetWidth, h = tip.offsetHeight;
        const left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2));
        const top = y - h - 18 < 8 ? y + 22 : y - h - 18;
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
    };
    const hideTip = () => { tip.hidden = true; };

    const treeTip = () => {
        if (available() > 0) return 'Tap the tree to hang an ornament';
        return ornaments().length
            ? 'Drag an ornament to move it. Reach your daily goal to earn another one.'
            : 'Reach your daily goal to earn an ornament, then tap the tree to hang it';
    };
    const ORN_TIP = 'Drag me to move me (or use the arrow keys)';
    const COUNT_TIP = 'Earn 1 ornament point each day you reach your goal, and 1 more if you earn a bonus. Each ornament uses 1 point.';

    // ---------- state -> screen ----------
    const refresh = (newIndex) => {
        const list = ornaments();
        const left = available();
        ornLayer.textContent = '';
        list.forEach((o, i) => {
            const g = sv('g', { class: 'xm-orn', transform: 'translate(' + o.x + ' ' + o.y + ')', tabindex: 0, role: 'button' }, ornLayer);
            g.setAttribute('aria-label', ORNAMENTS[o.t % ORNAMENTS.length].name + ' ornament. ' + ORN_TIP);
            g.dataset.i = i;
            const inner = sv('g', { class: i === newIndex ? 'xm-new' : 'xm-swing' }, g);
            drawOrnament(sv('g', { transform: 'scale(1.25)' }, inner), o.t);
        });
        countEl.textContent = left + (left === 1 ? ' ornament point' : ' ornament points');
        countEl.classList.toggle('ready', left > 0);
        helpEl.textContent = left > 0 ? 'Tap the tree to hang an ornament!'
            : list.length ? 'Drag ornaments to move them. Reach today’s goal for more.'
            : 'Reach your daily goal to earn your first ornament.';
        calloutEl.hidden = left === 0;
        svg.classList.toggle('can-hang', left > 0);
    };

    const toTree = (e) => {
        const p = svg.createSVGPoint();
        p.x = e.clientX; p.y = e.clientY;
        return p.matrixTransform(svg.getScreenCTM().inverse());
    };

    const hang = (x, y) => {
        if (available() <= 0) return;
        const list = ornaments();
        const spot = onTree(x, y);
        list.push({ x: Math.round(spot.x), y: Math.round(spot.y), t: list.length % ORNAMENTS.length });
        saveOrnaments(list);
        refresh(list.length - 1);
        live.textContent = 'Ornament hung. ' + countEl.textContent + ' left.';
    };

    const move = (i, x, y) => {
        const list = ornaments();
        if (!list[i]) return;
        const spot = onTree(x, y);
        list[i].x = Math.round(spot.x);
        list[i].y = Math.round(spot.y);
        saveOrnaments(list);
    };

    const wire = () => {
        let drag = null;       // { g, i, dx, dy, x, y }

        svg.addEventListener('pointerdown', (e) => {
            const g = e.target.closest('.xm-orn');
            if (!g || e.button > 0) return;
            const i = Number(g.dataset.i), o = ornaments()[i], p = toTree(e);
            drag = { g, i, dx: o.x - p.x, dy: o.y - p.y, x: o.x, y: o.y };
            g.classList.add('dragging');
            ornLayer.appendChild(g);              // lift it above the others
            try { svg.setPointerCapture(e.pointerId); } catch (err) {}
            hideTip();
            e.preventDefault();
        });
        svg.addEventListener('pointermove', (e) => {
            if (drag) {
                const p = toTree(e);
                const spot = onTree(p.x + drag.dx, p.y + drag.dy);
                drag.x = spot.x; drag.y = spot.y;
                drag.g.setAttribute('transform', 'translate(' + spot.x + ' ' + spot.y + ')');
                return;
            }
            if (e.pointerType === 'touch') return;
            showTip(e.target.closest('.xm-orn') ? ORN_TIP : treeTip(), e.clientX, e.clientY);
        });
        const drop = () => {
            if (!drag) return;
            move(drag.i, drag.x, drag.y);
            drag = null;
            refresh();
        };
        svg.addEventListener('pointerup', drop);
        svg.addEventListener('pointercancel', drop);
        svg.addEventListener('pointerleave', hideTip);
        // a finger on an ornament drags it instead of scrolling the page
        svg.addEventListener('touchstart', (e) => { if (e.target.closest('.xm-orn')) e.preventDefault(); }, { passive: false });

        let justDragged = false;
        svg.addEventListener('pointerdown', (e) => { justDragged = !!e.target.closest('.xm-orn'); });
        svg.addEventListener('click', (e) => {
            if (justDragged || e.target.closest('.xm-orn')) { justDragged = false; return; }
            const p = toTree(e);
            if (inside(p.x, p.y)) hang(p.x, p.y);
            else if (available() > 0) showTip('Tap on the branches to hang it', e.clientX, e.clientY);
        });

        svg.addEventListener('keydown', (e) => {
            const g = e.target.closest('.xm-orn');
            if (g) {
                const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
                if (!step) return;
                e.preventDefault();
                const i = Number(g.dataset.i), o = ornaments()[i];
                move(i, o.x + step[0], o.y + step[1]);
                refresh();
                const again = ornLayer.querySelector('[data-i="' + i + '"]');
                if (again) again.focus();
            } else if ((e.key === 'Enter' || e.key === ' ') && available() > 0) {
                e.preventDefault();
                // keyboard: hang in an open spot
                const n = ornaments().length;
                hang(200 + ((n * 67) % 140) - 70, 150 + ((n * 97) % 280));
            }
        });

        // keyboard focus shows the same pointers as hovering
        aside.addEventListener('focusin', (e) => {
            if (!e.target.matches(':focus-visible')) return;
            const r = e.target.getBoundingClientRect();
            const text = e.target === svg ? treeTip() : e.target === countEl ? COUNT_TIP : ORN_TIP;
            showTip(text, r.left + r.width / 2, e.target === svg ? r.top + r.height / 2 : r.top);
        });
        aside.addEventListener('focusout', hideTip);

        [[countEl, () => COUNT_TIP], [calloutEl, treeTip], [helpEl, treeTip]].forEach(([node, text]) => {
            node.addEventListener('pointerenter', (e) => showTip(text(), e.clientX, e.clientY));
            node.addEventListener('pointerleave', hideTip);
            node.addEventListener('click', (e) => showTip(text(), e.clientX, e.clientY));   // touch screens
        });
        document.addEventListener('scroll', hideTip, true);
    };

    const build = () => {
        title = document.querySelector('.title');
        if (!title) return;
        document.body.classList.add('xmas');

        stringL = el('div', 'xm-string', undefined, document.body);
        stringR = el('div', 'xm-string', undefined, document.body);

        aside = el('aside', 'xm-side', undefined, document.body);
        aside.setAttribute('aria-label', 'Christmas tree');
        calloutEl = el('div', 'xm-callout', 'Tap the tree to hang an ornament!', aside);
        svg = sv('svg', { viewBox: '0 0 400 540', preserveAspectRatio: 'xMidYMax meet', class: 'xm-tree', tabindex: 0, role: 'group',
            'aria-label': 'Your Christmas tree. Press Enter to hang an ornament when you have a point.' }, aside);
        drawTree();
        const foot = el('div', 'xm-foot', undefined, aside);
        countEl = el('button', 'xm-count', '', foot);
        countEl.type = 'button';
        helpEl = el('p', 'xm-help', '', foot);
        live = el('span', 'xm-sr', '', aside);
        live.setAttribute('aria-live', 'polite');
        tip = el('div', 'xm-tip', '', document.body);
        tip.setAttribute('role', 'tooltip');
        tip.hidden = true;

        wire();
        refresh();
        placeStrings();
        window.addEventListener('resize', placeStrings);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeStrings);
        // points earned in another tab, or coming back with the Back button
        window.addEventListener('storage', () => refresh());
        window.addEventListener('pageshow', () => refresh());
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
})();
