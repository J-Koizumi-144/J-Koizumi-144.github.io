import { initialState, moveTokens, roomCounts, isGathered } from './circular-rooms-game.mjs';

const root = document.getElementById('circular-rooms');
const $ = id => root.querySelector('#rooms-' + id);
const svg = $('board');
const ns = 'http://www.w3.org/2000/svg';
const copy = {
    en: { rooms: 'Rooms', language: '言語', rotate: '↻ All one room clockwise', merge: n => `${n} → 1: move all tokens`, undo: 'Undo', reset: 'Reset', moves: 'Moves', occupied: 'Occupied rooms', ready: '', empty: n => `Room ${n} was empty. Move counted.`, gathered: (room, moves) => `All tokens in room ${room}. ${moves} ${moves === 1 ? 'move' : 'moves'}.`, board: n => `${n} rooms, numbered clockwise`, room: (room, count) => `Room ${room}: ${count} ${count === 1 ? 'token' : 'tokens'}` },
    ja: { rooms: '部屋数', language: 'Language', rotate: '↻ 全部を時計回りに1部屋', merge: n => `${n} → 1：駒をすべて移す`, undo: '1手戻す', reset: 'リセット', moves: '操作回数', occupied: '駒のある部屋', ready: '', empty: n => `部屋${n}は空でした．1回の操作に数えます．`, gathered: (room, moves) => `部屋${room}に集まりました．操作${moves}回．`, board: n => `時計回りに番号の付いた${n}部屋`, room: (room, count) => `部屋${room}：駒${count}個` }
};
let state = initialState(6), history = [], language = 'en', busy = false, emptyMove = false;
let rooms = [], tokens = [];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function node(name, attrs = {}) {
    const el = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
}
function point(room, n, radius = 205) {
    const angle = (room - 1) * Math.PI * 2 / n - Math.PI / 2;
    return { x: 300 + radius * Math.cos(angle), y: 300 + radius * Math.sin(angle), angle };
}
function offsets(s) {
    const counts = roomCounts(s), seen = Array(s.n).fill(0);
    return s.tokens.map(room => {
        const count = counts[room - 1], index = seen[room - 1]++;
        const cols = Math.min(4, count), rows = Math.ceil(count / cols);
        const row = Math.floor(index / cols), rowSize = Math.min(cols, count - row * cols);
        return { x: (index % cols - (rowSize - 1) / 2) * 15, y: (row - (rows - 1) / 2) * 15 - 7 };
    });
}
function placeTokens(s) {
    const local = offsets(s);
    s.tokens.forEach((room, i) => {
        const center = point(room, s.n);
        tokens[i].setAttribute('transform', `translate(${center.x + local[i].x} ${center.y + local[i].y})`);
    });
}
function buildBoard() {
    svg.replaceChildren(); rooms = []; tokens = [];
    svg.append(node('circle', { cx: 300, cy: 300, r: 205, class: 'room-track' }));
    for (let room = 1; room <= state.n; room++) {
        const center = point(room, state.n), outer = point(room, state.n, 261);
        const group = node('g', { role: 'img' });
        const title = node('title');
        const circle = node('circle', { cx: center.x, cy: center.y, r: 38, class: 'room-outline' });
        const label = node('text', { x: outer.x, y: outer.y, class: 'room-label', 'aria-hidden': 'true' });
        label.textContent = room;
        const count = node('text', { x: center.x, y: center.y + 27, class: 'room-count', 'aria-hidden': 'true' });
        group.append(title, circle, label, count); svg.append(group);
        rooms.push({ group, title, circle, count });
    }
    for (let i = 0; i < state.n; i++) {
        const token = node('circle', { r: 7, class: 'room-token', 'aria-hidden': 'true', 'data-token': i });
        svg.append(token); tokens.push(token);
    }
    placeTokens(state);
}
function render() {
    const t = copy[language], counts = roomCounts(state), complete = isGathered(state);
    root.lang = language;
    root.dataset.moves = state.moves;
    root.dataset.counts = counts.join(',');
    root.dataset.busy = busy;
    svg.setAttribute('aria-label', t.board(state.n));
    root.querySelectorAll('[data-copy]').forEach(el => el.textContent = t[el.dataset.copy]);
    $('merge').textContent = t.merge(state.n);
    $('moves').textContent = state.moves;
    $('occupied').textContent = counts.filter(Boolean).length;
    rooms.forEach(({ group, title, circle, count }, i) => {
        const label = t.room(i + 1, counts[i]);
        title.textContent = label; group.setAttribute('aria-label', label);
        count.textContent = '× ' + counts[i];
        circle.dataset.empty = counts[i] === 0;
        circle.dataset.gathered = complete && counts[i] > 0;
    });
    $('status').textContent = complete ? t.gathered(state.tokens[0], state.moves) : emptyMove ? t.empty(state.n) : t.ready;
    $('status').dataset.complete = complete;
    $('rotate').disabled = busy;
    $('merge').disabled = busy;
    $('undo').disabled = busy || history.length === 0;
    $('reset').disabled = busy || history.length === 0;
    $('count').disabled = busy;
}
async function animate(before, after, operation, reverse = false) {
    if (reducedMotion.matches) { placeTokens(after); return; }
    const from = offsets(before), to = offsets(after);
    const duration = 190;
    await new Promise(resolve => {
        let start;
        function frame(time) {
            start ??= time;
            const fraction = Math.min(1, (time - start) / duration);
            const eased = fraction * fraction * (3 - 2 * fraction);
            before.tokens.forEach((room, i) => {
                const moved = operation === 'rotate' || room !== after.tokens[i];
                const angle = point(room, before.n).angle + (moved ? (reverse ? -1 : 1) * 2 * Math.PI / before.n * eased : 0);
                const x = 300 + 205 * Math.cos(angle) + from[i].x * (1 - eased) + to[i].x * eased;
                const y = 300 + 205 * Math.sin(angle) + from[i].y * (1 - eased) + to[i].y * eased;
                tokens[i].setAttribute('transform', `translate(${x} ${y})`);
            });
            if (fraction < 1) requestAnimationFrame(frame); else resolve();
        }
        requestAnimationFrame(frame);
    });
    placeTokens(after);
}
async function perform(operation) {
    if (busy) return;
    const before = state, after = moveTokens(state, operation);
    const focus = document.activeElement;
    history.push({ state: before, operation, emptyMove });
    busy = true; render();
    await animate(before, after, operation);
    state = after;
    emptyMove = operation === 'merge' && !before.tokens.includes(before.n);
    busy = false; render();
    if (focus === $('rotate') || focus === $('merge')) focus.focus({ preventScroll: true });
}
$('rotate').addEventListener('click', () => perform('rotate'));
$('merge').addEventListener('click', () => perform('merge'));
$('undo').addEventListener('click', async () => {
    if (busy || !history.length) return;
    const entry = history.pop();
    busy = true; render();
    await animate(state, entry.state, entry.operation, true);
    state = entry.state; emptyMove = entry.emptyMove; busy = false; render();
    if (!$('undo').disabled) $('undo').focus({ preventScroll: true });
});
function reset(n = state.n) {
    if (busy) return;
    state = initialState(n); history = []; emptyMove = false;
    buildBoard(); render();
}
$('reset').addEventListener('click', () => reset());
$('count').addEventListener('change', () => reset(Number($('count').value)));
$('language').addEventListener('change', () => { language = $('language').value; render(); });
buildBoard(); render(); root.hidden = false;
