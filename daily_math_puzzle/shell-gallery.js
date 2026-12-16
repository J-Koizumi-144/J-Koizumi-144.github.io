import {generate,createState,canMove,move,complete,validInitial,sideOf} from './shell-gallery-model.mjs';
const $=id=>document.getElementById(id), app=$('shell-gallery');
const words={en:{rooms:'Rooms',new:'New layout',undo:'Undo',reset:'Reset',edit:'Edit initial colors',start:'Start',language:'言語',instruction:'Press a corridor to swap its two shells.',editing:'Press rooms to change colors; press a corridor to inspect its two sides.',initial:'Small dots show initial colors.',used:'Corridors used',changed:'Rooms changed',ready:'Choose an unused corridor.',blocked:'No legal corridor remains. Undo to try another order.',done:'Every room has changed color!',invalid:'Use equal numbers of red and blue, with a difference of at most one on each side of every corridor.',red:'red',blue:'blue',room:'Room',corridor:'Corridor',usedWord:'used',unavailable:'two blue shells',sideA:'Gold side',sideB:'Green side'},ja:{rooms:'部屋数',new:'新しい配置',undo:'1手戻す',reset:'リセット',edit:'初期配色を編集',start:'開始',language:'Language',instruction:'通路を押すと両端の貝殻を交換します。',editing:'部屋を押して色を変更。通路を押すと両側の個数を確認できます。',initial:'小さい丸は初めの色です。',used:'使用した通路',changed:'色が変わった部屋',ready:'未使用の通路を選んでください。',blocked:'使える通路がありません。戻して別の順番を試せます。',done:'すべての部屋の色が変わりました！',invalid:'赤青を同数にし、どの通路の両側でも赤青の差を1以下にしてください。',red:'赤',blue:'青',room:'部屋',corridor:'通路',usedWord:'使用済み',unavailable:'青どうし',sideA:'金色側',sideB:'緑色側'}};
let language='en', state, history=[], editing=false,draft=[],cut=null;
const shell=c=>`<svg viewBox="0 0 50 42" aria-hidden="true"><path d="M17 36 3 19Q-1 10 9 9Q8 1 18 5Q25 -2 32 5Q42 1 41 9Q51 10 47 19L33 36 34 40H16Z" fill="${c?'#c24943':'#0072b2'}" stroke="#564c47" stroke-width="1.4"/><path d="M20 35 9 11M23 35 18 7M25 35V5M27 35 32 7M30 35 41 11" stroke="#fff" opacity=".65" fill="none"/></svg>`;
function fresh(){const g=generate(Number($('sg-size').value));state=createState(g.colors,g.edges);history=[];editing=false;cut=null;render();}
function render(){
 const w=words[language],focus=document.activeElement?.id,colors=editing?draft:state.colors,n=colors.length,cols=Math.min(3,n),rows=Math.ceil(n/cols),height=rows*128;
 app.lang=language;app.hidden=false;
 app.querySelectorAll('[data-sg]').forEach(el=>el.textContent=w[el.dataset.sg]);
 $('sg-edit').textContent=editing?w.start:w.edit;$('sg-undo').disabled=editing||!history.length;
 $('sg-instruction').textContent=editing?w.editing:w.instruction;
 $('sg-status').textContent=editing?(validInitial(draft,state.edges)?w.ready:w.invalid):complete(state)?w.done:state.edges.some((_,i)=>canMove(state,i))?w.ready:w.blocked;
 const changed=state.colors.filter((c,i)=>c!==state.initial[i]).length;
 $('sg-used').textContent=`${state.used.filter(Boolean).length} / ${n-1}`;$('sg-changed').textContent=`${changed} / ${n}`;
 const pos=i=>[100*(i%cols+.5)/cols,100*(Math.floor(i/cols)+.5)/rows];
 const board=$('sg-board');board.style.height=`${height}px`;board.classList.toggle('complete',!editing&&complete(state));
 const side=cut===null?null:sideOf(n,state.edges,cut);
 board.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${state.edges.map(([a,b],i)=>{const p=pos(a),q=pos(b);return `<line class="sg-line ${!editing&&state.used[i]?'used':''}" vector-effect="non-scaling-stroke" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`;}).join('')}</svg>`;
 state.edges.forEach(([a,b],i)=>{const p=pos(a),q=pos(b),button=document.createElement('button');button.id=`sg-edge-${i}`;button.type='button';button.className='sg-edge';button.dataset.edge=i;button.style.left=`${(p[0]+q[0])/2}%`;button.style.top=`${(p[1]+q[1])/2}%`;button.disabled=!editing&&!canMove(state,i);button.textContent=!editing&&state.used[i]?'✓':'⇄';button.setAttribute('aria-label',`${w.corridor} ${a+1}–${b+1}${!editing&&state.used[i]?' · '+w.usedWord:!editing&&!canMove(state,i)?' · '+w.unavailable:''}`);button.setAttribute('aria-pressed',String(editing&&cut===i));button.onclick=()=>{if(editing){cut=cut===i?null:i;render();}else{const next=move(state,i);if(next){history.push(state);state=next;render();if(button.disabled)$('sg-undo').focus();}}};board.append(button);});
 colors.forEach((c,i)=>{const p=pos(i),el=document.createElement(editing?'button':'div');el.id=`sg-room-${i}`;el.className=`sg-room ${side?(side.includes(i)?'side-a':'side-b'):''}`;el.style.left=`${p[0]}%`;el.style.top=`${p[1]}%`;el.setAttribute('aria-label',`${w.room} ${i+1}: ${c?w.red:w.blue}`);el.innerHTML=`<span>${i+1} · ${c?'R':'B'}</span>${shell(c)}<span class="sg-initial"><i class="sg-dot" style="--shell:${state.initial[i]?'#c24943':'#0072b2'}"></i>${state.initial[i]?'R':'B'}</span>`;if(editing){el.type='button';el.onclick=()=>{draft[i]=1-draft[i];render();};}board.append(el);});
 $('sg-cut').textContent='';if(side){const red=side.reduce((s,v)=>s+colors[v],0),total=colors.reduce((s,v)=>s+v,0);$('sg-cut').textContent=`${w.sideA}: ${w.red} ${red} / ${w.blue} ${side.length-red}　 ${w.sideB}: ${w.red} ${total-red} / ${w.blue} ${n-side.length-total+red}`;}
 if(focus&&$(focus)&&!$(focus).disabled)$(focus).focus({preventScroll:true});
}
$('sg-size').onchange=fresh;$('sg-new').onclick=fresh;
$('sg-language').onchange=()=>{language=$('sg-language').value;render();};
$('sg-undo').onclick=()=>{if(history.length){state=history.pop();render();}};
$('sg-reset').onclick=()=>{state=createState(state.initial,state.edges);history=[];editing=false;cut=null;render();};
$('sg-edit').onclick=()=>{if(editing){if(!validInitial(draft,state.edges))return;state=createState(draft,state.edges);history=[];editing=false;cut=null;}else{editing=true;draft=[...state.initial];cut=null;}render();};
fresh();
