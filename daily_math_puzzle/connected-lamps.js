import { MIN_LAMPS, MAX_LAMPS, INITIAL_LAMPS, generateGraph, createState, affectedLamps, pressLamp, undo, reset, summarize } from './connected-lamps-game.mjs';

const root = document.querySelector('#connected-lamps');
const $ = id => root.querySelector(id);
const board = $('#lamps-board'), wires = $('#lamps-wires'), buttons = $('#lamps-buttons');
const copy = {
    en: {
        count: 'Lamps', newGraph: 'New graph', language: '言語', instruction: 'Tap a lamp to toggle it and its neighbours.',
        lit: 'Lit', moves: 'Moves', last: 'Last pressed', undo: 'Undo', reset: 'Reset', on: 'on', off: 'off',
        board: 'Lamps. Use arrow keys to move; Enter or Space to press.', complete: 'All lamps are on!',
        moved: n => `${n} ${n === 1 ? 'lamp' : 'lamps'} toggled.`, undone: n => `Undid lamp ${n}.`, cleared: 'All lamps off.',
        lamp: (n, on, neighbours) => `Lamp ${n}, ${on ? 'on' : 'off'}. Toggles lamps ${neighbours}.`,
    },
    ja: {
        count: '個数', newGraph: '別のグラフ', language: 'Language', instruction: 'ランプを押すと，自分と直接つながる相手が反転します．',
        lit: '点灯', moves: '操作回数', last: '直前のランプ', undo: '1手戻す', reset: 'リセット', on: '点灯', off: '消灯',
        board: 'ランプ．矢印キーで移動し，EnterまたはSpaceで押します．', complete: 'すべて点灯しました！',
        moved: n => `${n}個のランプが反転しました．`, undone: n => `ランプ${n}の操作を戻しました．`, cleared: 'すべて消灯しました．',
        lamp: (n, on, neighbours) => `ランプ${n}，${on ? '点灯' : '消灯'}．反転するランプ：${neighbours}．`,
    },
};
let language = 'en', state = createState(generateGraph(INITIAL_LAMPS)), focusLamp = 0, notice = null;

// A curved wire avoids unrelated lamp buttons when a straight wire would pass under one.
function wirePath(a, b, excluded, clearance) {
    const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
    const nx = -dy / length, ny = dx / length;
    let best = null;
    for (const bend of [0, 30, -30, 60, -60, 100, -100, 150, -150, 210, -210]) {
        const c = { x: (a.x + b.x) / 2 + nx * bend, y: (a.y + b.y) / 2 + ny * bend };
        let cost = Math.abs(bend) * 0.04;
        for (let k = 1; k < 24; k++) {
            const t = k / 24, s = 1 - t;
            const p = { x: s * s * a.x + 2 * s * t * c.x + t * t * b.x, y: s * s * a.y + 2 * s * t * c.y + t * t * b.y };
            cost += 1000 * (Math.max(0, 8 - p.x, p.x - 352) + Math.max(0, 8 - p.y, p.y - state.graph.height + 8));
            state.graph.points.forEach((other, index) => {
                if (!excluded.includes(index)) cost += Math.max(0, clearance - Math.hypot(p.x - other.x, p.y - other.y)) ** 2;
            });
        }
        if (!best || cost < best.cost) best = { c, cost };
    }
    return `M ${a.x} ${a.y} Q ${best.c.x} ${best.c.y} ${b.x} ${b.y}`;
}

function drawWires() {
    const width = board.clientWidth;
    if (!width) return;
    const radius = (buttons.firstElementChild?.getBoundingClientRect().width ?? 44) / 2 + 5;
    wires.querySelectorAll('path').forEach(path => {
        const a = Number(path.dataset.from), b = Number(path.dataset.to);
        path.setAttribute('d', wirePath(state.graph.points[a], state.graph.points[b], [a, b], radius * 360 / width));
    });
}

function buildGraph() {
    const graph = state.graph;
    board.style.aspectRatio = `${graph.width} / ${graph.height}`;
    wires.setAttribute('viewBox', `0 0 ${graph.width} ${graph.height}`);
    wires.replaceChildren();
    for (const [a, b] of graph.edges) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.classList.add('lamp-wire');
        path.dataset.from = a; path.dataset.to = b;
        wires.append(path);
    }
    buttons.replaceChildren();
    graph.points.forEach((point, index) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'lamp-button'; button.dataset.lamp = index;
        button.style.left = `${point.x / graph.width * 100}%`;
        button.style.top = `${point.y / graph.height * 100}%`;
        const number = document.createElement('span'), status = document.createElement('span');
        number.className = 'lamp-number'; number.textContent = index + 1;
        status.className = 'lamp-state';
        number.setAttribute('aria-hidden', 'true'); status.setAttribute('aria-hidden', 'true');
        button.append(number, status); buttons.append(button);
    });
    drawWires();
}

function render() {
    const text = copy[language], summary = summarize(state);
    root.lang = language;
    root.querySelectorAll('[data-copy]').forEach(element => { element.textContent = text[element.dataset.copy]; });
    board.setAttribute('aria-label', text.board);
    board.dataset.complete = String(summary.complete);
    buttons.querySelectorAll('button').forEach(button => {
        const index = Number(button.dataset.lamp), on = state.lights[index];
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', text.lamp(index + 1, on, affectedLamps(state.graph, index).map(i => i + 1).join(', ')));
        button.querySelector('.lamp-state').textContent = on ? text.on : text.off;
        button.dataset.recent = String(index === summary.last);
        button.tabIndex = index === focusLamp ? 0 : -1;
    });
    wires.querySelectorAll('path').forEach(path => {
        path.dataset.recent = String(Number(path.dataset.from) === summary.last || Number(path.dataset.to) === summary.last);
    });
    $('#lamps-lit').textContent = `${summary.lit} / ${state.graph.count}`;
    $('#lamps-moves').textContent = summary.moves;
    $('#lamps-last').textContent = summary.last === null ? '—' : summary.last + 1;
    $('#lamps-undo').disabled = summary.moves === 0;
    $('#lamps-reset').disabled = summary.moves === 0;
    const status = $('#lamps-status');
    status.dataset.complete = String(summary.complete);
    status.textContent = summary.complete ? text.complete : notice?.kind === 'move' ? text.moved(notice.count)
        : notice?.kind === 'undo' ? text.undone(notice.lamp + 1) : notice?.kind === 'reset' ? text.cleared : '';
}

function newGraph() {
    const count = Number($('#lamps-count').value);
    if (!Number.isInteger(count) || count < MIN_LAMPS || count > MAX_LAMPS) { $('#lamps-count').value = state.graph.count; return; }
    let graph = generateGraph(count);
    // For two or more lamps, a new puzzle also changes the connections, not just the drawing.
    if (count > 1 && count === state.graph.count) {
        const old = JSON.stringify(state.graph.edges);
        for (let attempt = 0; attempt < 20 && JSON.stringify(graph.edges) === old; attempt++) graph = generateGraph(count);
        if (JSON.stringify(graph.edges) === old) {
            const a = Math.floor(Math.random() * count), b = (a + 1 + Math.floor(Math.random() * (count - 1))) % count;
            const edge = [Math.min(a, b), Math.max(a, b)], index = graph.edges.findIndex(([u, v]) => u === edge[0] && v === edge[1]);
            if (index >= 0) graph.edges.splice(index, 1); else graph.edges.push(edge);
        }
    }
    state = createState(graph); focusLamp = 0; notice = null;
    buildGraph(); render();
}

buttons.addEventListener('click', event => {
    const button = event.target.closest('[data-lamp]');
    if (!button) return;
    const lamp = Number(button.dataset.lamp);
    state = pressLamp(state, lamp); focusLamp = lamp;
    notice = { kind: 'move', count: affectedLamps(state.graph, lamp).length };
    render();
});
buttons.addEventListener('focusin', event => {
    const button = event.target.closest('[data-lamp]');
    if (!button) return;
    focusLamp = Number(button.dataset.lamp);
    buttons.querySelectorAll('button').forEach(node => { node.tabIndex = node === button ? 0 : -1; });
});
buttons.addEventListener('keydown', event => {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if ((!directions[event.key] && event.key !== 'Home' && event.key !== 'End') || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    let target = event.key === 'Home' ? 0 : event.key === 'End' ? state.graph.count - 1 : focusLamp;
    if (directions[event.key]) {
        const [vx, vy] = directions[event.key], current = state.graph.points[focusLamp];
        let best = Infinity;
        state.graph.points.forEach((point, index) => {
            const dx = point.x - current.x, dy = point.y - current.y, forward = dx * vx + dy * vy;
            const cost = Math.hypot(dx, dy) + Math.abs(dx * vy - dy * vx) * 2;
            if (forward > 1 && cost < best) { best = cost; target = index; }
        });
    }
    buttons.querySelector(`[data-lamp="${target}"]`).focus({ preventScroll: true });
});
$('#lamps-new').addEventListener('click', newGraph);
$('#lamps-count').addEventListener('change', newGraph);
$('#lamps-language').addEventListener('change', event => { language = event.target.value === 'ja' ? 'ja' : 'en'; render(); });
$('#lamps-undo').addEventListener('click', () => {
    if (!state.history.length) return;
    notice = { kind: 'undo', lamp: state.history.at(-1) };
    state = undo(state); render();
});
$('#lamps-reset').addEventListener('click', () => { state = reset(state); notice = { kind: 'reset' }; render(); });
root.hidden = false;
buildGraph(); render();
new ResizeObserver(drawWires).observe(board);
