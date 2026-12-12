import { createGame } from './packing-game.mjs';

const root = document.querySelector('#packing-counters');
const boardElement = root.querySelector('#packing-board');
const layer = root.querySelector('.packing-tokens');
const language = root.querySelector('#packing-language');
const undo = root.querySelector('#packing-undo');
const reset = root.querySelector('#packing-reset');
const packButtons = [...root.querySelectorAll('[data-direction]')];
const game = createGame();
let busy = false;
const copy = {
    en: {
        language: '言語', instruction: 'Click a cell to add or remove a counter.',
        left: 'A: Pack left', down: 'B: Pack down', undo: 'Undo', reset: 'Reset',
        board: 'Three by three grid',
        cell: (r, c, occupied) => `Row ${r}, column ${c}: ${occupied ? 'counter' : 'empty'}`
    },
    ja: {
        language: 'Language', instruction: 'マスを押すと駒の有無が切り替わります。',
        left: 'A: 左詰め', down: 'B: 下詰め', undo: '戻る', reset: 'リセット',
        board: '3行3列の盤面',
        cell: (r, c, occupied) => `${r}行${c}列：${occupied ? '駒あり' : '空き'}`
    }
};
const cells = Array.from({ length: 9 }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'packing-cell';
    button.dataset.index = index;
    button.addEventListener('click', () => {
        if (busy) return;
        game.toggle(index);
        drawTokens();
        render();
    });
    button.addEventListener('keydown', event => {
        const row = Math.floor(index / 3), col = index % 3;
        const target = {
            ArrowLeft: row * 3 + Math.max(0, col - 1),
            ArrowRight: row * 3 + Math.min(2, col + 1),
            ArrowUp: Math.max(0, row - 1) * 3 + col,
            ArrowDown: Math.min(2, row + 1) * 3 + col
        }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        cells[target].focus();
    });
    boardElement.insertBefore(button, layer);
    return button;
});

function position(index) {
    return { left: `${(index % 3 + .5) * 100 / 3}%`, top: `${(Math.floor(index / 3) + .5) * 100 / 3}%` };
}

function drawTokens() {
    layer.replaceChildren();
    game.board.forEach((occupied, index) => {
        if (!occupied) return;
        const token = document.createElement('span');
        token.className = 'packing-token';
        token.dataset.index = index;
        Object.assign(token.style, position(index));
        layer.append(token);
    });
}

function render() {
    const text = copy[language.value];
    root.lang = language.value;
    root.dataset.animating = String(busy);
    root.setAttribute('aria-busy', String(busy));
    root.querySelectorAll('[data-copy]').forEach(el => { el.textContent = text[el.dataset.copy]; });
    boardElement.setAttribute('aria-label', text.board);
    game.board.forEach((occupied, index) => {
        cells[index].setAttribute('aria-label', text.cell(Math.floor(index / 3) + 1, index % 3 + 1, occupied));
        cells[index].setAttribute('aria-pressed', String(occupied));
        cells[index].setAttribute('aria-disabled', String(busy));
    });
    packButtons.forEach(button => button.setAttribute('aria-disabled', String(busy)));
    undo.disabled = busy || game.steps === 0;
    reset.disabled = busy || game.steps === 0;
}

async function pack(direction) {
    if (busy) return;
    busy = true;
    const moves = game.pack(direction);
    render();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180;
    const tokens = new Map([...layer.children].map(token => [Number(token.dataset.index), token]));
    const animations = [];
    try {
        for (const { from, to } of moves) {
            const token = tokens.get(from);
            Object.assign(token.style, position(to));
            token.dataset.index = to;
            if (from !== to && duration) {
                animations.push(token.animate([position(from), position(to)], {
                    duration, easing: 'cubic-bezier(.2,.7,.25,1)'
                }));
            }
        }
        await Promise.allSettled(animations.map(animation => animation.finished));
    } finally {
        animations.forEach(animation => animation.cancel());
        busy = false;
        render();
    }
}

packButtons.forEach(button => button.addEventListener('click', () => pack(button.dataset.direction)));
undo.addEventListener('click', () => {
    if (busy) return;
    game.undo();
    drawTokens();
    render();
});
reset.addEventListener('click', () => {
    if (busy) return;
    game.reset();
    drawTokens();
    render();
});
language.addEventListener('change', render);
drawTokens();
render();
root.hidden = false;
