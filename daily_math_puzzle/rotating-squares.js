import { SQUARES, rotateNumbers, shuffledNumbers, isComplete } from './rotating-squares-game.mjs';

const root = document.querySelector('#rotating-squares');
const boardElement = root.querySelector('#rotation-board');
const language = root.querySelector('#rotation-language');
const undoButton = root.querySelector('#rotation-undo');
const resetButton = root.querySelector('#rotation-reset');
const shuffleButton = root.querySelector('#rotation-shuffle');
const editButton = root.querySelector('#rotation-edit');
const status = root.querySelector('#rotation-status');
const highlight = root.querySelector('#rotation-highlight');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const copy = {
    en: { language: '言語', instruction: 'Click the centre of a small square to rotate it clockwise.',
        editInstruction: 'Select two numbers to swap, then press Play.', undo: 'Undo', reset: 'Reset',
        shuffle: 'Shuffle', edit: 'Edit layout', play: 'Play', moves: n => `Moves: ${n}`, solved: 'Solved!',
        editing: 'Editing the starting layout', selected: n => `${n} selected`,
        positions: ['Top left', 'Top right', 'Bottom left', 'Bottom right'],
        turn: (position, numbers) => `${position}: rotate ${numbers.join(', ')} clockwise`,
        number: (n, r, c) => `${n}, row ${r}, column ${c}`, board: '3 by 3 number grid',
        rows: rows => `Rows: ${rows.map(r => r.join(', ')).join('; ')}` },
    ja: { language: 'Language', instruction: '小正方形の中心を押すと，時計回りに回転します．',
        editInstruction: '交換する2個の数を選び，終わったら「開始」を押してください．', undo: '1手戻す', reset: 'リセット',
        shuffle: 'シャッフル', edit: '配置を編集', play: '開始', moves: n => `${n} 手`, solved: 'そろいました！',
        editing: '初期配置を編集中', selected: n => `${n} を選択中`,
        positions: ['左上', '右上', '左下', '右下'],
        turn: (position, numbers) => `${position}の ${numbers.join('，')} を時計回りに回転`,
        number: (n, r, c) => `${n}，${r}行${c}列`, board: '3行3列の数字の盤面',
        rows: rows => `各行の配置：${rows.map(r => r.join('，')).join('／')}` }
};
let lang = 'en', initial = shuffledNumbers(), board = initial.slice();
let history = [], busy = false, editing = false, selected = null, hover = null;
const tokens = new Map();
for (let n = 1; n <= 9; n++) {
    const token = document.createElement('button');
    token.type = 'button'; token.className = 'rotation-number'; token.dataset.number = n; token.textContent = n;
    token.tabIndex = -1;
    token.addEventListener('click', () => editNumber(n));
    token.addEventListener('keydown', event => {
        if (!editing || busy) return;
        if (event.key === 'Escape') { selected = null; render(); return; }
        const index = board.indexOf(n), next = keyboardIndex(event.key, index, 3, 9);
        if (next !== null) { event.preventDefault(); tokens.get(board[next]).focus(); }
    });
    tokens.set(n, token); boardElement.append(token);
}
const turns = SQUARES.map((cells, square) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'rotation-turn'; button.dataset.square = square;
    button.innerHTML = '<span aria-hidden="true">↻</span>';
    const row = Math.floor(square / 2), col = square % 2;
    button.style.left = `${(col + 1) * 100 / 3}%`; button.style.top = `${(row + 1) * 100 / 3}%`;
    button.addEventListener('click', () => turn(square));
    button.addEventListener('pointerenter', () => { if (!busy) { hover = square; showHighlight(); } });
    button.addEventListener('pointerleave', () => { if (!busy) { hover = null; showHighlight(); } });
    button.addEventListener('focus', () => { if (!busy) { hover = square; showHighlight(); } });
    button.addEventListener('blur', () => { if (!busy) { hover = null; showHighlight(); } });
    button.addEventListener('keydown', event => {
        const next = keyboardIndex(event.key, square, 2, 4);
        if (next !== null) { event.preventDefault(); turns[next].focus(); }
    });
    boardElement.append(button); return button;
});
function keyboardIndex(key, index, cols, length) {
    if (key === 'Home') return 0;
    if (key === 'End') return length - 1;
    if (key === 'ArrowLeft') return index % cols ? index - 1 : index;
    if (key === 'ArrowRight') return index % cols < cols - 1 ? index + 1 : index;
    if (key === 'ArrowUp') return Math.max(0, index - cols);
    if (key === 'ArrowDown') return Math.min(length - 1, index + cols);
    return null;
}
function position(token, x, y) {
    token.style.left = `${x * 100 / 3}%`; token.style.top = `${y * 100 / 3}%`;
}
function renderPositions() {
    board.forEach((n, i) => {
        const token = tokens.get(n);
        position(token, i % 3 + 0.5, Math.floor(i / 3) + 0.5);
        token.dataset.index = i; token.dataset.moving = 'false';
    });
}
function showHighlight() {
    highlight.dataset.visible = String(hover !== null && !editing);
    if (hover !== null) {
        highlight.style.left = `${(hover % 2) * 100 / 3}%`;
        highlight.style.top = `${Math.floor(hover / 2) * 100 / 3}%`;
    }
}
function labels() {
    const t = copy[lang]; root.lang = lang; root.dataset.editing = editing;
    root.dataset.animating = busy;
    root.querySelector('[data-copy="language"]').textContent = t.language;
    root.querySelector('[data-copy="instruction"]').textContent = editing ? t.editInstruction : t.instruction;
    undoButton.textContent = t.undo; resetButton.textContent = t.reset; shuffleButton.textContent = t.shuffle;
    editButton.textContent = editing ? t.play : t.edit; editButton.setAttribute('aria-pressed', String(editing));
    undoButton.disabled = busy || editing || history.length === 0;
    resetButton.disabled = busy || (!editing && history.length === 0);
    shuffleButton.disabled = busy; editButton.disabled = busy;
    boardElement.setAttribute('aria-label', t.board);
    root.querySelector('#rotation-description').textContent = t.rows([board.slice(0, 3), board.slice(3, 6), board.slice(6, 9)]);
    const complete = !editing && !busy && isComplete(board);
    boardElement.dataset.complete = complete;
    status.textContent = editing ? (selected === null ? t.editing : t.selected(selected)) : `${t.moves(history.length)}${complete ? ' · ' + t.solved : ''}`;
    status.dataset.complete = complete;
    turns.forEach((button, square) => {
        button.hidden = editing;
        button.setAttribute('aria-label', t.turn(t.positions[square], SQUARES[square].map(i => board[i])));
        button.setAttribute('aria-disabled', String(busy));
    });
    board.forEach((n, i) => {
        const token = tokens.get(n); token.tabIndex = editing ? 0 : -1;
        token.setAttribute('aria-hidden', String(!editing));
        token.setAttribute('aria-label', t.number(n, Math.floor(i / 3) + 1, i % 3 + 1));
        token.setAttribute('aria-pressed', String(editing && selected === n));
    });
}
function render() { renderPositions(); labels(); showHighlight(); }
function animate(before, square, direction) {
    const duration = reducedMotion.matches ? 0 : 200;
    const cx = square % 2 + 1, cy = Math.floor(square / 2) + 1;
    const moving = SQUARES[square].map(i => ({ token: tokens.get(before[i]), x: i % 3 + 0.5, y: Math.floor(i / 3) + 0.5 }));
    moving.forEach(({ token }) => { token.dataset.moving = 'true'; });
    if (!duration) return Promise.resolve();
    return new Promise(resolve => {
        const start = performance.now();
        function frame(time) {
            const progress = Math.min(1, (time - start) / duration);
            const eased = progress * progress * (3 - 2 * progress), angle = direction * Math.PI / 2 * eased;
            moving.forEach(({ token, x, y }) => {
                position(token, cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle),
                    cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle));
            });
            if (progress < 1) requestAnimationFrame(frame); else resolve();
        }
        requestAnimationFrame(frame);
    });
}
async function turn(square, undo = false) {
    if (busy || editing || (undo && !history.length)) return;
    const before = board.slice();
    if (undo) { const previous = history.pop(); square = previous.square; board = previous.board; }
    else { history.push({ square, board: before }); board = rotateNumbers(before, square); }
    busy = true; hover = square; labels(); showHighlight(); turns[square].dataset.active = 'true';
    try { await animate(before, square, undo ? -1 : 1); }
    finally {
        busy = false; turns[square].dataset.active = 'false'; hover = null; render();
        const focused = turns.indexOf(document.activeElement);
        if (focused !== -1) { hover = focused; showHighlight(); }
    }
}
function editNumber(n) {
    if (!editing || busy) return;
    if (selected === null) selected = n;
    else if (selected === n) selected = null;
    else {
        const a = board.indexOf(selected), b = board.indexOf(n);
        [board[a], board[b]] = [board[b], board[a]]; selected = null;
    }
    render();
}
undoButton.addEventListener('click', () => turn(0, true));
resetButton.addEventListener('click', () => {
    if (busy) return;
    board = initial.slice(); history = []; editing = false; selected = null; hover = null; render();
});
shuffleButton.addEventListener('click', () => {
    if (busy) return;
    initial = shuffledNumbers(); board = initial.slice(); history = []; editing = false; selected = null; hover = null; render();
});
editButton.addEventListener('click', () => {
    if (busy) return;
    editing = !editing; selected = null; hover = null;
    if (!editing) { initial = board.slice(); history = []; }
    render();
});
language.addEventListener('change', () => { lang = language.value; labels(); });
render(); root.hidden = false;
