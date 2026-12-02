import { MAX_COINS, createState, totalCoins, move, editPile, repeatedSizes, randomState } from './three-piles-game.mjs';

const root = document.querySelector('#three-piles');
const board = root.querySelector('#piles-board');
const text = {
    en: { random: 'Random piles', language: '言語', coins: 'Coins', piles: 'Piles', moves: 'Moves', step: 'Move', undo: 'Undo', reset: 'Reset', fresh: 'New', board: 'Coin piles', empty: 'Add a coin with + to begin.', clear: 'Currently, no size occurs in three or more piles.', limit: 'Up to 60 coins.', amount: n => `${n} ${n === 1 ? 'coin' : 'coins'}`, place: n => `Position ${n}`, add: n => `Add a coin at position ${n}`, remove: n => `Remove a coin at position ${n}`, repeat: (size, count) => `${count} piles of ${size} ${size === 1 ? 'coin' : 'coins'}` },
    ja: { random: 'ランダムな配置', language: 'Language', coins: 'コイン', piles: '山', moves: '操作回数', step: '操作', undo: '1手戻す', reset: 'リセット', fresh: '新しい山', board: 'コインの山', empty: '＋でコインを置いてください。', clear: '今は、同じ枚数の山はどれも二つ以下です。', limit: 'コインは合計60枚までです。', amount: n => `${n}枚`, place: n => `${n}番目の場所`, add: n => `${n}番目の場所のコインを1枚増やす`, remove: n => `${n}番目の場所のコインを1枚減らす`, repeat: (size, count) => `${size}枚の山が${count}つ` },
};
let language = 'en';
let initial = createState([5, 3, 1, 4, 2]);
let state = initial;
let history = [];

function stackSvg(count, height) {
    if (!count) return `<svg viewBox="0 0 72 ${height}" aria-hidden="true"><ellipse class="piles-empty" cx="36" cy="${height - 12}" rx="28" ry="9"/></svg>`;
    const spacing = Math.min(8, 158 / Math.max(1, count - 1));
    let svg = `<svg viewBox="0 0 72 ${height}" aria-hidden="true">`;
    for (let i = 0; i < count; i++) {
        const y = height - 16 - i * spacing;
        svg += `<path class="piles-coin-side" d="M 8 ${y} a 28 9 0 0 0 56 0 v 5 a 28 9 0 0 1 -56 0 Z"/><ellipse class="piles-coin-top" cx="36" cy="${y}" rx="28" ry="9"/>`;
    }
    return svg + '</svg>';
}

function slotNode(index) {
    const node = document.createElement('div');
    node.className = 'piles-slot';
    node.dataset.slot = index;
    node.setAttribute('role', 'group');
    node.innerHTML = '<span class="piles-badge" aria-hidden="true"></span><div class="piles-stack" role="img"></div><span class="piles-amount" aria-hidden="true"></span><div class="piles-adjust"><button type="button" data-delta="1">+</button><button type="button" data-delta="-1">−</button></div>';
    for (const button of node.querySelectorAll('button')) button.dataset.slot = index;
    return node;
}

function render(animate = false) {
    const copy = text[language], total = totalCoins(state);
    root.lang = language;
    root.querySelectorAll('[data-copy]').forEach(node => { node.textContent = copy[node.dataset.copy]; });
    board.setAttribute('aria-label', copy.board);
    root.querySelector('#piles-total').textContent = total;
    root.querySelector('#piles-count').textContent = state.slots.filter(Boolean).length;
    root.querySelector('#piles-moves').textContent = state.moves;
    const max = Math.max(...state.slots);
    const height = Math.max(84, Math.min(158, (max - 1) * 8) + 28);
    board.style.setProperty('--stack-height', `${height}px`);
    while (board.children.length < state.slots.length) board.append(slotNode(board.children.length));
    while (board.children.length > state.slots.length) board.lastElementChild.remove();
    state.slots.forEach((count, index) => {
        const node = board.children[index], fresh = state.newest === index;
        node.dataset.count = count;
        node.dataset.new = fresh;
        node.dataset.animate = animate && fresh;
        node.setAttribute('aria-label', copy.place(index + 1));
        node.querySelector('.piles-badge').textContent = fresh ? copy.fresh : '';
        const stack = node.querySelector('.piles-stack');
        stack.setAttribute('aria-label', `${copy.amount(count)}${fresh ? ', ' + copy.fresh : ''}`);
        stack.innerHTML = stackSvg(count, height);
        node.querySelector('.piles-amount').textContent = count || '—';
        const plus = node.querySelector('[data-delta="1"]'), minus = node.querySelector('[data-delta="-1"]');
        plus.setAttribute('aria-label', copy.add(index + 1));
        minus.setAttribute('aria-label', copy.remove(index + 1));
        plus.disabled = total >= MAX_COINS;
        plus.title = plus.disabled ? copy.limit : '';
        minus.disabled = count === 0;
    });
    root.querySelector('#piles-step').disabled = total === 0;
    root.querySelector('#piles-undo').disabled = history.length === 0;
    root.querySelector('#piles-reset').disabled = JSON.stringify(state) === JSON.stringify(initial);
    const repeats = repeatedSizes(state), status = root.querySelector('#piles-status');
    status.dataset.repeated = repeats.length > 0;
    status.textContent = !total ? copy.empty : repeats.length ? repeats.map(([size, count]) => copy.repeat(size, count)).join(language === 'ja' ? '、' : '; ') : copy.clear;
    if (total >= MAX_COINS) status.textContent += ' ' + copy.limit;
}

function apply(next, animate = false) {
    if (next === state) return;
    history.push(state);
    state = next;
    render(animate);
}

root.querySelector('#piles-step').addEventListener('click', () => apply(move(state), true));
root.querySelector('#piles-undo').addEventListener('click', () => {
    if (!history.length) return;
    state = history.pop();
    render();
});
root.querySelector('#piles-reset').addEventListener('click', () => {
    state = initial;
    history = [];
    render();
});
root.querySelector('#piles-random').addEventListener('click', () => {
    let next = randomState();
    for (let attempt = 0; attempt < 8 && JSON.stringify(next.slots) === JSON.stringify(state.slots); attempt++) next = randomState();
    if (JSON.stringify(next.slots) === JSON.stringify(state.slots)) next = createState([state.slots[0] === 5 ? 6 : 5, 3, 1, 4, 2]);
    initial = next;
    state = next;
    history = [];
    render();
});
root.querySelector('#piles-language').addEventListener('change', event => {
    language = event.target.value;
    render();
});
board.addEventListener('click', event => {
    const button = event.target.closest('button[data-delta]');
    if (!button || button.disabled) return;
    const index = Number(button.dataset.slot), delta = Number(button.dataset.delta);
    apply(editPile(state, index, delta));
    const slot = board.children[Math.min(index, state.slots.length - 1)];
    const preferred = slot.querySelector(`button[data-delta="${delta}"]`);
    const target = preferred.disabled ? slot.querySelector(`button[data-delta="${-delta}"]`) : preferred;
    if (!target.disabled) target.focus({ preventScroll: true });
});
board.addEventListener('keydown', event => {
    const button = event.target.closest('button[data-delta]');
    if (!button) return;
    const index = Number(button.dataset.slot), delta = button.dataset.delta;
    let target;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        for (let i = index + direction; i >= 0 && i < state.slots.length; i += direction) {
            const candidate = board.children[i].querySelector(`[data-delta="${delta}"]`);
            if (!candidate.disabled) { target = candidate; break; }
        }
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        target = button.parentElement.querySelector(`[data-delta="${event.key === 'ArrowDown' ? -1 : 1}"]`);
    } else if (event.key === 'Home' || event.key === 'End') {
        const buttons = [...board.querySelectorAll(`[data-delta="${delta}"]:not(:disabled)`)];
        target = event.key === 'Home' ? buttons[0] : buttons.at(-1);
    } else return;
    event.preventDefault();
    if (target && !target.disabled) target.focus();
});

render();
root.hidden = false;
