import { initialPuzzle, randomPuzzle, crossingPairs, swapStones, undoSwap, resetState } from './stone-strings-game.mjs';

const root = document.getElementById('stone-strings');
const board = root.querySelector('#stone-board');
const lines = root.querySelector('#stone-lines');
const countSelect = root.querySelector('#stone-count');
const languageSelect = root.querySelector('#stone-language');
const swapButton = root.querySelector('#stone-swap');
const undoButton = root.querySelector('#stone-undo');
const resetButton = root.querySelector('#stone-reset');
const markCheckbox = root.querySelector('#stone-mark');
const status = root.querySelector('#stone-status');
const svgNS = 'http://www.w3.org/2000/svg';
let state = initialPuzzle(), selected = [], language = 'en', stoneButtons = [];
const words = {
    en: {stones:'Stones', newPuzzle:'New puzzle', language:'言語', guide:'Select two stones, then press Swap.', swap:'Swap', undo:'Undo', reset:'Reset', mark:'Mark crossings', crossings:n=>`Crossing pairs: ${n}`, swaps:n=>`Swaps: ${n}`, choose:'Choose two stones.', one:n=>`Stone ${n} selected. Choose one more.`, two:(a,b)=>`Stones ${a} and ${b} selected.`, complete:'Complete! No strings cross.', stone:(n,neighbors)=>`Stone ${n}; connected to ${neighbors.join(', ')}`, board:'Stones joined by strings', failure:'Could not create a puzzle. Please try again.'},
    ja: {stones:'石の個数', newPuzzle:'新しい配置', language:'Language', guide:'石を2個選び，「交換」を押します．', swap:'交換', undo:'1手戻す', reset:'リセット', mark:'交差を表示', crossings:n=>`交差する紐の組：${n}`, swaps:n=>`交換回数：${n}`, choose:'石を2個選んでください．', one:n=>`石${n}を選択中．もう1個選んでください．`, two:(a,b)=>`石${a}と石${b}を選択中．`, complete:'完成！紐の交差がなくなりました．', stone:(n,neighbors)=>`石${n}，つながっている石：${neighbors.join('，')}`, board:'紐で結ばれた石の配置', failure:'配置を作れませんでした．もう一度お試しください．'},
};
const rockShapes = [
    'M-37 7 Q-38-4-27-12 Q-17-26-1-24 Q19-26 29-13 Q39-3 36 11 Q33 22 16 24 L-9 26 Q-28 27-37 15Z',
    'M-37 8 Q-32-5-20-17 Q-7-29 8-25 Q22-22 32-9 Q40 2 36 16 Q26 25 7 25 L-18 21 Q-39 19-37 8Z',
    'M-37 9 Q-37-8-21-16 Q-6-25 10-21 Q24-20 34-8 Q42 6 32 19 Q19 29 1 25 L-22 24 Q-37 22-37 9Z',
];
function rockSVG(id) {
    const path = rockShapes[id % rockShapes.length];
    return `<svg class="stone-rock" viewBox="-44 -34 88 68" aria-hidden="true" focusable="false"><defs><clipPath id="stone-clip-${id}"><path d="${path}"/></clipPath></defs><path d="${path}" fill="#c6c6c6"/><g clip-path="url(#stone-clip-${id})"><path d="M-44 10 L-12 3 L22-10 L42-16 L44 35 L-44 35Z" fill="#999"/><path d="M26-8 L18 7 L5 29 L43 30 L44-14Z" fill="#777"/><path d="M-40 10 L-12 3 L22-10 L38-15 M26-8 L18 7 L5 27" fill="none" stroke="#494949" stroke-width="1.8"/></g><path d="${path}" fill="none" stroke="#303030" stroke-width="4.5" stroke-linejoin="round"/><text x="-3" y="-3" text-anchor="middle" fill="#262626" font-family="sans-serif" font-size="24" font-weight="bold">${id + 1}</text></svg><span class="stone-tick" aria-hidden="true">✓</span>`;
}
function buildBoard() {
    for (const button of stoneButtons) button.remove();
    stoneButtons = state.points.map((_, id) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'stone-button'; button.dataset.stoneId = String(id);
        button.innerHTML = rockSVG(id);
        button.addEventListener('click', () => {
            selected = selected.includes(id) ? selected.filter(v => v !== id) : selected.length < 2 ? [...selected, id] : [id];
            render();
        });
        button.addEventListener('keydown', event => {
            if (event.key === 'Escape') { selected = []; render(); return; }
            if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); stoneButtons[event.key === 'Home' ? 0 : stoneButtons.length - 1].focus(); return; }
            const vector = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[event.key];
            if (!vector) return;
            event.preventDefault();
            const here = state.points[state.positions[id]], rect = board.getBoundingClientRect();
            const candidates = stoneButtons.map((_, i) => {
                const p = state.points[state.positions[i]], dx = (p.x - here.x) * rect.width / 1000, dy = (p.y - here.y) * rect.height / 1000;
                return {i, forward:dx * vector[0] + dy * vector[1], score:Math.hypot(dx, dy) + 1.5 * Math.abs(dx * vector[1] - dy * vector[0])};
            }).filter(v => v.forward > 0).sort((a,b) => a.score - b.score);
            if (candidates.length) stoneButtons[candidates[0].i].focus();
        });
        board.append(button); return button;
    });
    board.dataset.points = JSON.stringify(state.points);
    board.dataset.edges = JSON.stringify(state.edges);
}
function render() {
    const copy = words[language], crossings = crossingPairs(state), complete = crossings.length === 0;
    root.lang = language; root.dataset.complete = String(complete); root.dataset.crossings = String(crossings.length);
    root.querySelectorAll('[data-copy]').forEach(el => { el.textContent = copy[el.dataset.copy]; });
    root.querySelector('#stone-crossings').textContent = copy.crossings(crossings.length);
    root.querySelector('#stone-swaps').textContent = copy.swaps(state.history.length);
    board.setAttribute('aria-label', copy.board);
    swapButton.disabled = selected.length !== 2;
    undoButton.disabled = resetButton.disabled = state.history.length === 0;
    status.textContent = selected.length === 2 ? copy.two(selected[0]+1,selected[1]+1) : selected.length === 1 ? copy.one(selected[0]+1) : complete ? copy.complete : copy.choose;
    for (let id = 0; id < stoneButtons.length; id++) {
        const button = stoneButtons[id], p = state.points[state.positions[id]];
        const neighbors = state.edges.filter(e => e.includes(id)).map(e => e[0] === id ? e[1]+1 : e[0]+1).sort((a,b)=>a-b);
        button.style.left = `${p.x / 10}%`; button.style.top = `${p.y / 10}%`; button.dataset.point = String(state.positions[id]);
        button.setAttribute('aria-pressed', String(selected.includes(id)));
        button.setAttribute('aria-label', copy.stone(id+1,neighbors));
    }
    lines.replaceChildren();
    for (const [a,b] of state.edges) {
        const line = document.createElementNS(svgNS, 'line'), p = state.points[state.positions[a]], q = state.points[state.positions[b]];
        for (const [key,value] of Object.entries({x1:p.x,y1:p.y,x2:q.x,y2:q.y})) line.setAttribute(key, value);
        line.setAttribute('class','stone-line'); line.dataset.selected = String(selected.includes(a) || selected.includes(b)); lines.append(line);
    }
    if (markCheckbox.checked) for (const crossing of crossings) {
        const marker = document.createElementNS(svgNS,'ellipse'), rect = board.getBoundingClientRect();
        marker.setAttribute('cx',crossing.x); marker.setAttribute('cy',crossing.y);
        marker.setAttribute('rx',6000/rect.width); marker.setAttribute('ry',6000/rect.height);
        marker.setAttribute('class','stone-crossing'); marker.setAttribute('vector-effect','non-scaling-stroke'); lines.append(marker);
    }
}
function freshPuzzle() {
    try { state = randomPuzzle(Number(countSelect.value)); selected = []; buildBoard(); render(); }
    catch { status.textContent = words[language].failure; countSelect.value = String(state.points.length); }
}
swapButton.addEventListener('click', () => { if (selected.length !== 2) return; state = swapStones(state,...selected); selected = []; render(); });
undoButton.addEventListener('click', () => { state = undoSwap(state); selected = []; render(); });
resetButton.addEventListener('click', () => { state = resetState(state); selected = []; render(); });
root.querySelector('#stone-new').addEventListener('click', freshPuzzle);
countSelect.addEventListener('change', freshPuzzle);
languageSelect.addEventListener('change', () => { language = languageSelect.value === 'ja' ? 'ja' : 'en'; render(); });
markCheckbox.addEventListener('change',render);
new ResizeObserver(() => { if (markCheckbox.checked) render(); }).observe(board);
buildBoard(); render(); root.hidden = false;
