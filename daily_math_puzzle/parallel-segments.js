import {points,direction,groups,swap,randomColors} from './parallel-segments-model.mjs';
const $=id=>document.getElementById('ps-'+id),root=document.getElementById('parallel-segments');
let n=4,colors=['r','r','b','b','r','r','b','b'],initial=[...colors],selected=[],shown=null,history=[],lang='en';
const text={en:{instruction:'Select one red vertex and one blue vertex.',show:'Show parallel segments',swap:'Swap colors',clear:'Clear selection',random:'New coloring',undo:'Undo',reset:'Reset',directions:'Segments in each direction',red:'red',blue:'blue',vertex:'Vertex',pick:'Select another vertex.',ready:'Two vertices selected.',same:'Select vertices of different colors.',count:'Segments shown',none:'No direction selected',direction:'Direction',segments:'segments'},ja:{instruction:'赤い頂点と青い頂点を一つずつ選んでください．',show:'平行な線分を表示',swap:'色を交換',clear:'選択解除',random:'新しい配色',undo:'1手戻す',reset:'リセット',directions:'向きごとの線分の本数',red:'赤',blue:'青',vertex:'頂点',pick:'もう一つの頂点を選んでください．',ready:'2頂点を選択しました．',same:'異なる色の頂点を選んでください．',count:'表示中の線分',none:'向きを選んでください．',direction:'向き',segments:'本'}};
const snapshot=()=>({colors:[...colors],selected:[...selected],shown});
function restore(s){colors=s.colors;selected=s.selected;shown=s.shown;}
function keep(){history.push(snapshot());}
function render(message){
 const focus=document.activeElement?.id,t=text[lang],p=points(n),g=groups(colors);root.lang=lang;
 $('language-label').textContent=lang==='en'?'言語':'Language';
 for(const key of ['instruction','show','swap','clear','random','undo','reset'])$(key).textContent=t[key];
 $('directions-title').textContent=t.directions;$('board').setAttribute('aria-label',lang==='en'?'Colored polygon':'色の付いた多角形');$('directions').setAttribute('aria-label',t.directions);
 $('lines').innerHTML=`<polygon points="${p.map(v=>v.x+','+v.y).join(' ')}" fill="none" stroke="#c0c6cd" stroke-width=".012"/>`+(shown===null?'':g[shown].map(([a,b])=>`<line x1="${p[a].x}" y1="${p[a].y}" x2="${p[b].x}" y2="${p[b].y}" stroke="#18866e" stroke-width=".022"/>`).join(''));
 $('vertices').innerHTML=p.map((v,i)=>`<button type="button" class="ps-vertex" id="ps-vertex-${i}" data-index="${i}" data-color="${colors[i]}" style="left:${50+40*v.x}%;top:${50+40*v.y}%" aria-label="${t.vertex} ${i+1}, ${t[colors[i]==='r'?'red':'blue']}" aria-pressed="${selected.includes(i)}">${i+1}</button>`).join('');
 $('directions').innerHTML=g.map((pairs,d)=>{const a=d*Math.PI/(2*n);return `<button type="button" id="ps-direction-${d}" data-direction="${d}" aria-pressed="${shown===d}" aria-label="${t.direction} ${d+1}: ${pairs.length} ${t.segments}"><svg viewBox="-15 -15 30 30" aria-hidden="true"><line x1="${-12*Math.cos(a)}" y1="${-12*Math.sin(a)}" x2="${12*Math.cos(a)}" y2="${12*Math.sin(a)}" stroke="currentColor" stroke-width="2"/></svg><span>${pairs.length}</span></button>`;}).join('');
 const valid=selected.length===2&&colors[selected[0]]!==colors[selected[1]];
 $('show').disabled=!valid;$('swap').disabled=!valid;$('clear').disabled=selected.length===0&&shown===null;$('undo').disabled=!history.length;
 $('count').textContent=shown===null?t.none:`${t.count}: ${g[shown].length}`;
 $('count').dataset.count=shown===null?'':g[shown].length;
 $('message').textContent=message?t[message]:selected.length===1?t.pick:selected.length===2?(valid?t.ready:t.same):'';
 if(focus&&document.getElementById(focus))document.getElementById(focus).focus({preventScroll:true});
}
function choose(i){if(selected.includes(i))selected=selected.filter(x=>x!==i);else if(selected.length===2)selected=[i];else selected.push(i);render(selected.length===2&&colors[selected[0]]===colors[selected[1]]?'same':null);}
function init(){initial=randomColors(n);colors=[...initial];selected=[];shown=null;history=[];render();}
$('vertices').addEventListener('click',e=>{const b=e.target.closest('[data-index]');if(b)choose(Number(b.dataset.index));});
$('vertices').addEventListener('keydown',e=>{const b=e.target.closest('[data-index]');if(!b)return;const i=Number(b.dataset.index);if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const j=e.key==='Home'?0:e.key==='End'?2*n-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:2*n-1))%(2*n);$('vertex-'+j).focus();}if(e.key==='Escape'){selected=[];render();}});
$('directions').addEventListener('click',e=>{const b=e.target.closest('[data-direction]');if(b){shown=Number(b.dataset.direction);selected=[];render();}});
$('show').onclick=()=>{if($('show').disabled)return;shown=direction(...selected,n);render();};
$('swap').onclick=()=>{const next=swap(colors,...selected);if(next){keep();colors=next;selected=[];render();}};
$('clear').onclick=()=>{selected=[];shown=null;render();};
$('undo').onclick=()=>{if(history.length){restore(history.pop());render();}};
$('reset').onclick=()=>{colors=[...initial];selected=[];shown=null;history=[];render();};
$('random').onclick=init;
$('size').onchange=()=>{n=Number($('size').value);init();};
$('language').onchange=()=>{lang=$('language').value;render();};
render();root.hidden=false;
