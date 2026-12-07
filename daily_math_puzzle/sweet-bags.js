import { createPuzzle, emptyPlacement, packingSummary, moveSweet } from './sweet-bags-game.mjs';
const root = document.querySelector('#sweet-bags');
const board = root.querySelector('#sweet-board');
const find = id => root.querySelector('#sweet-' + id);
const copy = {
    en: {
        types: 'Types', bags: 'Bags', language: '言語', undo: 'Undo', reset: 'Reset',
        newPuzzle: 'New weights', difference: 'Largest difference', moves: 'Packed',
        guide: 'Drag a sweet into a bag, or select a sweet and then a bag.',
        tray: 'Sweets to pack', returnItem: 'Return to tray', bag: 'Bag', empty: 'Empty',
        pick: 'Choose a sweet to pack.', destination: 'Choose a bag, or return it to the tray.',
        duplicate: 'That bag already has this type.', outside: 'Drop onto a bag or the tray.',
        complete: '✓ All sweets packed; the difference is within 10 g.',
        filled: 'All sweets packed. You can move them back to the tray to try again.',
        kinds: ['Cookies', 'Chocolate', 'Candies', 'Marshmallows', 'Wafers']
    },
    ja: {
        types: '種類数', bags: '袋の数', language: 'Language', undo: '1手戻す', reset: 'リセット',
        newPuzzle: '新しい重さ', difference: '最大差', moves: '袋に入れた数',
        guide: '菓子を袋へドラッグしてください．菓子と袋を順に押しても入れられます．',
        tray: '手元の菓子', returnItem: '手元に戻す', bag: '袋', empty: '空',
        pick: '袋に入れる菓子を選んでください．', destination: '袋を選ぶか，手元に戻してください．',
        duplicate: 'その袋には同じ種類の菓子が入っています．', outside: '袋か手元の欄に置いてください．',
        complete: '✓ すべて詰め終わり，袋の差が10g以内になりました．',
        filled: 'すべて詰め終わりました．手元に戻して入れ直せます．',
        kinds: ['クッキー', 'チョコレート', 'キャンディー', 'マシュマロ', 'ウエハース']
    }
};
const icons = [
    '<circle cx="24" cy="19" r="15" fill="#f3cd73" stroke="#9c681e" stroke-width="1.5"/><g fill="#ac772b"><circle cx="19" cy="12" r="1.6"/><circle cx="29" cy="14" r="1.6"/><circle cx="16" cy="22" r="1.6"/><circle cx="25" cy="23" r="1.6"/><circle cx="29" cy="29" r="1.4"/></g>',
    '<rect x="8" y="6" width="32" height="26" rx="3" fill="#986142" stroke="#63412e" stroke-width="1.5"/><path d="M24 7v24M9 19h30" fill="none" stroke="#e1b799" stroke-width="1.8"/>',
    '<path d="m12 14-9-6v22l9-6m24-10 9-6v22l-9-6" fill="#f1b6ca" stroke="#a84e73" stroke-width="1.5"/><ellipse cx="24" cy="19" rx="14" ry="12" fill="#f3c4d4" stroke="#a84e73" stroke-width="1.5"/><path d="m17 26 14-14" stroke="#d181a0" stroke-width="3"/>',
    '<path d="M10 12c0-7 28-7 28 0v15c0 7-28 7-28 0Z" fill="#f1f6fa" stroke="#668599" stroke-width="1.5"/><ellipse cx="24" cy="12" rx="14" ry="5" fill="#fff" stroke="#668599" stroke-width="1.5"/>',
    '<rect x="8" y="6" width="32" height="26" rx="2" fill="#e6c58d" stroke="#99733d" stroke-width="1.5"/><path d="m9 13 24 18M9 22l12 9M16 7l23 17M29 7l10 7M9 22 29 7M14 31 39 12M27 31l12-9" fill="none" stroke="#b28b50" stroke-width="1"/>'
];

let language = 'en', weights = createPuzzle();
let locations = emptyPlacement(weights), history = [], selected = null, message = '';
let drag = null, scrollFrame = 0, suppressClickUntil = 0;
const itemButton = id => board.querySelector('.sweet-piece[data-item="' + id + '"]');
function sweetHTML(id) {
    const n = weights[0].length, type = Math.floor(id / n), weight = weights[type][id % n];
    const where = locations[id] === -1 ? copy[language].tray : copy[language].bag + ' ' + (locations[id] + 1);
    return '<button type="button" class="sweet-piece" data-item="' + id + '" data-type="' + type +
        '" data-weight="' + weight + '" aria-pressed="' + (selected === id) + '" aria-label="' +
        copy[language].kinds[type] + ', ' + weight + ' g, ' + where +
        '"><svg viewBox="0 0 48 38" aria-hidden="true" focusable="false">' + icons[type] +
        '</svg><span>' + weight + ' <small>g</small></span></button>';
}
function render(focusItem = null) {
    const text = copy[language], summary = packingSummary(weights, locations);
    root.lang = language;
    root.dataset.complete = String(summary.complete);
    root.dataset.difference = summary.difference;
    root.querySelectorAll('[data-copy]').forEach(n => { n.textContent = text[n.dataset.copy]; });
    board.dataset.locations = JSON.stringify(locations);
    board.dataset.weights = JSON.stringify(weights);
    board.setAttribute('aria-label', text.tray + ' / ' + text.bag);
    let html = '<div class="sweet-tray" data-dest="-1"><div class="sweet-tray-header"><span>' +
        text.tray + '</span><button type="button" class="sweet-return" data-dest="-1"' +
        (selected === null || locations[selected] === -1 ? ' disabled' : '') + '>' + text.returnItem + '</button></div>';
    weights.forEach((row, type) => {
        html += '<div class="sweet-row"><div class="sweet-kind">' + text.kinds[type] +
            '<span class="sweet-range">' + Math.min(...row) + '–' + Math.max(...row) + ' g</span></div><div class="sweet-supply">';
        row.forEach((_, index) => {
            const id = type * summary.bags + index;
            html += locations[id] === -1 ? sweetHTML(id) : '<span class="sweet-placeholder" aria-hidden="true"></span>';
        });
        html += '</div></div>';
    });
    html += '</div><div class="sweet-bag-grid">';
    for (let bag = 0; bag < summary.bags; bag++) {
        html += '<div class="sweet-bag" data-dest="' + bag + '"><button type="button" class="sweet-bag-target" data-dest="' +
            bag + '" aria-label="' + text.bag + ' ' + (bag + 1) + ', ' + summary.totals[bag] + ' g"><span>' +
            text.bag + ' ' + (bag + 1) + '</span><strong class="sweet-total">' + summary.totals[bag] +
            ' g</strong><span class="sweet-bag-count">' + summary.counts[bag] + ' / ' + summary.types + '</span></button><div class="sweet-bag-contents">';
        locations.forEach((location, id) => { if (location === bag) html += sweetHTML(id); });
        if (!summary.counts[bag]) html += '<span class="sweet-empty">' + text.empty + '</span>';
        html += '</div></div>';
    }
    board.innerHTML = html + '</div>';
    find('difference').textContent = summary.difference + ' g';
    find('moves').textContent = summary.packed + ' / ' + summary.total;
    find('undo').disabled = history.length === 0;
    find('reset').disabled = history.length === 0 && selected === null;
    find('status').textContent = message ? text[message] : selected !== null ? text.destination :
        summary.complete ? text.complete : summary.packed === summary.total ? text.filled : text.pick;
    if (focusItem !== null) itemButton(focusItem)?.focus({ preventScroll: true });
}
function place(id, destination) {
    if (locations[id] === destination) { selected = null; message = ''; render(id); return; }
    let next;
    try { next = moveSweet(weights, locations, id, destination); }
    catch { message = 'duplicate'; render(id); return; }
    history.push([...locations]);
    locations = next;
    selected = null; message = '';
    render(id);
}
function dropTarget(x, y) {
    return document.elementFromPoint(x, y)?.closest('.sweet-bag, .sweet-tray');
}
function highlightDrop() {
    board.querySelectorAll('.is-drop, .is-blocked').forEach(el => el.classList.remove('is-drop', 'is-blocked'));
    if (!drag?.active) return;
    const target = dropTarget(drag.x, drag.y);
    if (!target || !board.contains(target)) return;
    let valid = true;
    try { moveSweet(weights, locations, drag.id, Number(target.dataset.dest)); } catch { valid = false; }
    target.classList.add(valid ? 'is-drop' : 'is-blocked');
}
function autoScroll() {
    if (!drag?.active) return;
    const edge = 75;
    const speed = drag.y < edge ? -(edge - drag.y) / 5 :
        drag.y > innerHeight - edge ? (drag.y - innerHeight + edge) / 5 : 0;
    if (speed) { window.scrollBy(0, speed); highlightDrop(); }
    scrollFrame = requestAnimationFrame(autoScroll);
}
function clearDrag() {
    if (!drag) return;
    cancelAnimationFrame(scrollFrame);
    drag.ghost?.remove();
    drag.source.classList.remove('is-dragging');
    if (drag.source.hasPointerCapture(drag.pointer)) drag.source.releasePointerCapture(drag.pointer);
    drag = null;
    root.classList.remove('is-dragging');
    board.querySelectorAll('.is-drop, .is-blocked').forEach(el => el.classList.remove('is-drop', 'is-blocked'));
}
board.addEventListener('pointerdown', event => {
    const button = event.target.closest('.sweet-piece');
    if (!button || event.button !== 0 || drag) return;
    drag = { id: Number(button.dataset.item), source: button, pointer: event.pointerId,
        startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, active: false };
    button.setPointerCapture(event.pointerId);
});
board.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointer) return;
    drag.x = event.clientX; drag.y = event.clientY;
    if (!drag.active && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 7) {
        drag.active = true;
        drag.ghost = drag.source.cloneNode(true);
        drag.ghost.className = 'sweet-ghost';
        drag.ghost.setAttribute('aria-hidden', 'true');
        drag.ghost.tabIndex = -1;
        root.append(drag.ghost);
        drag.source.classList.add('is-dragging');
        root.classList.add('is-dragging');
        scrollFrame = requestAnimationFrame(autoScroll);
    }
    if (drag.active) {
        event.preventDefault();
        drag.ghost.style.left = drag.x + 'px'; drag.ghost.style.top = drag.y + 'px';
        highlightDrop();
    }
});
board.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { id, active } = drag;
    const target = dropTarget(event.clientX, event.clientY);
    const destination = target && board.contains(target) ? Number(target.dataset.dest) : null;
    clearDrag();
    if (!active) return;
    suppressClickUntil = performance.now() + 300;
    if (destination !== null) place(id, destination);
    else { message = 'outside'; render(id); }
});
board.addEventListener('pointercancel', () => { clearDrag(); });
board.addEventListener('lostpointercapture', () => { if (drag) clearDrag(); });
board.addEventListener('dragstart', event => event.preventDefault());
board.addEventListener('click', event => {
    if (performance.now() < suppressClickUntil) return;
    const button = event.target.closest('.sweet-piece');
    if (button) {
        const id = Number(button.dataset.item);
        selected = selected === id ? null : id;
        message = ''; render(id);
        return;
    }
    const target = event.target.closest('[data-dest]');
    if (target && selected !== null && !target.disabled) place(selected, Number(target.dataset.dest));
});
board.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        if (drag?.active) { suppressClickUntil = performance.now() + 300; clearDrag(); }
        selected = null; message = ''; render(event.target.dataset.item === undefined ? null : Number(event.target.dataset.item));
        return;
    }
    if (!event.target.matches('.sweet-piece')) return;
    const buttons = [...board.querySelectorAll('.sweet-piece')], index = buttons.indexOf(event.target);
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % buttons.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = buttons.length - 1;
    if (next !== null) { event.preventDefault(); buttons[next].focus(); }
});
find('undo').addEventListener('click', () => {
    if (!history.length) return;
    locations = history.pop(); selected = null; message = ''; render();
    if (find('undo').disabled) itemButton(0)?.focus({ preventScroll: true });
});
find('reset').addEventListener('click', () => {
    clearDrag(); locations = emptyPlacement(weights); history = []; selected = null; message = ''; render(0);
});
function newPuzzle() {
    clearDrag();
    weights = createPuzzle(Number(find('types').value), Number(find('count').value));
    locations = emptyPlacement(weights); history = []; selected = null; message = ''; render();
}
find('types').addEventListener('change', newPuzzle);
find('count').addEventListener('change', newPuzzle);
find('new').addEventListener('click', newPuzzle);
find('language').addEventListener('change', () => {
    clearDrag(); language = find('language').value === 'ja' ? 'ja' : 'en'; render();
});
window.addEventListener('blur', () => clearDrag());
render(); root.hidden = false;
