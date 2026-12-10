// Loaded by every exercise page. Does nothing unless the page is embedded
// inside mix.html (Mix & Match), in which case the host owns the header,
// score and Finish button, and this script reports each answer to it.
(() => {
    const params = new URLSearchParams(window.location.search);
    const embedded = params.get('mix') === '1' && window.self !== window.top;
    if (!embedded) return;

    // Flag the document before the body renders so the page's own header
    // never flashes into view.
    document.documentElement.classList.add('mix-embedded');

    const post = (msg) => {
        try { window.parent.postMessage(msg, '*'); } catch (e) {}
    };

    // The "last question" line at the top of an exercise, so the next one can show it.
    const lastLine = () => {
        const part = (id) => (document.getElementById(id) || { textContent: '' }).textContent.trim();
        if (document.getElementById('previousQuestionNum1')) {     // simple operations
            const text = part('previousQuestionNum1') + ' ' + part('previousQuestionOperator') + ' ' +
                part('previousQuestionNum2') + ' = ' + part('previousQuestionAnswer');
            return { text, html: text, cls: 'prev-area' };
        }
        const area = document.getElementById('prevArea');
        return area ? { text: area.textContent, html: area.innerHTML, cls: area.className } : null;
    };

    const showLast = (last) => {
        if (!last) return;
        const first = document.getElementById('previousQuestionNum1');
        if (first) {
            first.textContent = last.text;
            [...first.parentElement.children].forEach(n => { if (n !== first) n.style.display = 'none'; });
            return;
        }
        const area = document.getElementById('prevArea');
        if (area) { area.innerHTML = last.html; area.className = last.cls; }
    };

    // Ask the host for the next exercise. Deferred so the answer is reported first.
    const next = () => setTimeout(() => post({ type: 'mix:next', last: lastLine() }), 0);
    window.MPMix = { next };

    // Sent just before this page comes to the front.
    window.addEventListener('message', (e) => {
        if (e.source !== window.parent || !e.data || e.data.type !== 'mix:carry') return;
        showLast(e.data.last);
        const button = document.querySelector('#checkmark, #geoCheckmark, #nlCheckmark, #checkBtn');
        if (e.data.celebrate && button && typeof spawnParticles === 'function') {
            setTimeout(() => spawnParticles(button), 250);
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        // Defer one tick so the page's own init has filled in its labels.
        setTimeout(() => {
            const answeredEl = document.getElementById('questionsAnswered');
            const correctEl  = document.getElementById('questionscorrect');
            const modeEl     = document.getElementById('modeIndicator');

            // The host shows one problem per page load. Wherever this page would move on
            // to another question of its own, ask the host for the next exercise instead.
            if (typeof window.loadQuestion === 'function') window.loadQuestion = next;
            if (typeof window.transitionToNext === 'function') window.transitionToNext = next;

            post({ type: 'mix:ready', label: modeEl ? modeEl.textContent : '' });
            if (!answeredEl || !correctEl) return;

            // Every page bumps these two counters when a question is answered,
            // so watching them is a page-agnostic "answered" signal.
            let lastAnswered = parseInt(answeredEl.textContent) || 0;
            let lastCorrect  = parseInt(correctEl.textContent)  || 0;

            const observer = new MutationObserver(() => {
                const answered = parseInt(answeredEl.textContent) || 0;
                const correct  = parseInt(correctEl.textContent)  || 0;
                if (answered > lastAnswered) {
                    post({ type: 'mix:answered', correct: correct > lastCorrect });
                }
                lastAnswered = answered;
                lastCorrect  = correct;
            });
            [answeredEl, correctEl].forEach(el =>
                observer.observe(el, { childList: true, characterData: true, subtree: true })
            );
        }, 0);
    });
})();
