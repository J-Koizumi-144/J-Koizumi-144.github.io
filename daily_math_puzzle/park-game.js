import { PARKS, HANAKO_DELAY_MS, MOVE_DURATION_MS, newGame, legalMoves, play, chooseHanakoMove, randomParkIndex } from './park-game.mjs';

const root = document.getElementById('park-game');
const board = root.querySelector('.park-board');
const roads = root.querySelector('.park-roads');
const ball = root.querySelector('.park-ball');
const status = root.querySelector('.park-status');
const language = root.querySelector('#park-language');
const undo = root.querySelector('#park-undo');
const reset = root.querySelector('#park-reset');
const shuffle = root.querySelector('#park-shuffle');
const SVG_NS = 'http://www.w3.org/2000/svg';
let parkIndex = 0;
let state = newGame();
let history = [];
let busy = false;
let phase = 'idle';
let revision = 0;
let replyTimer = null;
let finishTimer = null;
let focusIndex = 0;
let nodes = [];
const copy = {
    en: {
        language: '言語', shuffle: 'New park', undo: 'Undo', reset: 'Reset',
        identity: 'You: Taro', park: 'Park', clearings: 'clearings', visited: 'visited',
        start: 'Choose the starting clearing.',
        taro: 'Your turn. Choose a connected clearing.',
        waiting: 'Hanako is choosing…', moving: 'Hanako is moving…',
        won: 'You win. Hanako has no moves.', lost: 'Hanako wins. You have no moves.',
        movingTaro: 'Moving…', board: 'Park', clearing: 'Clearing', available: 'available',
        used: 'already visited', current: 'ball is here', unavailable: 'not connected to the ball',
        undoHelp: 'Return to just before your last action, including Hanako’s reply.',
    },
    ja: {
        language: 'Language', shuffle: '別の公園', undo: '1手戻す', reset: 'リセット',
        identity: 'あなた：太郎', park: '公園', clearings: '個の広場', visited: '訪問済み',
        start: '最初にボールを置く広場を選んでください．',
        taro: 'あなたの番です．隣の広場を選んでください．',
        waiting: '花子が考えています…', moving: '花子が動かしています…',
        won: 'あなたの勝ちです．花子は動けません．', lost: '花子の勝ちです．あなたは動けません．',
        movingTaro: '移動中…', board: '公園', clearing: '広場', available: '移動できます',
        used: '訪問済み', current: 'ボールのある広場', unavailable: 'ボールのある広場とつながっていません',
        undoHelp: '花子の応手も取り消し，あなたの最後の操作の直前へ戻ります．',
    },
};
const text = () => copy[language.value];
const park = () => PARKS[parkIndex];

function drawPark() {
    roads.replaceChildren();
    for (const [a, b] of park().edges) {
        const group = document.createElementNS(SVG_NS, 'g');
        group.classList.add('park-road');
        group.dataset.ends = a + ',' + b;
        for (const className of ['park-road-edge', 'park-road-fill']) {
            const line = document.createElementNS(SVG_NS, 'line');
            line.setAttribute('x1', park().points[a][0]);
            line.setAttribute('y1', park().points[a][1]);
            line.setAttribute('x2', park().points[b][0]);
            line.setAttribute('y2', park().points[b][1]);
            line.classList.add(className);
            group.append(line);
        }
        roads.append(group);
    }
    for (const node of nodes) node.remove();
    nodes = park().points.map(([x, y], index) => {
        const node = document.createElement('button');
        node.type = 'button';
        node.className = 'park-clearing';
        node.dataset.node = index;
        node.style.left = x / 6 + '%';
        node.style.top = y / 5.2 + '%';
        const label = document.createElement('span');
        label.className = 'park-node-label';
        label.setAttribute('aria-hidden', 'true');
        node.append(label);
        node.addEventListener('click', () => humanMove(index));
        node.addEventListener('focus', () => {
            focusIndex = index;
            nodes.forEach((item, i) => { item.tabIndex = i === index ? 0 : -1; });
        });
        node.addEventListener('keydown', event => moveFocus(event, index));
        board.append(node);
        return node;
    });
}

function render(animate = false) {
    const words = text();
    root.lang = language.value;
    for (const element of root.querySelectorAll('[data-copy]')) {
        element.textContent = words[element.dataset.copy];
    }
    root.querySelector('[data-copy="language"]').lang = language.value === 'en' ? 'ja' : 'en';
    language.setAttribute('aria-label', language.value === 'en' ? 'Language' : '言語');
    root.querySelector('.park-name').textContent = words.park + ' ' + (parkIndex + 1) + ' / ' + PARKS.length;
    root.querySelector('.park-count').textContent = state.path.length + ' / ' + park().points.length + ' ' + words.visited;
    board.setAttribute('aria-label', words.board + ', ' + park().points.length + ' ' + words.clearings);
    board.dataset.park = parkIndex;
    board.dataset.turn = state.turn;
    board.dataset.phase = phase;
    board.dataset.busy = busy;
    board.setAttribute('aria-busy', String(busy));
    const allowed = new Set(!busy && ['start', 'taro'].includes(state.turn) ? legalMoves(park(), state) : []);
    const current = state.path.at(-1);
    const visited = new Set(state.path);
    nodes.forEach((node, index) => {
        const isCurrent = index === current;
        const used = visited.has(index);
        node.dataset.current = isCurrent;
        node.dataset.visited = used;
        node.classList.toggle('is-legal', allowed.has(index));
        node.setAttribute('aria-disabled', String(!allowed.has(index)));
        node.setAttribute('aria-pressed', String(isCurrent));
        const description = isCurrent ? words.current : used ? words.used :
            allowed.has(index) ? words.available : busy ? words.waiting : words.unavailable;
        node.setAttribute('aria-label', words.clearing + ' ' + (index + 1) + ', ' + description);
        node.querySelector('.park-node-label').textContent = used && !isCurrent ? '×' : index + 1;
        node.tabIndex = index === focusIndex ? 0 : -1;
    });
    for (const road of roads.children) {
        const [a, b] = road.dataset.ends.split(',').map(Number);
        road.dataset.traversed = state.path.some((node, i) => i > 0 &&
            ((node === a && state.path[i - 1] === b) || (node === b && state.path[i - 1] === a)));
    }
    ball.style.transition = animate ? '' : 'none';
    ball.hidden = current === undefined;
    if (current !== undefined) {
        ball.style.left = park().points[current][0] / 6 + '%';
        ball.style.top = park().points[current][1] / 5.2 + '%';
    }
    status.dataset.result = busy ? '' : state.winner || '';
    status.textContent = busy ? words[phase === 'waiting' ? 'waiting' : phase === 'hanako-moving' ? 'moving' : 'movingTaro']
        : state.turn === 'over' ? words[state.winner === 'taro' ? 'won' : 'lost'] : words[state.turn];
    undo.disabled = busy || history.length === 0;
    undo.title = words.undoHelp;
    reset.disabled = busy || state.path.length === 0;
    shuffle.disabled = busy;
    language.disabled = busy;
}

function cancelPending() {
    revision += 1;
    clearTimeout(replyTimer);
    clearTimeout(finishTimer);
    replyTimer = null;
    finishTimer = null;
    busy = false;
    phase = 'idle';
}

function finishMovement(token) {
    if (token !== revision) return;
    busy = false;
    phase = 'idle';
    finishTimer = null;
    render();
}

function humanMove(target) {
    if (busy || !['start', 'taro'].includes(state.turn)) return;
    const next = play(park(), state, target);
    if (!next) return;
    history.push(state);
    state = next;
    busy = true;
    const token = ++revision;
    phase = state.turn === 'over' ? 'taro-moving' : 'waiting';
    render(true);
    if (state.turn === 'over') {
        finishTimer = setTimeout(() => finishMovement(token), MOVE_DURATION_MS);
        return;
    }
    replyTimer = setTimeout(() => {
        if (token !== revision) return;
        replyTimer = null;
        const choice = chooseHanakoMove(park(), state);
        if (choice === null) return;
        state = play(park(), state, choice);
        phase = 'hanako-moving';
        render(true);
        finishTimer = setTimeout(() => finishMovement(token), MOVE_DURATION_MS);
    }, HANAKO_DELAY_MS);
}

function moveFocus(event, index) {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!directions[event.key]) return;
    event.preventDefault();
    if (busy) return;
    const [dx, dy] = directions[event.key];
    const [x, y] = park().points[index];
    const candidates = park().points.map(([nx, ny], i) => {
        const along = (nx - x) * dx + (ny - y) * dy;
        const across = Math.abs((nx - x) * dy - (ny - y) * dx);
        return { index: i, along, score: Math.hypot(nx - x, ny - y) + across * 2 };
    }).filter(item => item.along > 1).sort((a, b) => a.score - b.score);
    if (candidates.length) nodes[candidates[0].index].focus();
}

undo.addEventListener('click', () => {
    if (busy || !history.length) return;
    cancelPending();
    state = history.pop();
    focusIndex = state.path.at(-1) ?? 0;
    render();
});
reset.addEventListener('click', () => {
    if (busy) return;
    cancelPending();
    state = newGame();
    history = [];
    focusIndex = 0;
    render();
});
shuffle.addEventListener('click', () => {
    if (busy) return;
    cancelPending();
    parkIndex = randomParkIndex(parkIndex);
    state = newGame();
    history = [];
    focusIndex = 0;
    drawPark();
    render();
});
language.addEventListener('change', () => render());
drawPark();
render();
root.hidden = false;
