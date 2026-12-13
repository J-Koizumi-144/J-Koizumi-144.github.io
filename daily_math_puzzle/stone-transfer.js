import { randomGraph, createState, adjacent, winner, hasMove, tapBox, cancelSelection, undoMove, resetState } from './stone-transfer-game.mjs';

const root = document.getElementById('stone-transfer');
const board = root.querySelector('.transfer-board');
const languageControl = root.querySelector('#transfer-language');
const sizeControl = root.querySelector('#transfer-size');
const totalControl = root.querySelector('#transfer-total');
const undoButton = root.querySelector('#transfer-undo');
const resetButton = root.querySelector('#transfer-reset');
const message = root.querySelector('#transfer-message');
const copy = {
    en: {
        language: '言語', boxes: 'Boxes', total: 'Stones', moves: 'Moves',
        instruction: 'Tap two linked boxes; if equal, tap the receiving box again.',
        undo: 'Undo', reset: 'Reset', random: 'Randomize',
        idle: 'Choose a box.', neighbor: 'Choose a linked box.',
        notLinked: 'Not linked. Choose a box linked to this one.',
        chooseReceiver: 'Equal counts. Tap the receiving box.',
        empty: 'An empty box cannot receive stones.', undone: 'Move undone.',
        moved: 'Moved {amount} stones.', complete: 'All stones are in one box.',
        blocked: 'No moves remain. Undo or reset.',
        board: 'Connected boxes', node: 'Box {id}: {count} stones.',
        neighbors: 'Linked to boxes {ids}.', receive: 'Tap to receive the stones.',
        selected: 'Selected.', all: 'All stones gathered here.',
    },
    ja: {
        language: 'Language', boxes: '箱', total: '石の総数', moves: '手数',
        instruction: '線でつながる2箱をタップ。同数なら移し先をもう一度タップ。',
        undo: '1手戻す', reset: 'リセット', random: 'ランダム生成',
        idle: '箱を選んでください。', neighbor: '線でつながる箱を選んでください。',
        notLinked: '線でつながっていません。この箱の隣を選んでください。',
        chooseReceiver: '同数です。移し先の箱をタップしてください。',
        empty: '空箱へは石を移せません。', undone: '1手戻しました。',
        moved: '石を{amount}個移しました。', complete: 'すべての石が1箱に集まりました。',
        blocked: '動かせる組がありません。戻すかリセットできます。',
        board: '線でつながった箱', node: '箱{id}：石{count}個。',
        neighbors: '箱{ids}とつながっています。', receive: 'タップすると石を受け取ります。',
        selected: '選択中。', all: 'すべての石が集まっています。',
    },
};
let language = 'en';
let state = createState(randomGraph(Number(sizeControl.value), Number(totalControl.value)));
let boxButtons = [];
let edgeLines = [];
const ns = 'http://www.w3.org/2000/svg';
const words = (key, args = {}) => Object.entries(args).reduce((text, [name, value]) => text.replaceAll('{' + name + '}', String(value)), copy[language][key]);

function buildBoard() {
    board.replaceChildren();
    const links = document.createElementNS(ns, 'svg');
    links.setAttribute('class', 'transfer-links');
    links.setAttribute('viewBox', '0 0 1000 1000');
    links.setAttribute('preserveAspectRatio', 'none');
    links.setAttribute('aria-hidden', 'true');
    edgeLines = state.edges.map(([a, b]) => {
        const line = document.createElementNS(ns, 'line');
        for (const [key, value] of Object.entries({ x1: state.nodes[a].x * 1000, y1: state.nodes[a].y * 1000, x2: state.nodes[b].x * 1000, y2: state.nodes[b].y * 1000 })) line.setAttribute(key, String(value));
        line.dataset.a = a; line.dataset.b = b;
        links.append(line);
        return line;
    });
    board.append(links);
    board.dataset.rows = state.rows;
    boxButtons = state.nodes.map((node, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'transfer-box';
        button.dataset.index = index;
        button.style.left = node.x * 100 + '%';
        button.style.top = node.y * 100 + '%';
        button.addEventListener('click', () => { state = tapBox(state, index); render(); });
        button.addEventListener('keydown', event => navigate(event, index));
        board.append(button);
        return button;
    });
}

function navigate(event, index) {
    if (event.key === 'Escape') {
        event.preventDefault(); state = cancelSelection(state); render(); return;
    }
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    const origin = state.nodes[index];
    const options = state.nodes.map((node, i) => {
        const dx = node.x - origin.x, dy = node.y - origin.y;
        const forward = dx * direction[0] + dy * direction[1];
        const sideways = Math.abs(dx * direction[1] - dy * direction[0]);
        return { i, forward, score: Math.hypot(dx, dy) + sideways * 2 };
    }).filter(candidate => candidate.i !== index && candidate.forward > 0.02).sort((a, b) => a.score - b.score);
    if (options.length) boxButtons[options[0].i].focus();
}

function render() {
    const completed = winner(state);
    root.lang = language;
    root.dataset.phase = completed !== -1 ? 'complete' : !hasMove(state) ? 'blocked' : state.selected.length === 2 ? 'choose-receiver' : state.selected.length ? 'selected' : 'ready';
    root.dataset.moves = state.history.length;
    root.querySelectorAll('[data-copy]').forEach(element => { element.textContent = words(element.dataset.copy); });
    root.querySelector('#transfer-move-count').textContent = state.history.length;
    root.querySelector('#transfer-stone-count').textContent = state.total;
    board.setAttribute('aria-label', words('board'));
    for (const [index, button] of boxButtons.entries()) {
        const selected = state.selected.includes(index);
        const neighbor = state.selected.length === 1 && adjacent(state.edges, state.selected[0], index) && state.counts[index] > 0;
        button.textContent = state.counts[index];
        button.dataset.count = state.counts[index];
        button.classList.toggle('is-empty', state.counts[index] === 0);
        button.classList.toggle('is-neighbor', neighbor);
        button.classList.toggle('is-choice', selected && state.selected.length === 2);
        button.classList.toggle('is-complete', completed === index);
        button.setAttribute('aria-pressed', String(selected));
        button.setAttribute('aria-disabled', String(state.counts[index] === 0 || completed !== -1));
        const neighbors = state.edges.flatMap(([a, b]) => a === index ? [b + 1] : b === index ? [a + 1] : []);
        button.setAttribute('aria-label', [
            words('node', { id: index + 1, count: state.counts[index] }),
            words('neighbors', { ids: neighbors.join(', ') }),
            selected ? words(state.selected.length === 2 ? 'receive' : 'selected') : '',
            completed === index ? words('all') : '',
        ].filter(Boolean).join(' '));
    }
    for (const line of edgeLines) {
        const a = Number(line.dataset.a), b = Number(line.dataset.b);
        line.classList.toggle('is-available', state.selected.length === 1 && state.selected.some(i => i === a || i === b) && state.counts[a] > 0 && state.counts[b] > 0);
        line.classList.toggle('is-pending', state.selected.length === 2 && state.selected.includes(a) && state.selected.includes(b));
    }
    undoButton.disabled = !state.history.length;
    resetButton.disabled = !state.history.length && !state.selected.length;
    const key = completed !== -1 ? 'complete' : !hasMove(state) ? 'blocked' : state.notice || 'idle';
    message.dataset.state = completed !== -1 ? 'complete' : !hasMove(state) ? 'blocked' : 'active';
    message.textContent = words(key, { amount: state.lastTransfer?.amount ?? 0 });
}

function randomize() {
    state = createState(randomGraph(Number(sizeControl.value), Number(totalControl.value)));
    buildBoard(); render();
}
languageControl.addEventListener('change', () => { language = languageControl.value; render(); });
sizeControl.addEventListener('change', randomize);
totalControl.addEventListener('change', randomize);
root.querySelector('#transfer-random').addEventListener('click', randomize);
undoButton.addEventListener('click', () => { state = undoMove(state); render(); });
resetButton.addEventListener('click', () => { state = resetState(state); render(); });
root.addEventListener('keydown', event => {
    if (event.key === 'Escape') { state = cancelSelection(state); render(); }
});
buildBoard(); render(); root.hidden = false;
