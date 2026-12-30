import {createState,nextStep,finishDay,swapNumbers} from './numbered-boxes-model.mjs';
const app=document.querySelector('#numbered-boxes'), $=name=>document.querySelector('#nb-'+name);
let state=createState(), history=[], selection=[], lang='en';
const strings={
 en:{language:'言語',boxes:'Boxes',guide:'Select two number cards to swap them. Changing the order starts again from empty boxes.',swap:'Swap numbers',random:'Random order',clear:'Clear selection',day:'Continue to evening',undo:'Undo',reset:'Reset',records:'Evening records',recent:'The latest six evenings, from left to right across the boxes.',morning:'Add one ball',check:'Check number ',record:'Record this evening',ready:'Ready for day ',during:'Day ',total:'Total balls: ',before:'Last night ',difference:'Change ',board:'Boxes from left to right',box:'Box ',number:'Number ',entry:'Left end',evening:'Night',empty:'Start with empty boxes.',added:'One ball added to the left end.',noMove:'No ball moved.',move:' → ',ball:': one ball moved.',saved:'Evening recorded.',swapHint:'Select two numbered boxes.',order:'Number cards',previous:'—',selected:'Selected number '},
 ja:{language:'Language',boxes:'箱の数',guide:'番号札を2枚選んで入れ替えます。番号を変えると、空の箱からやり直します。',swap:'番号を入れ替える',random:'順番をランダムに',clear:'選択解除',day:'晩まで進める',undo:'1手戻す',reset:'リセット',records:'晩の記録',recent:'直近6回の記録。箱の左から順に表示します。',morning:'朝に1個入れる',check:'調べる番号：',record:'晩の記録を付ける',ready:'次は ',during:'',total:'玉の合計：',before:'前夜 ',difference:'差 ',board:'左から順に並んだ箱',box:'左から',number:'番号 ',entry:'左端',evening:'晩',empty:'空の箱から開始します。',added:'左端の箱に玉を1個入れました。',noMove:'玉は移りません。',move:' → ',ball:'：玉を1個移しました。',saved:'晩の記録を付けました。',swapHint:'番号のある箱を2個選んでください。',order:'番号札',previous:'—',selected:'選んだ番号 '}
};
const position=i=>lang==='ja'?`左から${i+1}番目`:`box ${i+1}`;
function transact(fn){history.push(structuredClone(state));state=fn(state);selection=[];render();}
function message(){const t=strings[lang],a=state.last;if(!a)return t.empty;if(a.kind==='add')return t.added;if(a.kind==='record')return t.saved;return t.number+a.number+' · '+(a.from===null?t.noMove:position(a.from)+t.move+position(a.to)+t.ball);}
function render(){
 const t=strings[lang],focus=document.activeElement?.id;
 app.lang=lang;app.hidden=false;app.dataset.counts=state.counts.join(',');app.dataset.day=state.day;app.dataset.phase=state.phase;
 app.querySelectorAll('[data-nb]').forEach(e=>e.textContent=t[e.dataset.nb]);
 $('size').setAttribute('aria-label',t.boxes);$('board').setAttribute('aria-label',t.board);$('board').style.setProperty('--boxes',state.counts.length);
 $('time').textContent=state.phase==='morning'?t.ready+(state.day+1)+(lang==='ja'?'日目の朝':''):t.during+state.day+(lang==='ja'?'日目':'');
 $('total').textContent=t.total+state.counts.reduce((a,b)=>a+b,0);
 const previous=state.records.at(-1);
 $('board').innerHTML=state.counts.map((count,i)=>{
  const label=i?`<button type="button" class="nb-number" id="nb-card-${i}" data-box="${i}" aria-label="${t.number}${state.order[i-1]} (${position(i)})" aria-pressed="${selection.includes(i)}">${state.order[i-1]}</button>`:`<span class="nb-entry">${t.entry}</span>`;
  const diff=count-previous[i],active=state.last?.kind==='check'&&[state.last.left,state.last.right].includes(i);
  return `<div class="nb-card" data-active="${active}">${label}<div class="nb-vessel"><strong class="nb-count">${count}</strong><div class="nb-balls" aria-hidden="true">${'<span class="nb-ball"></span>'.repeat(Math.min(count,20))}${count>20?'…':''}</div></div><span class="nb-before">${t.before}${previous[i]}</span><span class="nb-difference" data-negative="${diff<0}">${t.difference}${diff>0?'+':''}${diff}</span></div>`;
 }).join('');
 $('step').textContent=state.phase==='morning'?t.morning:state.phase==='check'?t.check+(state.checked+1):t.record;
 $('message').textContent=message();$('swap').disabled=selection.length!==2;$('clear').disabled=!selection.length;$('random').disabled=state.order.length<2;$('undo').disabled=!history.length;
 const start=Math.max(0,state.records.length-6);
 $('records').innerHTML=`<table><thead><tr><th scope="col">${t.evening}</th>${state.counts.map((_,i)=>`<th scope="col">${i?state.order[i-1]:t.entry}</th>`).join('')}</tr></thead><tbody>${state.records.slice(start).map((row,k)=>`<tr><th scope="row">${start+k}</th>${row.map(n=>`<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 if(focus?.startsWith('nb-card-'))document.getElementById(focus)?.focus({preventScroll:true});
}
$('board').addEventListener('click',event=>{const button=event.target.closest('[data-box]');if(!button)return;const i=+button.dataset.box;selection=selection.includes(i)?selection.filter(x=>x!==i):selection.length<2?[...selection,i]:[selection[1],i];render();});
$('board').addEventListener('keydown',event=>{const button=event.target.closest('[data-box]');if(!button||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();const i=+button.dataset.box,delta=event.key==='ArrowLeft'?-1:1;document.getElementById('nb-card-'+((i-1+delta+state.order.length)%state.order.length+1))?.focus();});
$('step').addEventListener('click',()=>transact(nextStep));$('day').addEventListener('click',()=>transact(finishDay));
$('undo').addEventListener('click',()=>{if(history.length){state=history.pop();$('size').value=String(state.counts.length);selection=[];render();}});
$('reset').addEventListener('click',()=>{state=createState(state.order);history=[];selection=[];render();});
$('size').addEventListener('change',()=>{state=createState(Array.from({length:+$('size').value-1},(_,i)=>i+1));history=[];selection=[];render();});
$('language').addEventListener('change',()=>{lang=$('language').value;render();});
$('swap').addEventListener('click',()=>{if(selection.length===2)transact(s=>swapNumbers(s,...selection));});
$('clear').addEventListener('click',()=>{selection=[];render();});
$('random').addEventListener('click',()=>transact(s=>{const order=[...s.order];for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}return createState(order);}));
render();
