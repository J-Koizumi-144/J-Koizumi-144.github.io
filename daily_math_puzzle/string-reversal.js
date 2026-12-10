import { INITIAL_STRING, createGame, applyReversal, undoReversal } from './string-reversal-game.mjs';

const root = document.querySelector('#string-reversal');
const find = id => root.querySelector('#reversal-' + id);
const board = find('board');
const labels = {
    en: {
        language: '言語', instruction: 'Select the two ends of a segment, then press Reverse.',
        reverse: 'Reverse', clear: 'Clear selection', undo: 'Undo', reset: 'Reset',
        moves: 'Moves', distinct: 'Distinct strings', recorded: 'Recorded strings',
        note: 'Includes the initial string. Undo also restores this record.',
        board: 'String, read in numbered order', current: 'Current string',
        ready: 'Choose the first endpoint.', other: 'Choose the other endpoint.',
        invalid: 'The endpoint letters must match.',
        fresh: 'New string recorded.', known: 'This string is already recorded.',
        unchanged: 'The string is unchanged.', undone: 'Last move undone.', resetDone: 'Reset to the initial string.',
        cell: (i, c, endpoint) => `Position ${i}: ${c}${endpoint ? ', endpoint' : ''}`,
        segment: (a, b) => `Selected: ${a}–${b}.`, allowed: 'Ready to reverse.',
    },
    ja: {
        language: 'Language', instruction: '区間の両端を選び，「反転」を押してください．',
        reverse: '反転', clear: '選択解除', undo: '1手戻す', reset: 'リセット',
        moves: '操作回数', distinct: '作れた文字列', recorded: '文字列の記録',
        note: '初期列を含みます．1手戻すと，記録も戻ります．',
        board: '文字列（番号順に読みます）', current: '現在の文字列',
        ready: '区間の片端を選んでください．', other: 'もう片端を選んでください．',
        invalid: '両端を同じ文字にしてください．',
        fresh: '新しい文字列を記録しました．', known: 'すでに記録した文字列です．',
        unchanged: '文字列は変わりません．', undone: '1手戻しました．', resetDone: '初期列に戻しました．',
        cell: (i, c, endpoint) => `${i}文字目：${c}${endpoint ? '，区間の端' : ''}`,
        segment: (a, b) => `選択：${a}〜${b}文字目．`, allowed: '反転できます．',
    },
};
let state = createGame();
let selected = [];
let language = 'en';
let notice = 'ready';
let focusIndex = 0;

const cells = [...INITIAL_STRING].map((letter, index) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'reversal-cell';
    cell.dataset.index = index;
    cell.innerHTML = `<span class="reversal-index" aria-hidden="true">${index + 1}</span><span class="reversal-letter" aria-hidden="true"></span>`;
    cell.addEventListener('click', () => {
        selected = selected.length === 1 ? [selected[0], index] : [index];
        focusIndex = index;
        notice = 'ready';
        render();
    });
    cell.addEventListener('keydown', event => {
        const columns = getComputedStyle(board).gridTemplateColumns.split(' ').length;
        const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
        if (offset !== undefined || event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            focusIndex = event.key === 'Home' ? 0 : event.key === 'End' ? cells.length - 1 : Math.max(0, Math.min(cells.length - 1, index + offset));
            updateTabs();
            cells[focusIndex].focus();
        }
    });
    board.append(cell);
    return cell;
});
function updateTabs() { cells.forEach((cell, i) => { cell.tabIndex = i === focusIndex ? 0 : -1; }); }
function clearSelection() { selected = []; notice = 'ready'; render(); }
function render() {
    const copy = labels[language];
    root.lang = language;
    root.querySelectorAll('[data-copy]').forEach(el => { el.textContent = copy[el.dataset.copy]; });
    board.setAttribute('aria-label', copy.board);
    const [start, end] = selected.length === 2 ? [...selected].sort((a, b) => a - b) : [selected[0], selected[0]];
    const complete = selected.length === 2;
    const valid = complete && state.text[start] === state.text[end];
    cells.forEach((cell, i) => {
        const endpoint = selected.includes(i);
        cell.querySelector('.reversal-letter').textContent = state.text[i];
        cell.dataset.letter = state.text[i];
        cell.dataset.endpoint = endpoint;
        cell.setAttribute('aria-pressed', String(start !== undefined && start <= i && i <= end));
        cell.setAttribute('aria-label', copy.cell(i + 1, state.text[i], endpoint));
    });
    updateTabs();
    find('current').textContent = state.text;
    find('current').setAttribute('aria-label', copy.current + ': ' + state.text);
    find('moves').textContent = state.moves;
    find('count').textContent = state.found.length;
    find('apply').disabled = !valid;
    find('clear').disabled = !selected.length;
    find('undo').disabled = !state.history.length;
    find('reset').disabled = !state.history.length && !selected.length;
    const status = find('status');
    status.dataset.state = complete && !valid ? 'invalid' : 'normal';
    status.textContent = complete ? copy.segment(start + 1, end + 1) + ' ' + (valid ? copy.allowed : copy.invalid)
        : selected.length ? copy.other : copy[notice];
    find('list').replaceChildren(...state.found.map(text => {
        const item = document.createElement('li');
        const code = document.createElement('code');
        code.textContent = text;
        item.append(code);
        if (text === state.text) item.setAttribute('aria-current', 'true');
        return item;
    }));
}
find('apply').addEventListener('click', () => {
    if (selected.length !== 2) return;
    const [start, end] = [...selected].sort((a, b) => a - b);
    if (state.text[start] !== state.text[end]) return;
    const before = state;
    state = applyReversal(state, start, end);
    notice = state.text === before.text ? 'unchanged' : state.found.length > before.found.length ? 'fresh' : 'known';
    selected = [];
    focusIndex = start;
    render();
    cells[focusIndex].focus();
});
find('clear').addEventListener('click', () => { clearSelection(); cells[focusIndex].focus(); });
root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selected.length) { event.preventDefault(); clearSelection(); cells[focusIndex].focus(); }
});
find('undo').addEventListener('click', () => {
    if (!state.history.length) return;
    state = undoReversal(state); selected = []; notice = 'undone'; render();
    cells[focusIndex].focus();
});
find('reset').addEventListener('click', () => {
    state = createGame(); selected = []; notice = 'resetDone'; focusIndex = 0; render();
    cells[0].focus();
});
find('language').addEventListener('change', event => { language = event.target.value; render(); });
render();
root.hidden = false;
