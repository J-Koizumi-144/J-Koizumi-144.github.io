import { createPattern, createState, selectCard, paintCard, undo, reset, progress } from './symbol-cards-game.mjs';

const root = document.querySelector('#symbol-cards');
const find = id => root.querySelector('#symbol-' + id);
let state = createState(createPattern(9));
let language = 'en';
const copy = {
    en: {cards:'Cards', newPattern:'New pattern', language:'言語', guide:'Select a card, then choose red or blue.', red:'Red', blue:'Blue', undo:'Undo', reset:'Reset', empty:'Uncoloured', none:'No card selected', selected:n=>'Card '+n+' selected', coloured:(a,b)=>'Coloured '+a+' / '+b, balanced:(a,b)=>'Balanced symbols '+a+' / '+b, complete:'Complete! Every symbol is split 2–1.', remaining:n=>n+' uncoloured card'+(n===1?'':'s'), unfinished:'All cards coloured. Adjust the split.', board:'Cards to colour', tallies:'Counts for each symbol', names:['Circle','Triangle','Square','Diamond','Star','Double circle','Cross','Heart'], shortRed:'R', shortBlue:'B', card:'Card', error:'Could not generate a new pattern. Please try again.'},
    ja: {cards:'札の枚数', newPattern:'新しいパターン', language:'Language', guide:'札を選び，赤か青のボタンで塗ります．', red:'赤', blue:'青', undo:'1手戻す', reset:'リセット', empty:'未着色', none:'札を選んでください', selected:n=>n+'枚目を選択中', coloured:(a,b)=>'着色済み '+a+' / '+b, balanced:(a,b)=>'条件を満たす印 '+a+' / '+b, complete:'完成！すべての印が2対1になりました．', remaining:n=>'未着色の札：'+n+'枚', unfinished:'すべて着色済みです．塗り分けを調整できます．', board:'色を塗る札', tallies:'印ごとの枚数', names:['丸','三角','四角','菱形','星','二重丸','バツ','ハート'], shortRed:'赤', shortBlue:'青', card:'札', error:'新しいパターンを作れませんでした．もう一度お試しください．'}
};
const paths = [
    '<circle cx="24" cy="24" r="15"/>',
    '<path d="M24 6 43 40H5Z"/>',
    '<rect x="9" y="9" width="30" height="30"/>',
    '<path d="M24 4 44 24 24 44 4 24Z"/>',
    '<path d="m24 4 6 13 14 2-10 10 3 15-13-7-13 7 3-15L4 19l14-2Z"/>',
    '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="10"/>',
    '<path d="m10 10 28 28m0-28L10 38"/>',
    '<path d="M24 41C19 36 5 26 5 16 5 5 19 3 24 13 29 3 43 5 43 16 43 26 29 36 24 41Z"/>'
];
const icon = id => '<svg class="symbol-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">'+paths[id]+'</svg>';

function buildBoard() {
    find('board').innerHTML = state.pattern.cards.map((pair,i) =>
        '<button class="symbol-card" type="button" data-card="'+i+'" data-symbols="'+pair.join(',')+'" aria-pressed="false"><span class="symbol-check" aria-hidden="true">✓</span>'+pair.map(icon).join('')+'<span class="symbol-card-colour" aria-hidden="true"></span></button>').join('');
    find('tallies').innerHTML = state.pattern.symbols.map(symbol =>
        '<div class="symbol-tally" role="listitem" data-symbol="'+symbol+'">'+icon(symbol)+'<span class="symbol-red-count" aria-hidden="true"></span><span class="symbol-blue-count" aria-hidden="true"></span></div>').join('');
}

function render() {
    const text = copy[language], result = progress(state);
    root.lang = language;
    root.dataset.complete = String(result.complete);
    for (const node of root.querySelectorAll('[data-copy]')) node.textContent = text[node.dataset.copy];
    find('board').setAttribute('aria-label',text.board);
    find('tallies').setAttribute('aria-label',text.tallies);
    for (const button of find('board').children) {
        const i = Number(button.dataset.card), colour = state.colours[i];
        button.dataset.colour = colour ?? 'none';
        button.setAttribute('aria-pressed',String(state.selected === i));
        button.setAttribute('aria-label',text.card+' '+(i+1)+': '+state.pattern.cards[i].map(id=>text.names[id]).join(', ')+', '+(colour ? text[colour] : text.empty));
        button.querySelector('.symbol-card-colour').textContent = colour ? text[colour] : '—';
    }
    for (const item of result.tally) {
        const node = find('tallies').querySelector('[data-symbol="'+item.symbol+'"]');
        node.dataset.balanced = String(item.balanced);
        node.setAttribute('aria-label',text.names[item.symbol]+': '+text.red+' '+item.red+', '+text.blue+' '+item.blue+', '+text.empty+' '+item.uncoloured);
        node.querySelector('.symbol-red-count').textContent = text.shortRed+' '+item.red;
        node.querySelector('.symbol-blue-count').textContent = text.shortBlue+' '+item.blue;
    }
    find('red').disabled = state.selected === null || state.colours[state.selected] === 'red';
    find('blue').disabled = state.selected === null || state.colours[state.selected] === 'blue';
    find('undo').disabled = !state.history.length;
    find('reset').disabled = result.coloured === 0 && state.selected === null;
    find('selection').textContent = state.selected === null ? text.none : text.selected(state.selected+1);
    find('coloured').textContent = text.coloured(result.coloured,state.colours.length);
    find('balanced').textContent = text.balanced(result.balanced,state.pattern.symbols.length);
    find('status').textContent = result.complete ? text.complete : result.coloured < state.colours.length ? text.remaining(state.colours.length-result.coloured) : text.unfinished;
}
function paint(colour) { state = paintCard(state,colour); render(); }
function newPattern() {
    try {
        state = createState(createPattern(Number(find('count').value),Math.random,state.pattern));
        buildBoard(); render();
    } catch {
        find('count').value = String(state.colours.length);
        find('status').textContent = copy[language].error;
    }
}
find('board').addEventListener('click',event => {
    const button = event.target.closest('button[data-card]');
    if (!button) return;
    state = selectCard(state,Number(button.dataset.card)); render();
});
find('board').addEventListener('keydown',event => {
    const button = event.target.closest('button[data-card]');
    if (!button) return;
    const index = Number(button.dataset.card);
    const columns = getComputedStyle(find('board')).gridTemplateColumns.split(' ').length;
    const targets = {ArrowRight:index+1,ArrowLeft:index-1,ArrowDown:index+columns,ArrowUp:index-columns,Home:0,End:state.colours.length-1};
    if (Object.hasOwn(targets,event.key)) {
        event.preventDefault();
        find('board').children[Math.max(0,Math.min(state.colours.length-1,targets[event.key]))].focus();
    }
});
find('red').addEventListener('click',()=>paint('red'));
find('blue').addEventListener('click',()=>paint('blue'));
find('undo').addEventListener('click',()=>{state=undo(state);render();});
find('reset').addEventListener('click',()=>{state=reset(state);render();});
find('new').addEventListener('click',newPattern);
find('count').addEventListener('change',newPattern);
find('language').addEventListener('change',()=>{language=find('language').value;render();});
buildBoard(); render(); root.hidden = false;
