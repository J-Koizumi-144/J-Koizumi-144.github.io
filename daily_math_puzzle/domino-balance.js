import { BOARD_SIZES, DominoBalanceGame } from './domino-balance-game.mjs';

const words = {
    en: {
        language: '言語', size: 'Board size', white: 'Horizontal · left white', gray: 'Horizontal · left gray', empty: 'Empty cells',
        random: 'Random tiling', randomized: 'New tiling generated.', complete: 'Fully tiled.', remove: 'Delete domino', undo: 'Undo', reset: 'Reset',
        guide: 'Click two adjacent empty cells to place a domino; select a domino and press Delete domino to remove it.',
        ready: 'Select an empty cell.', first: 'Choose an adjacent empty cell.',
        selected: 'Domino selected.', cleared: 'Selection cleared.', placed: 'Domino placed.',
        removed: 'Domino deleted.', undone: 'Last move undone.', resetDone: 'Board cleared.',
        nonadjacent: 'The two cells must share an edge.', occupied: 'Both cells must be empty.',
        invalid: 'Choose a cell on the board.', stopped: 'No space for another domino; select one to remove it.',
        board: (rows, cols) => `${rows} rows by ${cols} columns`,
        cell: (row, col, partner, cols, pending, selected, neighbor) => {
            const position = `Row ${row}, column ${col}, ${(row + col) % 2 === 0 ? 'light gray' : 'white'}`;
            if (partner >= 0) return `${position}: domino joined to row ${Math.floor(partner / cols) + 1}, column ${partner % cols + 1}${selected ? ', selected' : ', select to delete'}`;
            return `${position}: empty${pending ? ', first cell selected' : neighbor ? ', choose to place a domino' : ''}`;
        },
    },
    ja: {
        language: 'Language', size: '盤面の大きさ', white: '横・左が白', gray: '横・左がグレー', empty: '空きマス',
        random: 'ランダムに敷き詰め', randomized: '新しく敷き詰めました．', complete: 'すべてのマスを覆いました．', remove: '削除', undo: '1手戻す', reset: 'リセット',
        guide: '隣り合う空きマス2つで配置，ドミノを選択して「削除」で取り除きます．',
        ready: '空きマスを選んでください．', first: '隣り合う空きマスを選んでください．',
        selected: 'ドミノを選択しました．', cleared: '選択を解除しました．', placed: 'ドミノを置きました．',
        removed: 'ドミノを削除しました．', undone: '1手戻しました．', resetDone: '盤面を空にしました．',
        nonadjacent: '辺を共有する2マスを選んでください．', occupied: '空きマスを2つ選んでください．',
        invalid: '盤面のマスを選んでください．', stopped: 'これ以上置けません．ドミノを選択して削除できます．',
        board: (rows, cols) => `縦${rows}マス，横${cols}マスの盤面`,
        cell: (row, col, partner, cols, pending, selected, neighbor) => {
            const position = `${row}行${col}列，${(row + col) % 2 === 0 ? '薄いグレー' : '白'}`;
            if (partner >= 0) return `${position}：${Math.floor(partner / cols) + 1}行${partner % cols + 1}列と同じドミノ，${selected ? '選択中' : '選択して削除できます'}`;
            return `${position}：空き${pending ? '，1マス目として選択中' : neighbor ? '，選ぶとドミノを置けます' : ''}`;
        },
    },
};

const root = document.getElementById('domino-balance');
const board = document.getElementById('balance-board');
const size = document.getElementById('balance-size');
const language = document.getElementById('balance-language');
const remove = document.getElementById('balance-delete');
const undo = document.getElementById('balance-undo');
const reset = document.getElementById('balance-reset');
let game = new DominoBalanceGame();
let active = 0;
let operation = 'ready';

for (const [rows, columns] of BOARD_SIZES) {
    const option = new Option(`${rows} × ${columns}`, `${rows}x${columns}`);
    option.selected = rows === 4 && columns === 6;
    size.add(option);
}

function render(focusIndex) {
    if (focusIndex === undefined && board.contains(document.activeElement)) {
        focusIndex = Number(document.activeElement.dataset.index);
    }
    const t = words[language.value];
    const analysis = game.analysis;
    root.lang = language.value;
    root.querySelectorAll('[data-copy]').forEach(element => { element.textContent = t[element.dataset.copy]; });
    document.getElementById('balance-language-label').lang = language.value === 'en' ? 'ja' : 'en';
    document.getElementById('balance-white').textContent = analysis.leftWhite;
    document.getElementById('balance-empty').textContent = analysis.empty;
    document.getElementById('balance-gray').textContent = analysis.leftGray;
    remove.disabled = game.selected === null;
    undo.disabled = game.history.length === 0;
    reset.disabled = analysis.dominoes === 0 && game.history.length === 0 && game.pending === null;
    board.style.setProperty('--columns', game.columns);
    board.style.setProperty('--rows', game.rows);
    board.setAttribute('aria-label', t.board(game.rows, game.columns));
    const children = [];
    board.dataset.rows = game.rows;
    board.dataset.columns = game.columns;
    game.cells.forEach((partner, index) => {
        const row = Math.floor(index / game.columns);
        const column = index % game.columns;
        const selected = partner >= 0 && game.selected === Math.min(index, partner);
        const pending = game.pending === index;
        const neighbor = partner === -1 && game.pending !== null && game.adjacent(game.pending, index);
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'balance-cell';
        cell.dataset.index = index;
        cell.dataset.partner = partner;
        cell.style.gridRow = row + 1;
        cell.style.gridColumn = column + 1;
        cell.tabIndex = active === index ? 0 : -1;
        cell.classList.toggle('occupied', partner >= 0);
        cell.classList.toggle('gray', (row + column) % 2 === 0);
        cell.classList.toggle('pending', pending);
        cell.classList.toggle('neighbor', neighbor);
        cell.classList.toggle('selected', selected);
        cell.setAttribute('aria-pressed', String(pending || selected));
        cell.setAttribute('aria-label', t.cell(row + 1, column + 1, partner, game.columns, pending, selected, neighbor));
        if (pending) cell.textContent = '1';
        if (neighbor) cell.textContent = '+';
        if (selected && index < partner) {
            const mark = document.createElement('span');
            mark.className = 'balance-selection-mark';
            mark.textContent = '✓';
            mark.setAttribute('aria-hidden', 'true');
            cell.append(mark);
        }
        children.push(cell);
        if (partner > index) {
            const horizontal = Math.floor(partner / game.columns) === row;
            const domino = document.createElement('span');
            domino.className = `balance-domino ${horizontal ? 'horizontal' : 'vertical'}${selected ? ' selected' : ''}`;
            domino.setAttribute('aria-hidden', 'true');
            domino.style.gridColumn = `${column + 1} / span ${horizontal ? 2 : 1}`;
            domino.style.gridRow = `${row + 1} / span ${horizontal ? 1 : 2}`;
            children.push(domino);
        }
    });
    board.replaceChildren(...children);
    const message = document.getElementById('balance-message');
    message.textContent = t[operation];
    message.dataset.state = ['nonadjacent', 'occupied', 'invalid'].includes(operation) ? 'blocked' : '';
    const status = document.getElementById('balance-status');
    status.textContent = analysis.complete ? t.complete : analysis.blocked ? t.stopped : '';
    status.dataset.state = analysis.complete ? 'complete' : analysis.blocked ? 'blocked' : '';
    if (focusIndex !== undefined) board.querySelector(`[data-index="${focusIndex}"]`)?.focus({ preventScroll: true });
}

board.addEventListener('click', event => {
    const cell = event.target.closest('.balance-cell');
    if (!cell) return;
    active = Number(cell.dataset.index);
    operation = game.choose(active);
    render(active);
});

board.addEventListener('keydown', event => {
    const cell = event.target.closest('.balance-cell');
    if (!cell) return;
    const index = Number(cell.dataset.index);
    const row = Math.floor(index / game.columns);
    const column = index % game.columns;
    let next;
    switch (event.key) {
        case 'ArrowLeft': next = column > 0 ? index - 1 : index; break;
        case 'ArrowRight': next = column + 1 < game.columns ? index + 1 : index; break;
        case 'ArrowUp': next = row > 0 ? index - game.columns : index; break;
        case 'ArrowDown': next = row + 1 < game.rows ? index + game.columns : index; break;
        case 'Home': next = event.ctrlKey ? 0 : row * game.columns; break;
        case 'End': next = event.ctrlKey ? game.cells.length - 1 : (row + 1) * game.columns - 1; break;
        case 'Delete':
        case 'Backspace':
            event.preventDefault();
            if (game.removeSelected()) {
                operation = 'removed';
                render(index);
            }
            return;
        case 'Escape':
            event.preventDefault();
            game.clearSelection();
            operation = 'cleared';
            render(index);
            return;
        default: return;
    }
    event.preventDefault();
    active = next;
    cell.tabIndex = -1;
    const target = board.querySelector(`[data-index="${next}"]`);
    target.tabIndex = 0;
    target.focus({ preventScroll: true });
});

remove.addEventListener('click', () => {
    const index = game.selected;
    if (!game.removeSelected()) return;
    active = index;
    operation = 'removed';
    render(active);
});
undo.addEventListener('click', () => {
    const index = game.undo();
    if (index === false) return;
    active = index;
    operation = 'undone';
    render(active);
});
reset.addEventListener('click', () => {
    game.reset();
    active = 0;
    operation = 'resetDone';
    render(active);
});
size.addEventListener('change', () => {
    const [rows, columns] = size.value.split('x').map(Number);
    game = new DominoBalanceGame(rows, columns);
    active = 0;
    operation = 'ready';
    render();
});
document.getElementById('balance-random').addEventListener('click', () => {
    game.randomize();
    operation = 'randomized';
    render();
});
language.addEventListener('change', () => render());
render();
root.hidden = false;
