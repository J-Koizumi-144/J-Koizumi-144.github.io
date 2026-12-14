import { MIN_SIDES, MAX_SIDES, generatePattern, faceCenter, createState, coverage, conflicts, toggleSelection, undoSelection, resetSelection } from './polygon-selection-model.mjs';

const root = document.getElementById('polygon-selection');
const $ = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const copy = {
    en: {
        language: '言語', sides: 'Faces', random: 'New pattern', vertices: 'Select vertices', faces: 'Select faces',
        instruction: 'Tap a vertex or face to select or deselect it.', expand: 'Expand', undo: 'Undo', reset: 'Reset', close: 'Close',
        selected: 'Selected', covered: 'Faces covered', separate: 'No shared points', complete: 'All faces are covered.',
        blocked: 'These faces share an edge or a vertex.', full: 'No more faces can be selected.', vertex: 'Vertex', face: 'Face',
        unavailable: 'Touches a selected face', expandVertices: 'Expand the vertex board', expandFaces: 'Expand the face board',
    },
    ja: {
        language: 'Language', sides: '面数', random: '再生成', vertices: '頂点を選ぶ', faces: '面を選ぶ',
        instruction: '頂点・面をタップすると選択と解除が切り替わります．', expand: '拡大', undo: '1手戻す', reset: 'リセット', close: '閉じる',
        selected: '選択数', covered: '色の付いた面', separate: '共通点なし', complete: 'すべての面に色が付きました．',
        blocked: '選択済みの面と辺または頂点が共通です．', full: 'これ以上，面を選べません．', vertex: '頂点', face: '面',
        unavailable: '選択済みの面と接しています', expandVertices: '頂点を選ぶ図を拡大', expandFaces: '面を選ぶ図を拡大',
    },
};
let language = 'en';
let state = createState(generatePattern(8));
let notice = null;
let expandedMode = 'vertices';
const roving = { 'vertices-board': 0, 'faces-board': 0, 'expanded-board': 0 };

function element(tag, attributes = {}, text = '') {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    if (text) node.textContent = text;
    return node;
}

function pointsFor(mode) {
    return mode === 'vertices' ? state.pattern.vertices : state.pattern.faces.map((_, i) => faceCenter(state.pattern, i));
}

function drawBoard(board, mode) {
    const t = copy[language];
    board.dataset.mode = mode;
    const focus = document.activeElement?.closest?.('[data-item]');
    const restore = focus && board.contains(focus) ? Number(focus.dataset.item) : null;
    const covered = coverage(state);
    const children = [];
    state.pattern.faces.forEach((face, id) => {
        const selected = state.faces.includes(id), blocked = conflicts(state, id).length > 0;
        const path = 'M' + face.map(v => `${state.pattern.vertices[v].x},${state.pattern.vertices[v].y}`).join('L') + 'Z';
        const classes = ['polygon-face'];
        if (mode === 'vertices' && covered[id]) classes.push('is-covered');
        if (mode === 'faces' && selected) classes.push('is-selected');
        if (mode === 'faces' && blocked) classes.push('is-blocked');
        const attrs = { d: path, class: classes.join(' '), 'data-face': id };
        if (mode === 'faces') Object.assign(attrs, {
            role: 'button', tabindex: id === roving[board.id] ? 0 : -1, 'data-item': id,
            'aria-pressed': selected, 'aria-disabled': blocked,
            'aria-label': `${t.face} ${id + 1}${blocked ? ` · ${t.unavailable}` : ''}`,
        });
        children.push(element('path', attrs));
    });
    if (mode === 'faces') {
        state.faces.forEach(id => {
            const p = faceCenter(state.pattern, id);
            children.push(element('text', { x: p.x, y: p.y, class: 'polygon-mark', 'aria-hidden': true }, '✓'));
        });
    }
    const hitRadius = Math.max(13, 13 * 420 / (board.getBoundingClientRect().width || 300));
    state.pattern.vertices.forEach((p, id) => {
        if (mode === 'faces') {
            children.push(element('circle', { cx: p.x, cy: p.y, r: 2.2, fill: '#3d5256', 'pointer-events': 'none', 'aria-hidden': true }));
            return;
        }
        const selected = state.vertices.includes(id);
        const group = element('g', {
            class: 'polygon-vertex', role: 'button', tabindex: id === roving[board.id] ? 0 : -1,
            'data-item': id, 'aria-pressed': selected, 'aria-label': `${t.vertex} ${id + 1}`,
        });
        group.append(element('circle', { cx: p.x, cy: p.y, r: hitRadius, class: 'polygon-hit' }));
        group.append(element('circle', { cx: p.x, cy: p.y, r: selected ? 8.5 : 5.5, class: `polygon-node${selected ? ' is-selected' : ''}`, 'pointer-events': 'none' }));
        if (selected) group.append(element('path', { d: `M${p.x - 3.5},${p.y}l2.5,2.8l4.7,-5.5`, class: 'polygon-vertex-mark' }));
        children.push(group);
    });
    board.replaceChildren(...children);
    if (restore !== null) board.querySelector(`[data-item="${restore}"]`)?.focus({ preventScroll: true });
}

function statusText() {
    const t = copy[language];
    if (notice === 'touching') return t.blocked;
    const parts = [];
    if (coverage(state).every(Boolean)) parts.push(t.complete);
    if (state.pattern.faces.every((_, id) => state.faces.includes(id) || conflicts(state, id).length)) parts.push(t.full);
    return parts.join(' ');
}

function stats(mode, html = true) {
    const t = copy[language];
    const number = html ? `<strong>${state[mode].length}</strong>` : state[mode].length;
    const extra = mode === 'vertices' ? `${t.covered}: ${coverage(state).filter(Boolean).length} / ${state.pattern.n}` : t.separate;
    return `${t.selected}: ${number}${html ? '<br>' : ' · '}${extra}`;
}

function render() {
    root.lang = language;
    root.querySelectorAll('[data-copy]').forEach(node => { node.textContent = copy[language][node.dataset.copy]; });
    $('polygon-language-label').lang = language === 'en' ? 'ja' : 'en';
    for (const mode of ['vertices', 'faces']) {
        $(`${mode}-stats`).innerHTML = stats(mode);
        root.querySelector(`[data-expand="${mode}"]`).setAttribute('aria-label', copy[language][mode === 'vertices' ? 'expandVertices' : 'expandFaces']);
        drawBoard($(`${mode}-board`), mode);
    }
    $('polygon-status').textContent = statusText();
    $('polygon-status').dataset.state = notice === 'touching' ? 'blocked' : coverage(state).every(Boolean) ? 'complete' : '';
    $('polygon-undo').disabled = !state.history.length;
    $('polygon-reset').disabled = !state.history.length;
    if ($('polygon-dialog').open) {
        $('polygon-dialog-title').textContent = copy[language][expandedMode];
        drawBoard($('expanded-board'), expandedMode);
        $('polygon-dialog-status').textContent = `${stats(expandedMode, false)}${statusText() ? ' · ' + statusText() : ''}`;
    }
}

function act(board, id) {
    const result = toggleSelection(state, board.dataset.mode, id);
    state = result.state;
    notice = result.reason;
    roving[board.id] = id;
    render();
}

root.querySelectorAll('.polygon-board').forEach(board => {
    board.addEventListener('click', event => {
        let id;
        if (board.dataset.mode === 'vertices') {
            const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(board.getScreenCTM().inverse());
            const distances = state.pattern.vertices.map(p => Math.hypot(p.x - point.x, p.y - point.y));
            id = distances.indexOf(Math.min(...distances));
            if (distances[id] > Math.max(14, 15 * 420 / board.getBoundingClientRect().width)) return;
        } else {
            const item = event.target.closest('[data-item]');
            if (!item) return;
            id = Number(item.dataset.item);
        }
        act(board, id);
        board.querySelector(`[data-item="${id}"]`)?.focus({ preventScroll: true });
    });
    board.addEventListener('keydown', event => {
        const item = event.target.closest('[data-item]');
        if (!item) return;
        const current = Number(item.dataset.item);
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); act(board, current); return; }
        const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        let next = current;
        const points = pointsFor(board.dataset.mode);
        if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = points.length - 1;
        else if (directions[event.key]) {
            const [dx, dy] = directions[event.key], origin = points[current];
            let score = Infinity;
            points.forEach((point, id) => {
                const x = point.x - origin.x, y = point.y - origin.y;
                const along = x * dx + y * dy;
                if (along <= 0.1) return;
                const candidate = Math.hypot(x, y) + 2 * Math.abs(x * dy - y * dx);
                if (candidate < score) { score = candidate; next = id; }
            });
        } else return;
        event.preventDefault();
        roving[board.id] = next;
        board.querySelectorAll('[data-item]').forEach(node => { node.setAttribute('tabindex', Number(node.dataset.item) === next ? '0' : '-1'); });
        board.querySelector(`[data-item="${next}"]`)?.focus();
    });
});

for (let n = MIN_SIDES; n <= MAX_SIDES; n++) $('polygon-size').add(new Option(String(n), String(n)));
$('polygon-size').value = '8';
function regenerate() {
    state = createState(generatePattern(Number($('polygon-size').value)));
    notice = null;
    Object.keys(roving).forEach(key => { roving[key] = 0; });
    render();
}
$('polygon-size').addEventListener('change', regenerate);
$('polygon-random').addEventListener('click', regenerate);
$('polygon-language').addEventListener('change', () => { language = $('polygon-language').value; render(); });
$('polygon-undo').addEventListener('click', () => { state = undoSelection(state); notice = null; render(); });
$('polygon-reset').addEventListener('click', () => { state = resetSelection(state); notice = null; render(); });
root.querySelectorAll('[data-expand]').forEach(button => button.addEventListener('click', () => {
    expandedMode = button.dataset.expand;
    roving['expanded-board'] = 0;
    $('polygon-dialog').showModal();
    render();
}));
$('polygon-close').addEventListener('click', () => $('polygon-dialog').close());
new ResizeObserver(entries => {
    for (const { target } of entries) {
        if (target.getBoundingClientRect().width && target.dataset.mode) drawBoard(target, target.dataset.mode);
    }
}).observe($('vertices-board'));
root.hidden = false;
render();
