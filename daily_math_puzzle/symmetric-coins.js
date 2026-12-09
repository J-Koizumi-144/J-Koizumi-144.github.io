import { COIN_COUNTS, createRandomGame, isSymmetric, canFlip, flipPair, undoMove, resetGame } from './symmetric-coins-game.mjs';

const root = document.querySelector('#symmetric-coins');
const el = name => root.querySelector(`#coins-${name}`);
const copy = {
    en: {
        count: 'Coins', language: '言語', moves: 'Moves', flip: 'Flip selected pair',
        undo: 'Undo', reset: 'Reset', random: 'Random arrangement',
        board: 'Row of coins', faces: ['H', 'T'],
        instruction: 'Select two coins, then flip the pair.',
        choose: 'Select a pair.', next: 'Select an adjacent coin with the same face.',
        selected: 'Pair selected.', adjacent: 'Choose adjacent coins.', same: 'Choose coins with the same face.',
        complete: 'Symmetric!', already: 'Already symmetric.', coin: (i, face) => `Coin ${i}: ${face === 0 ? 'heads' : 'tails'}`,
    },
    ja: {
        count: '枚数', language: 'Language', moves: '手数', flip: '選んだ2枚を裏返す',
        undo: '1手戻す', reset: 'リセット', random: 'ランダム配置',
        board: 'コインの列', faces: ['表', '裏'],
        instruction: '2枚を選び，ボタンで裏返します．',
        choose: '2枚を選んでください．', next: '隣の同じ面のコインを選んでください．',
        selected: '2枚を選択中．', adjacent: '隣り合う2枚を選んでください．', same: '同じ面の2枚を選んでください．',
        complete: '左右対称になりました！', already: 'すでに左右対称です．', coin: (i, face) => `コイン${i}：${face === 0 ? '表' : '裏'}`,
    },
};
let state = createRandomGame(), language = 'en', selected = [], notice = '', focusedCoin = 0;

function render() {
    const t = copy[language];
    root.lang = language;
    for (const node of root.querySelectorAll('[data-copy]')) node.textContent = t[node.dataset.copy];
    el('instruction').textContent = t.instruction;
    el('moves').textContent = String(state.history.length);
    el('count').value = String(state.coins.length);
    el('language').value = language;
    el('board').style.setProperty('--count', state.coins.length);
    el('board').dataset.count = state.coins.length;
    el('board').setAttribute('aria-label', t.board);
    if (el('board').children.length !== state.coins.length) {
        el('board').replaceChildren(...state.coins.map((_, i) => {
            const button = document.createElement('button');
            button.type = 'button'; button.className = 'coin'; button.dataset.coin = i;
            const face = document.createElement('span'); face.className = 'coin-face'; face.setAttribute('aria-hidden', 'true');
            const position = document.createElement('span'); position.className = 'coin-position'; position.setAttribute('aria-hidden', 'true'); position.textContent = i + 1;
            button.append(face, position); return button;
        }));
    }
    for (const [i, button] of [...el('board').children].entries()) {
        button.dataset.face = state.coins[i];
        button.setAttribute('aria-label', t.coin(i + 1, state.coins[i]));
        button.setAttribute('aria-pressed', String(selected.includes(i)));
        button.querySelector('.coin-face').textContent = t.faces[state.coins[i]];
        button.tabIndex = i === focusedCoin ? 0 : -1;
    }
    el('flip').disabled = selected.length !== 2;
    el('undo').disabled = !state.history.length;
    el('reset').disabled = !state.history.length;
    const symmetric = isSymmetric(state.coins);
    let message = symmetric ? (state.history.length ? 'complete' : 'already') : 'choose';
    if (selected.length) message = selected.length === 1 ? 'next' : 'selected';
    if (notice) message = notice;
    el('status').textContent = t[message];
    el('status').dataset.state = notice ? 'invalid' : (symmetric && !selected.length ? 'complete' : '');
    el('board').dataset.symmetric = String(symmetric);
}

function change(nextState) { state = nextState; selected = []; notice = ''; render(); }
function selectCoin(index) {
    focusedCoin = index;
    notice = '';
    if (selected.includes(index)) selected = selected.filter(i => i !== index);
    else if (!selected.length || selected.length === 2) selected = [index];
    else if (Math.abs(selected[0] - index) !== 1) notice = 'adjacent';
    else if (!canFlip(state.coins, Math.min(selected[0], index))) notice = 'same';
    else selected.push(index);
    render();
}

el('board').addEventListener('click', event => {
    const button = event.target.closest('[data-coin]');
    if (button) selectCoin(Number(button.dataset.coin));
});
el('board').addEventListener('keydown', event => {
    const index = Number(event.target.closest('[data-coin]')?.dataset.coin);
    if (!Number.isInteger(index)) return;
    let next = index;
    if (event.key === 'ArrowRight') next = Math.min(index + 1, state.coins.length - 1);
    else if (event.key === 'ArrowLeft') next = Math.max(index - 1, 0);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = state.coins.length - 1;
    else if (event.key === 'Escape') { selected = []; notice = ''; render(); return; }
    else return;
    event.preventDefault(); focusedCoin = next; render(); el('board').children[next].focus();
});
el('language').addEventListener('change', () => { language = el('language').value; render(); });
el('count').addEventListener('change', () => {
    const count = Number(el('count').value);
    if (!COIN_COUNTS.includes(count)) { render(); return; }
    focusedCoin = 0; change(createRandomGame(count));
});
el('random').addEventListener('click', () => change(createRandomGame(state.coins.length)));
el('flip').addEventListener('click', () => {
    if (selected.length !== 2) return;
    focusedCoin = Math.min(...selected); change(flipPair(state, focusedCoin)); el('board').children[focusedCoin].focus();
});
el('undo').addEventListener('click', () => { change(undoMove(state)); if (el('undo').disabled) el('board').children[focusedCoin].focus(); });
el('reset').addEventListener('click', () => { change(resetGame(state)); el('board').children[focusedCoin].focus(); });
render(); root.hidden = false;
