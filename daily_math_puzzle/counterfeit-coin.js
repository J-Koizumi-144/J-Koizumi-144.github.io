import { CoinRound, MIN_COINS, MAX_COINS, sideFor } from './counterfeit-coin-model.mjs';

const labels = {
    en: {
        language: '言語', coins: 'Coins', newGame: 'New game', mode: 'Weighing mode',
        free: 'Weigh as you go', plan: 'Plan first (puzzle)', left: 'Left', right: 'Right',
        board: 'Coins in order', coin: i => `Coin ${i}`, perPan: 'Per pan',
        undo: 'Undo', weigh: 'Weigh', add: 'Add to plan', run: 'Weigh all',
        guess: 'Make a guess', back: 'Go back', confirm: 'Confirm', submit: i => `Choose coin ${i}`,
        replay: 'Reuse plan', again: 'Play again', count: 'Weighings', planned: 'Planned',
        best: 'Personal best', record: 'Weighing history', queue: 'Planned weighings',
        outcome: 'Result', turn: i => `Weighing ${i}`, pending: 'Planned',
        result: { left: 'Left heavier', right: 'Right heavier', level: 'Balanced' },
        side: { left: 'Left pan', right: 'Right pan', pick: 'Your choice', reveal: 'Counterfeit', miss: 'Incorrect guess' },
        tag: { left: 'L', right: 'R', pick: '?', reveal: '✓', miss: '×' },
        chooseLeft: 'Tap the first coin for the left pan or drag over a group.',
        chooseRight: n => n === 1 ? 'Tap a coin for the right pan.' : `Tap the first of ${n} coins for the right pan.`,
        ready: 'Weigh these coins or tap to start a new selection.',
        readyPlan: 'Add this pair to your plan or weigh all pairs now.',
        planning: 'Select the next pair or weigh the whole plan.',
        next: 'Choose another pair or make a guess.',
        review: i => `Reviewing weighing ${i}.`,
        guessing: 'Which coin is heavier? Tap it to select it.',
        picked: i => `Coin ${i} selected. Confirm or choose a different coin.`,
        correct: i => `Correct! Coin ${i} was the counterfeit.`,
        incorrect: i => `Not quite. Coin ${i} was the counterfeit.`,
        single: 'Only one coin fits these results.', many: 'Several coins fit these results. No record.',
        all: 'This plan distinguishes every coin.', some: 'This plan leaves some coins indistinguishable. No record.',
        invalid: 'Choose a coin in the row.', edge: 'This group would extend past the last coin.',
        space: 'Leave room for another group of the same size.',
        length: 'Use the same number of coins on each pan.', overlap: 'A coin cannot be on both pans.',
        value: n => String(n),
    },
    ja: {
        language: 'Language', coins: '硬貨', newGame: 'やり直す', mode: '量り方',
        free: '1回ずつ量る', plan: '先に計画（本問）', left: '左皿', right: '右皿',
        board: '硬貨の列', coin: i => `${i}番の硬貨`, perPan: '片皿の枚数',
        undo: '戻す', weigh: '量る', add: '計画に追加', run: 'まとめて量る',
        guess: '偽物を選ぶ', back: '選択をやめる', confirm: '決定', submit: i => `${i}番で決定`,
        replay: '計画を引き継ぐ', again: 'もう一度', count: '量った回数', planned: '計画した回数',
        best: '自己ベスト', record: '計量の履歴', queue: '量る予定の組', outcome: '結果',
        turn: i => `${i}回目`, pending: '未計量',
        result: { left: '左が重い', right: '右が重い', level: 'つり合う' },
        side: { left: '左皿', right: '右皿', pick: '選択中', reveal: '偽物', miss: '不正解' },
        tag: { left: '左', right: '右', pick: '?', reveal: '✓', miss: '×' },
        chooseLeft: '左皿の先頭をタップするか、範囲をドラッグしてください。',
        chooseRight: n => n === 1 ? '右皿に載せる硬貨を選んでください。' : `右皿に載せる${n}枚の先頭をタップしてください。`,
        ready: 'この組で量るか、硬貨を選び直してください。',
        readyPlan: '計画に追加するか、この組も含めてまとめて量ってください。',
        planning: '次の組を選ぶか、まとめて量ってください。',
        next: '次の組か、偽物を選んでください。',
        review: i => `${i}回目を表示中。`,
        guessing: '偽物だと思う硬貨を1枚選んでください。',
        picked: i => `${i}番を選択中です。決定するまで選び直せます。`,
        correct: i => `正解！ 偽物は${i}番です。`, incorrect: i => `残念！ 偽物は${i}番でした。`,
        single: '今回の結果で1枚に絞れました。', many: '今回の結果では1枚に絞れないので、記録には残りません。',
        all: 'この計画なら、どの硬貨が偽物でも特定できます。', some: '見分けられない組があるので、記録には残りません。',
        invalid: '列の中の硬貨を選んでください。', edge: '列の最後を越えてしまいます。',
        space: 'もう一方の皿に同じ枚数を載せられるように選んでください。',
        length: '左右の皿に同じ枚数を載せてください。', overlap: '同じ硬貨を両方の皿には載せられません。',
        value: n => `${n}回`,
    },
};

const app = document.getElementById('counterfeit-coin');
const el = key => document.getElementById('cc-' + key);
const board = el('coins');
const records = el('records');
const buttons = () => [...board.children];
let game = new CoinRound();
let t = labels.en;
let activeCoin = 1;
let error = null;
let review = null;
let drag = null;
let columns = 1;
const memory = new Map();

function storageKey() {
    return `coin-balance.v1.${game.mode}.${game.size}`;
}

function readBest() {
    const key = storageKey();
    let value = memory.get(key);
    try { value ??= Number(localStorage.getItem(key)); } catch { /* Storage can be unavailable on file URLs. */ }
    return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function recordBest() {
    if (!game.verdict.correct || !game.verdict.conclusive) return;
    const best = Math.min(readBest() ?? Infinity, game.rows.length);
    memory.set(storageKey(), best);
    try { localStorage.setItem(storageKey(), String(best)); } catch { /* Keep the session record. */ }
}

function options(select, min, max, current) {
    select.replaceChildren();
    for (let i = min; i <= max; i++) select.add(new Option(String(i), String(i)));
    select.value = String(current);
}

function layout() {
    const max = Math.max(1, Math.min(12, Math.floor(board.clientWidth / 41)));
    columns = Math.ceil(game.size / Math.ceil(game.size / max));
    board.style.setProperty('--columns', columns);
}

function setupBoard() {
    options(el('width'), 1, Math.floor(game.size / 2), game.draft.width);
    board.replaceChildren();
    for (let i = 1; i <= game.size; i++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cc-coin';
        button.dataset.coin = i;
        const number = document.createElement('span');
        number.textContent = i;
        button.append(number);
        board.append(button);
    }
    layout();
}

function start(round) {
    game = round;
    activeCoin = 1;
    review = null;
    error = null;
    drag = null;
    setupBoard();
    render(true);
}

function panRange(first, count) {
    if (first == null) return '–';
    return count === 1 ? String(first) : `${first}–${first + count - 1}`;
}

function drawStack(side, count) {
    const stack = el('stack-' + side);
    if (stack.childElementCount === count) return;
    stack.replaceChildren();
    const piles = Math.min(3, Math.ceil(count / 4));
    for (let i = 0; i < count; ++i) {
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#cc-disc');
        use.setAttribute('x', ((i % piles) - (piles - 1) / 2) * 36);
        use.setAttribute('y', 64 - Math.floor(i / piles) * 6.5);
        stack.append(use);
    }
}

function displayedIndex() {
    if (review !== null) return review;
    if (game.phase === 'select' && (game.planning || game.draft.left !== null)) return null;
    return game.rows.length ? game.rows.length - 1 : null;
}

function paint(dragPreview) {
    const index = dragPreview ? null : displayedIndex();
    const row = dragPreview ?? (index !== null ? game.rows[index] : game.phase === 'select' ? game.draft : {});
    for (const side of ['left', 'right']) {
        el(side).textContent = panRange(row[side], row.width);
        drawStack(side, row[side] == null ? 0 : row.width);
    }
    if (row.result !== 'level') {
        for (const animation of el('scale').getAnimations({ subtree: true })) {
            if (animation.id === 'cc-settle') animation.cancel();
        }
    }
    el('scale').dataset.result = row.result ?? '';
    el('result').textContent = row.result ? t.result[row.result] : t.turn((index ?? game.rows.length) + 1);
    el('result').classList.toggle('cc-measured', !!row.result);
    for (const button of buttons()) {
        const i = Number(button.dataset.coin);
        let mark = '';
        if (game.phase === 'done') {
            if (i === game.verdict.heavy) mark = 'reveal';
            else if (game.pick === i) mark = 'miss';
        } else if (game.phase === 'guess') {
            if (i === game.pick) mark = 'pick';
        } else {
            const pan = sideFor(row, i);
            if (pan !== 'level') mark = pan;
        }
        button.disabled = game.phase === 'done';
        button.tabIndex = activeCoin === i ? 0 : -1;
        button.dataset.mark = mark;
        button.dataset.tag = t.tag[mark] ?? '';
        button.setAttribute('aria-label', t.coin(i) + (mark ? ', ' + t.side[mark] : ''));
        button.setAttribute('aria-pressed', String(!!mark));
    }
}

function settleLevel() {
    if (el('scale').dataset.result !== 'level' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const swings = [0, -2.6, 1.7, -.6, 0];
    const options = { id: 'cc-settle', duration: 580, easing: 'ease-in-out' };
    app.querySelector('.cc-beam').animate(swings.map(a => ({ transform: 'rotate(' + a + 'deg)' })), options);
    for (const sign of [-1, 1]) {
        const pan = app.querySelector(sign === -1 ? '.cc-pan-left' : '.cc-pan-right');
        pan.animate(swings.map(a => ({ transform: 'translateY(' + (sign * 159 * Math.sin(a * Math.PI / 180)) + 'px)' })), options);
    }
}

function status() {
    const node = el('status');
    node.dataset.kind = error ? 'error' : game.phase;
    if (error) { node.textContent = t[error]; return; }
    if (game.phase === 'done') {
        const { correct, conclusive, heavy } = game.verdict;
        const verdict = document.createElement('strong');
        verdict.textContent = (correct ? t.correct : t.incorrect)(heavy);
        if (!correct) verdict.className = 'cc-missed';
        const note = game.mode === 'plan' ? (conclusive ? t.all : t.some) : (conclusive ? t.single : t.many);
        node.replaceChildren(verdict, note);
        return;
    }
    const index = displayedIndex();
    const row = index === null ? null : game.rows[index];
    const result = row?.result ? t.turn(index + 1) + ' · ' + t.result[row.result] + '. ' : '';
    let message;
    if (game.phase === 'guess') message = game.pick ? t.picked(game.pick) : t.guessing;
    else if (game.ready) message = game.planning ? t.readyPlan : t.ready;
    else if (game.draft.left !== null) message = t.chooseRight(game.draft.width);
    else if (game.rows.length) message = game.planning ? t.planning : t.next;
    else message = t.chooseLeft;
    const spoken = document.createElement('span');
    spoken.className = 'cc-spoken';
    spoken.textContent = result;
    node.replaceChildren(spoken, review !== null ? t.review(review + 1) + ' ' + message : message);
}

function logRow(row, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cc-line';
    button.dataset.index = index;
    const left = panRange(row.left, row.width);
    const right = panRange(row.right, row.width);
    const result = row.result ? t.result[row.result] : t.pending;
    button.setAttribute('aria-label', [t.turn(index + 1), t.left + ' ' + left, t.right + ' ' + right, result].join(', '));
    for (const [value, css] of [[index + 1, ''], [left, 'cc-left'], ['', 'cc-strip'], [right, 'cc-right'], [result, '']]) {
        const span = document.createElement('span');
        span.className = css;
        span.textContent = value;
        if (css === 'cc-strip') {
            for (let i = 1; i <= game.size; i++) {
                const bar = document.createElement('i');
                bar.className = 'cc-' + sideFor(row, i);
                span.append(bar);
            }
        }
        button.append(span);
    }
    button.setAttribute('aria-pressed', 'false');
    return button;
}

function renderLog(rebuild) {
    if (rebuild) records.replaceChildren();
    while (records.childElementCount > game.rows.length) records.firstElementChild.remove();
    while (records.childElementCount < game.rows.length) {
        const i = records.childElementCount;
        records.prepend(logRow(game.rows[i], i));
    }
    el('log').hidden = !game.rows.length;
    const current = displayedIndex();
    records.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    if (current !== null) records.children[game.rows.length - 1 - current].setAttribute('aria-pressed', 'true');
    for (const row of records.children) row.disabled = game.phase === 'select' && game.draft.left !== null;
}

function render(rebuild = false) {
    const select = game.phase === 'select';
    const guessing = game.phase === 'guess';
    const done = game.phase === 'done';
    const plan = game.mode === 'plan';
    const lang = el('language').value;
    t = labels[lang];
    app.lang = lang;
    app.querySelectorAll('[data-text]').forEach(node => { node.textContent = t[node.dataset.text]; });
    el('new').setAttribute('aria-label', t.newGame);
    el('new').title = t.newGame;
    el('language-label').lang = lang === 'ja' ? 'en' : 'ja';
    el('modes').setAttribute('aria-label', t.mode);
    el('free').setAttribute('aria-pressed', String(!plan));
    el('plan').setAttribute('aria-pressed', String(plan));
    board.setAttribute('aria-label', t.board);
    el('width-label').hidden = !select;
    el('width').value = game.draft.width;
    el('undo').hidden = !select;
    el('undo').disabled = !game.canUndo;
    el('commit').hidden = !select;
    el('commit').textContent = plan ? t.add : t.weigh;
    el('commit').disabled = !game.ready;
    el('run').hidden = !game.planning;
    el('run').disabled = !game.canRun;
    el('guess').hidden = !select || plan;
    el('back').hidden = !guessing || plan;
    el('confirm').hidden = !guessing;
    el('confirm').disabled = game.pick === null;
    el('confirm').textContent = game.pick ? t.submit(game.pick) : t.confirm;
    el('again').hidden = !done;
    el('replay').hidden = !done || !plan;
    el('count-label').textContent = game.planning ? t.planned : t.count;
    el('count').textContent = t.value(game.rows.length);
    const best = readBest();
    el('best').textContent = best ? t.value(best) : '–';
    el('last-heading').textContent = t.outcome;
    records.setAttribute('aria-label', game.planning ? t.queue : t.record);
    paint();
    status();
    renderLog(rebuild);
}

function focusCoin(i = activeCoin) {
    activeCoin = i;
    for (const b of buttons()) b.tabIndex = Number(b.dataset.coin) === i ? 0 : -1;
    board.children[i - 1].focus({ preventScroll: true });
}

function selectCoin(first, last = first) {
    if (game.phase === 'done') return;
    review = null;
    error = null;
    activeCoin = last;
    if (game.phase === 'guess') game.choose(last);
    else error = game.select(first, last);
    render();
}

function newGame() {
    start(new CoinRound(Number(el('size').value), game.mode));
}

board.addEventListener('keydown', event => {
    const first = Number(event.target.dataset.coin);
    const goal = { ArrowLeft: first - 1, ArrowRight: first + 1, ArrowUp: first - columns,
        ArrowDown: first + columns, Home: 1, End: game.size }[event.key];
    if (goal === undefined) return;
    event.preventDefault();
    focusCoin(Math.max(1, Math.min(goal, game.size)));
});

board.addEventListener('click', event => {
    const coin = event.target.closest('[data-coin]');
    if (coin) selectCoin(Number(coin.dataset.coin));
});

// Preserve native clicks for taps and keyboard use. Capture only once the
// pointer crosses a coin boundary so a completed drag cannot also select a pan.
board.addEventListener('pointerdown', event => {
    const coin = event.target.closest('[data-coin]');
    if (!event.isPrimary || event.button !== 0 || !coin || game.phase !== 'select') return;
    const first = Number(coin.dataset.coin);
    drag = { first, last: first, id: event.pointerId, moved: false };
});

function coinUnder(event) {
    const coin = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-coin]');
    return coin && board.contains(coin) ? Number(coin.dataset.coin) : null;
}
board.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const last = coinUnder(event);
    if (!last || last === drag.last) return;
    if (!drag.moved) board.setPointerCapture(event.pointerId);
    drag.last = last;
    drag.moved = true;
    const next = game.preview(drag.first, last);
    paint(next.error ? null : next);
});
board.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const { moved, first } = drag;
    drag = null;
    if (!moved) return;
    const last = coinUnder(event);
    if (last) selectCoin(first, last);
    else paint();
});
for (const type of ['pointercancel', 'lostpointercapture']) {
    board.addEventListener(type, event => {
        if (drag?.id !== event.pointerId || (type === 'lostpointercapture' && event.target !== board)) return;
        drag = null;
        paint();
    });
}

records.addEventListener('click', event => {
    const row = event.target.closest('button');
    if (!row || row.disabled) return;
    error = null;
    const index = Number(row.dataset.index);
    review = index === review ? null : index;
    render();
});

el('language').addEventListener('change', () => render(true));
el('size').addEventListener('change', newGame);
for (const mode of ['free', 'plan']) {
    el(mode).addEventListener('click', () => {
        if (game.mode !== mode) start(new CoinRound(game.size, mode));
    });
}
el('new').addEventListener('click', newGame);
el('again').addEventListener('click', () => { newGame(); focusCoin(); });
el('replay').addEventListener('click', () => { start(game.replayPlan()); focusCoin(); });

function update(change, rebuild = false) {
    review = null;
    error = null;
    change();
    render(rebuild);
}

el('width').addEventListener('change', () => update(() => game.setWidth(Number(el('width').value))));
el('undo').addEventListener('click', () => {
    update(() => game.undo());
    if (!game.canUndo) focusCoin();
});
el('commit').addEventListener('click', () => {
    update(() => game.commit());
    settleLevel();
    focusCoin();
});
el('run').addEventListener('click', () => {
    update(() => game.weighPlan(), true);
    settleLevel();
    focusCoin(1);
});
el('guess').addEventListener('click', () => {
    update(() => game.beginGuess());
    focusCoin(1);
});
el('back').addEventListener('click', () => {
    update(() => game.cancelGuess());
    focusCoin();
});
el('confirm').addEventListener('click', () => {
    if (!game.confirm()) return;
    recordBest();
    render();
    el('again').focus({ preventScroll: true });
});

options(el('size'), MIN_COINS, MAX_COINS, game.size);
start(game);
app.hidden = false;
layout();
new ResizeObserver(layout).observe(board);
