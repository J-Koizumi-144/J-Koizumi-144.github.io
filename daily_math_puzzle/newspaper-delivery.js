import { edgeKey, connected, makeVillage, DeliveryGame } from './newspaper-game.mjs';

const words = {
    en: {
        language: '言語',
        houses: 'Houses', newMap: 'New map', alice: "Alice's house", bob: "Bob's house", delivered: 'Delivered', current: 'Current house', roads: 'Roads',
        undo: 'Undo', reset: 'Reset', guide: 'Click a house to deliver. The highlighted roads show the walk.',
        editGuide: 'Select two houses to add or remove their road.', legend: 'A: Alice · B: Bob · ✓ Delivered',
        keys: 'Use arrow keys to move between houses. Enter or Space delivers, or selects a house when editing roads. Escape clears selection.',
        board: 'Village houses and roads', order: 'Delivery order', house: n => `House ${n}`,
        atAlice: "Alice's newspaper is delivered. Click the next house.", next: 'Click the next house to deliver.',
        deliveredState: 'Already delivered.', currentState: 'Current location.', selectedState: 'Selected.',
        aliceState: "Alice's house.", bobState: "Bob's house.",
        bobLast: "Save Bob's house for last.", tooFar: n => `${n} roads. Choose a house within 3 roads.`,
        complete: "All newspapers delivered. Finished at Bob's house!", stuck: 'No next delivery within 3 roads. Undo to try another order.',
        disconnected: 'Some houses are disconnected. Add a road to reconnect them.',
        unreachable: 'There is no route to this house.', invalid: 'Select a house.',
        edit: 'Edit roads', editRestart: 'Edit roads / restart', done: 'Finish editing', add: 'Add road', remove: 'Remove road',
        choosePair: 'Select two houses.', chooseSecond: 'Select one more house.', connected: 'All houses are connected.',
        pair: (a,b) => `Road between ${a} and ${b}.`, route: 'Walk', lastWalk: 'Last walk',
        completedDelivery: (n,d) => `Delivered to house ${n} · ${d} ${d === 1 ? 'road' : 'roads'}.`,
    },
    ja: {
        language: 'Language',
        houses: '家の数', newMap: '地図を作り直す', alice: 'アリスの家', bob: 'ボブの家', delivered: '配達済み', current: '現在の家', roads: '道の本数',
        undo: '1手戻す', reset: 'リセット', guide: '家を押すと配達します。通った道が色付きで表示されます。',
        editGuide: '家を2軒選び，その間の道を追加・削除します。', legend: 'A：アリス · B：ボブ · ✓ 配達済み',
        keys: '矢印キーで家の間を移動し，EnterまたはSpaceで配達します。道の編集時は家を選択します。Escapeで選択を解除します。',
        board: '村の家と道', order: '配達した順序', house: n => `家${n}`,
        atAlice: 'アリスの家は配達済みです。次の家を押してください。', next: '次に配達する家を押してください。',
        deliveredState: '配達済みです。', currentState: '現在地です。', selectedState: '選択中です。',
        aliceState: 'アリスの家。', bobState: 'ボブの家。',
        bobLast: 'ボブの家への配達は最後にします。', tooFar: n => `道は${n}本です。3本以下で行ける家を選んでください。`,
        complete: 'すべて配達できました。ボブの家で配達終了！', stuck: '道3本以下で行ける次の配達先がありません。戻して試してください。',
        disconnected: 'つながっていない家があります。道を追加してください。',
        unreachable: 'この家へ行く道がありません。', invalid: '家を選んでください。',
        edit: '道を編集', editRestart: '配達をやり直して道を編集', done: '編集を終える', add: '道を追加', remove: '道を削除',
        choosePair: '家を2軒選んでください。', chooseSecond: 'もう1軒選んでください。', connected: 'すべての家がつながっています。',
        pair: (a,b) => `家${a}と家${b}の間の道。`, route: '通る家', lastWalk: '直前に通った家',
        completedDelivery: (n,d) => `家${n}に配達しました · 道${d}本。`,
    },
};
const $ = id => document.getElementById(`delivery-${id}`);
const root = document.getElementById('newspaper-delivery');
const svgNS = 'http://www.w3.org/2000/svg';
let language = 'en', game = new DeliveryGame(makeVillage()), selected = null, editing = false;
let pair = [], editHistory = [], editBaseline = null, nodeButtons = [], positions = [], focused = 0, notice = null;
const t = () => words[language];

function positionsForMap() {
    if (game.graph.positions) return game.graph.positions;
    const mobile = $('board').clientWidth < 400;
    const cols = mobile ? 3 : Math.min(4, game.graph.n), rows = Math.ceil(game.graph.n / cols);
    return Array.from({ length: game.graph.n }, (_, i) => {
        const row = Math.floor(i / cols), col = row % 2 ? cols - 1 - i % cols : i % cols;
        return { x: .1 + col / (cols - 1) * .8, y: .12 + row / Math.max(1, rows - 1) * .76 };
    });
}

function focusHouse(id) {
    focused = id;
    nodeButtons.forEach((b,i) => b.tabIndex = i === id ? 0 : -1);
    nodeButtons[id].focus({ preventScroll: true });
}

function keyNavigate(event, from) {
    if (event.key === 'Escape') { selected = null; pair = []; notice = null; render(); return; }
    if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); focusHouse(event.key === 'Home' ? 0 : game.graph.n - 1); return;
    }
    const vector = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[event.key];
    if (!vector) return;
    event.preventDefault();
    const source = positions[from], w = $('board').clientWidth, h = $('board').clientHeight;
    const candidates = positions.flatMap((p,i) => {
        const dx = (p.x-source.x)*w, dy = (p.y-source.y)*h;
        const forward = dx*vector[0]+dy*vector[1];
        return forward > 1 ? [{ i, score: Math.hypot(dx,dy)+Math.abs(dx*vector[1]-dy*vector[0])*1.5 }] : [];
    }).sort((a,b) => a.score-b.score);
    if (candidates.length) focusHouse(candidates[0].i);
}

function setupNodes() {
    $('houses').replaceChildren(); focused = 0;
    nodeButtons = Array.from({ length: game.graph.n }, (_, i) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'house'; button.dataset.house = i;
        button.tabIndex = i === 0 ? 0 : -1;
        button.innerHTML = '<svg viewBox="0 0 48 54" aria-hidden="true"><path class="house-wall" d="M7 22H41V50H7Z"/><path class="house-roof" d="M3 23L24 5L45 23Z"/></svg><span class="house-number" aria-hidden="true"></span><span class="house-tag" aria-hidden="true"></span><span class="house-check" aria-hidden="true">✓</span>';
        button.querySelector('.house-number').textContent = i + 1;
        button.addEventListener('focus', () => { focused = i; nodeButtons.forEach((b,j) => b.tabIndex = j === i ? 0 : -1); });
        button.addEventListener('keydown', event => keyNavigate(event,i));
        button.addEventListener('click', () => {
            notice = null;
            if (editing) {
                if (pair.includes(i)) pair = pair.filter(n => n !== i);
                else pair = pair.length < 2 ? [...pair,i] : [i];
            } else {
                const result = game.deliver(i);
                selected = result.code === 'ok' ? null : i;
                if (result.code === 'ok') notice = 'delivered';
            }
            render();
        });
        $('houses').append(button); return button;
    });
    for (const name of ['alice','bob']) {
        $(name).replaceChildren(...Array.from({ length:game.graph.n }, (_,i) => {
            const option = document.createElement('option'); option.value = i; option.textContent = i+1; return option;
        }));
    }
}

function shownPath() {
    if (editing) return null;
    return selected === null ? (game.order.length > 1 ? game.paths.at(-1) : null) : game.inspect(selected).path;
}

function roadShape(a,b,w,h) {
    const p={x:positions[a].x*w,y:positions[a].y*h},q={x:positions[b].x*w,y:positions[b].y*h};
    const dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy);
    const nx=-dy/length,ny=dx/length,mx=(p.x+q.x)/2,my=(p.y+q.y)/2;
    const obstacles=positions.flatMap((r,i)=>i===a||i===b?[]:[{x:r.x*w,y:r.y*h}]);
    let best=null;
    for(const bend of [0,80,-80,140,-140,200,-200,280,-280,360,-360,480,-480,640,-640]) {
        for(const slide of [0,-.35,.35]) {
            const c={x:mx+nx*bend+dx*slide,y:my+ny*bend+dy*slide};
            let penalty=0;
            for(let i=0;i<=100;i++) {
                const t=i/100,u=1-t,x=u*u*p.x+2*u*t*c.x+t*t*q.x,y=u*u*p.y+2*u*t*c.y+t*t*q.y;
                if(x<5||x>w-5||y<5||y>h-5)penalty+=100;
                for(const r of obstacles)if(Math.abs(x-r.x)<31&&Math.abs(y-r.y)<37)penalty+=100;
            }
            const candidate={penalty,curve:`M${p.x},${p.y} Q${c.x},${c.y} ${q.x},${q.y}`};
            if(!best||penalty<best.penalty)best=candidate;
            if(!penalty)return candidate.curve;
        }
    }
    // A narrow map can require more than one bend around the intervening houses.
    const step=8,cols=Math.floor((w-8)/step)+1,rows=Math.floor((h-8)/step)+1;
    const point=i=>({x:4+(i%cols)*step,y:4+Math.floor(i/cols)*step});
    const cell=r=>Math.min(rows-1,Math.max(0,Math.round((r.y-4)/step)))*cols+Math.min(cols-1,Math.max(0,Math.round((r.x-4)/step)));
    const blocked=r=>obstacles.some(o=>Math.abs(r.x-o.x)<33&&Math.abs(r.y-o.y)<39);
    const start=cell(p),end=cell(q),previous=new Int32Array(cols*rows).fill(-1),queue=[start];
    previous[start]=start;
    const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(let i=0;i<queue.length&&previous[end]<0;i++) {
        const index=queue[i],x=index%cols,y=Math.floor(index/cols);
        for(const [dx,dy] of directions) {
            const nextX=x+dx,nextY=y+dy,next=nextY*cols+nextX;
            if(nextX<0||nextX>=cols||nextY<0||nextY>=rows||previous[next]>=0||blocked(point(next)))continue;
            previous[next]=index;queue.push(next);
        }
    }
    if(previous[end]<0)return best.curve;
    const route=[q];let current=end;
    while(current!==start){route.push(point(current));current=previous[current];}
    route.push(p);route.reverse();
    const clear=(u,v)=>{
        const count=Math.ceil(Math.hypot(v.x-u.x,v.y-u.y)/3);
        for(let i=0;i<=count;i++)if(blocked({x:u.x+(v.x-u.x)*i/count,y:u.y+(v.y-u.y)*i/count}))return false;
        return true;
    };
    const simplified=[route[0]];
    for(let i=0;i<route.length-1;) {
        let next=route.length-1;
        while(next>i+1&&!clear(route[i],route[next]))next--;
        simplified.push(route[next]);i=next;
    }
    return simplified.map((r,i)=>`${i?'L':'M'}${r.x},${r.y}`).join(' ');
}

function drawRoads() {
    positions = positionsForMap();
    const w = $('board').clientWidth, h = $('board').clientHeight;
    if (!w || !h) return;
    $('roads').setAttribute('viewBox', `0 0 ${w} ${h}`);
    nodeButtons.forEach((b,i) => { b.style.left = `${positions[i].x*100}%`; b.style.top = `${positions[i].y*100}%`; });
    const path = shownPath(), active = new Set(path?.slice(1).map((b,i) => edgeKey(path[i],b)) ?? []);
    const invalid = selected !== null && game.inspect(selected).code !== 'ok';
    const nodes = [], highlights=[];
    for (const [a,b] of game.graph.edges) {
        const key=edgeKey(a,b),shape=roadShape(a,b,w,h);
        const makeLine = classes => {
            const line=document.createElementNS(svgNS,'path');
            line.setAttribute('d',shape);line.setAttribute('class',classes);
            line.dataset.edge=key;line.dataset.from=a;line.dataset.to=b;return line;
        };
        nodes.push(makeLine('road-under'));
        nodes.push(makeLine('road'));
        if (active.has(key)) highlights.push(makeLine(`road road-active${invalid ? ' road-invalid' : ''}`));
        if (editing && pair.length === 2 && key === edgeKey(...pair)) highlights.push(makeLine('road road-selected'));
    }
    $('roads').replaceChildren(...nodes,...highlights);
}

function render() {
    const text = t(), validMap = connected(game.graph), result = selected === null ? null : game.inspect(selected);
    root.lang = language;
    root.querySelectorAll('[data-copy]').forEach(node => node.textContent = text[node.dataset.copy]);
    $('board').setAttribute('aria-label',text.board);
    $('order').setAttribute('aria-label',text.order);
    $('guide').textContent = editing ? text.editGuide : text.guide;
    $('progress').textContent = `${game.order.length} / ${game.graph.n}`;
    $('current').textContent = game.current + 1;
    const path = shownPath();
    $('distance').textContent = path ? path.length - 1 : '—';
    $('route').textContent = path ? `${selected === null ? text.lastWalk : text.route}：${path.map(n => n+1).join(' → ')}` : '';
    $('road').hidden = !editing;
    const hasRoad = pair.length === 2 && game.graph.edges.some(([a,b]) => edgeKey(a,b) === edgeKey(...pair));
    $('road').textContent = hasRoad ? text.remove : text.add;
    $('road').disabled = pair.length !== 2;
    $('undo').disabled = editing ? editHistory.length === 0 : game.order.length <= 1;
    $('reset').disabled = editing ? editHistory.length === 0 : game.order.length <= 1 && selected === null;
    $('edit').textContent = editing ? text.done : game.order.length > 1 ? text.editRestart : text.edit;
    $('edit').setAttribute('aria-pressed',String(editing));
    $('edit').disabled = editing && !validMap;
    for (const [name,value,other] of [['alice',game.start,game.end],['bob',game.end,game.start]]) {
        $(name).value = value;
        [...$(name).options].forEach(option => option.disabled = Number(option.value) === other);
    }
    const transit = new Set(path?.slice(1,-1) ?? []);
    nodeButtons.forEach((button,i) => {
        const isSelected = editing ? pair.includes(i) : selected === i;
        const delivered = game.order.includes(i), isCurrent = game.current === i && !editing;
        button.setAttribute('aria-pressed',String(isSelected));
        button.dataset.delivered = delivered; button.dataset.current = isCurrent;
        button.dataset.role = i === game.start ? 'alice' : i === game.end ? 'bob' : '';
        button.dataset.transit = transit.has(i);
        const role = i === game.start ? text.aliceState : i === game.end ? text.bobState : '';
        button.setAttribute('aria-label',[text.house(i+1),role,delivered ? text.deliveredState : '',isCurrent ? text.currentState : '',isSelected ? text.selectedState : ''].filter(Boolean).join(' '));
        button.querySelector('.house-tag').textContent = i === game.start ? 'A' : i === game.end ? 'B' : '';
        button.querySelector('.house-tag').hidden = i !== game.start && i !== game.end;
        button.querySelector('.house-check').hidden = !delivered;
    });
    let message, state = 'normal';
    if (editing) {
        message = pair.length === 2 ? text.pair(pair[0]+1,pair[1]+1) : pair.length === 1 ? text.chooseSecond : text.choosePair;
        if (!validMap) { message = text.disconnected+' '+message; state = 'blocked'; }
    } else if (game.complete) { message = text.complete; state = 'complete'; }
    else if (result) {
        message = result.code === 'tooFar' ? text.tooFar(path.length-1) : text[result.code === 'delivered' ? 'deliveredState' : result.code]; state='blocked';
    } else if (game.stuck) { message=text.stuck; state='blocked'; }
    else if (notice === 'delivered') message=text.completedDelivery(game.current+1,game.paths.at(-1).length-1);
    else message = game.order.length > 1 ? text.next : text.atAlice;
    $('status').textContent = message; $('status').dataset.state = state;
    $('order').replaceChildren(...game.order.map((house,i) => {
        const li=document.createElement('li'), index=document.createElement('small'), number=document.createElement('span');
        index.textContent=`${i+1}.`; number.textContent=house+1; li.append(index,number); return li;
    }));
    drawRoads();
}

function newMap() {
    game = new DeliveryGame(makeVillage(Number($('count').value)));
    selected=null; editing=false; pair=[]; editHistory=[]; notice=null;
    setupNodes(); render();
}
$('count').addEventListener('change',newMap);
$('new').addEventListener('click',newMap);
$('language').addEventListener('change',() => { language=$('language').value; render(); });
for (const name of ['alice','bob']) $(name).addEventListener('change',() => {
    const a=Number($('alice').value),b=Number($('bob').value);
    if (a !== b) game.setEndpoints(a,b);
    selected=null; pair=[]; notice=null; render();
});
$('undo').addEventListener('click',() => {
    if (editing && editHistory.length) { game.graph=editHistory.pop(); pair=[]; }
    else game.undo();
    selected=null; notice=null; render();
});
$('reset').addEventListener('click',() => {
    if (editing) { game.graph=structuredClone(editBaseline); editHistory=[]; pair=[]; }
    game.reset(); selected=null; notice=null; render();
});
$('edit').addEventListener('click',() => {
    if (editing) { if (!connected(game.graph)) return; editing=false; }
    else { editing=true; game.reset(); editBaseline=structuredClone(game.graph); editHistory=[]; }
    selected=null; pair=[]; notice=null; render();
});
$('road').addEventListener('click',() => {
    if (pair.length !== 2) return;
    editHistory.push(structuredClone(game.graph)); game.toggleRoad(...pair); pair=[]; render();
});
root.hidden=false;
setupNodes(); render();
new ResizeObserver(drawRoads).observe($('board'));
