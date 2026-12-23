import {visibility,moveOrder,initialCircles,randomCircles} from './sticker-order-model.mjs';
const root=document.querySelector('#sticker-order'),el=id=>root.querySelector('#so-'+id);
const colors=['#f5e7a3','#bfe0cb','#dbcaee','#f1cfb5','#c1dbe8','#e8c7d5','#cbd7b4','#d5d3eb','#ecd9b4','#c2e0de'];
const labels={en:{language:'言語',count:'Stickers',new:'New layout',help:'Choose a sticker number, then move it earlier or later.',order:'Pasting order: first → last',earlier:'Paste earlier',later:'Paste later',undo:'Undo',reset:'Reset order',red:'Visible red',blue:'Visible blue',difference:'Difference',hidden:'Both dots hidden',none:'None',selected:'Selected sticker',empty:'Choose a sticker.',ready:'Both conditions met.',working:'Try another order.',sticker:'Sticker',visible:'visible',board:'Overlapping stickers'},ja:{language:'Language',count:'シールの枚数',new:'新しい配置',help:'番号を選び、貼る順番を前後に動かします。',order:'貼る順番：最初 → 最後',earlier:'先に貼る',later:'後に貼る',undo:'1手戻す',reset:'順番をリセット',red:'見える赤',blue:'見える青',difference:'個数の差',hidden:'両点が隠れたシール',none:'なし',selected:'選んだシール',empty:'シールを選んでください。',ready:'二つの条件を達成',working:'順番を変えてみましょう。',sticker:'シール',visible:'見える',board:'重ねたシール'}};
let language='en',circles=initialCircles.map(c=>({...c})),order=circles.map((_,i)=>i),selected=null,history=[];
function draw(){
 const t=labels[language],v=visibility(circles,order);root.lang=language;
 root.querySelectorAll('[data-so]').forEach(x=>x.textContent=t[x.dataset.so]);
 el('red').textContent=v.red;el('blue').textContent=v.blue;el('difference').textContent=v.difference;el('hidden').textContent=v.hidden.length?v.hidden.map(i=>i+1).join(', '):t.none;el('selected').textContent=selected===null?'—':selected+1;
 el('status').textContent=v.complete?t.ready:t.working;el('board').setAttribute('aria-label',t.board);el('board').classList.toggle('complete',v.complete);
 const svg=order.map(i=>{const c=circles[i];return `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="${colors[i]}" stroke="#687572" stroke-width="1.5"/><text x="${c.x}" y="${c.y}">${i+1}</text>`;}).join('');
 el('board').innerHTML=svg+circles.map((c,i)=>v.dots[i].map((shown,k)=>shown?`<circle cx="${c.x+(k?1:-1)*c.r}" cy="${c.y}" r="6" fill="${k?'#0072b2':'#cf3d43'}" stroke="white" stroke-width="1.2"/>`:'').join('')).join('');
 el('order').innerHTML=order.map(i=>`<li><button type="button" id="so-sticker-${i}" data-sticker="${i}" style="--swatch:${colors[i]}" aria-pressed="${selected===i}" aria-label="${t.sticker} ${i+1}; ${t.red} ${Number(v.dots[i][0])}; ${t.blue} ${Number(v.dots[i][1])}"><span>${i+1}</span><span>${v.dots[i][0]?'<i class="so-dot so-red"></i>':''}${v.dots[i][1]?'<i class="so-dot so-blue"></i>':''}</span></button></li>`).join('');
 const at=order.indexOf(selected);el('earlier').disabled=at<=0;el('later').disabled=at<0||at===order.length-1;el('undo').disabled=!history.length;
}
function redraw(focus){draw();if(focus)el(focus)?.focus({preventScroll:true});}
el('order').addEventListener('click',e=>{const b=e.target.closest('[data-sticker]');if(!b)return;selected=Number(b.dataset.sticker);redraw('sticker-'+selected);});
el('order').addEventListener('keydown',e=>{const b=e.target.closest('[data-sticker]');if(!b||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const at=order.indexOf(Number(b.dataset.sticker)),next=order[at+(e.key==='ArrowRight'?1:-1)];if(next!==undefined)el('sticker-'+next).focus();});
for(const [name,delta]of[['earlier',-1],['later',1]])el(name).addEventListener('click',()=>{const next=moveOrder(order,selected,delta);if(!next)return;history.push({order:[...order],selected});order=next;draw();});
el('undo').addEventListener('click',()=>{const old=history.pop();if(old){order=old.order;selected=old.selected;draw();}});
el('reset').addEventListener('click',()=>{order=circles.map((_,i)=>i);selected=null;history=[];draw();});
function newLayout(){circles=randomCircles(Number(el('count').value));order=circles.map((_,i)=>i);history=[];selected=null;draw();}
el('new').addEventListener('click',newLayout);el('count').addEventListener('change',newLayout);el('language').addEventListener('change',()=>{language=el('language').value;draw();});
draw();root.hidden=false;
