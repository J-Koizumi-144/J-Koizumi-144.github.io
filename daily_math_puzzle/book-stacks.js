import {initialBooks,moveBooks,equalBooks,rotateBooks,randomBooks} from './book-stacks-model.mjs';
const root=document.querySelector('#book-stacks'), $=id=>root.querySelector('#bs-'+id);
let lang='en', source=initialBooks.slice(), mode=0, games=[];
const words={en:{size:'Stacks',new:'New arrangement',language:'言語',mode:'Starting row',original:'Original row',shifted:'Leftmost moved to right',instruction:'Select the stacks that send a book, then choose a direction.',left:'← Move left',right:'Move right →',clear:'Clear selection',undo:'Undo',reset:'Reset this row',initial:'Initial counts',moves:'Moves',other:'Other row',equal:'All stacks are equal.',select:'Select one or more stacks.',blocked:'That selection cannot move: no stack may become empty or send beyond an end.',ready:'Choose an available direction.',stack:(i,n)=>`Stack ${i}: ${n} books`},ja:{size:'山の数',new:'新しい配置',language:'Language',mode:'初めの並び',original:'元の並び',shifted:'左端を右端に置いた並び',instruction:'本を出す山を選び、移す方向のボタンを押します。',left:'← 左へ移す',right:'右へ移す →',clear:'選択解除',undo:'1手戻す',reset:'この並びをリセット',initial:'初めの冊数',moves:'操作回数',other:'もう一方の並び',equal:'すべての山の冊数がそろいました。',select:'山を一つ以上選んでください。',blocked:'選んだ山では移せません。空の山や、端の外へ出す移動は認められません。',ready:'移せる方向を選んでください。',stack:(i,n)=>`${i}番の山：${n}冊`}};
function start(){games=[source,rotateBooks(source)].map(a=>({initial:a.slice(),counts:a.slice(),selected:[],history:[]}));render();}
function render(){
 const g=games[mode],t=words[lang],focus=document.activeElement?.dataset?.stack;
 root.lang=lang; root.querySelectorAll('[data-bs]').forEach(e=>e.textContent=t[e.dataset.bs]);
 $('mode').options[0].textContent=t.original;$('mode').options[1].textContent=t.shifted;
 $('initial').textContent=g.initial.join(' · ');
 $('moves').textContent=String(g.history.length);$('other').textContent=String(games[1-mode].history.length);
 $('board').classList.toggle('complete',equalBooks(g.counts));$('board').setAttribute('aria-label',t.mode);
 $('board').replaceChildren(...g.counts.map((n,i)=>{
  const b=document.createElement('button');b.type='button';b.className='bs-stack';b.dataset.stack=i;b.setAttribute('aria-pressed',String(g.selected.includes(i)));b.setAttribute('aria-label',t.stack(i+1,n));
  const index=document.createElement('span');index.className='bs-index';index.textContent=String(i+1);
  const books=document.createElement('span');books.className='bs-books';books.setAttribute('aria-hidden','true');
  for(let k=0;k<n;k++){const book=document.createElement('span');book.className='bs-book';book.style.setProperty('--book-color',['#258e94','#d9903c','#7b9c56','#b9675a'][(i+k)%4]);books.append(book);}
  const count=document.createElement('b');count.className='bs-count';count.textContent=String(n);b.append(index,books,count);
  b.onclick=()=>{g.selected=g.selected.includes(i)?g.selected.filter(x=>x!==i):[...g.selected,i];render();};
  b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const next=(i+(e.key==='ArrowRight'?1:-1)+g.counts.length)%g.counts.length;$('board').querySelector(`[data-stack="${next}"]`).focus();}};
  return b;
 }));
 if(focus!==undefined)$('board').querySelector(`[data-stack="${focus}"]`)?.focus();
 $('left').disabled=!moveBooks(g.counts,g.selected,-1);$('right').disabled=!moveBooks(g.counts,g.selected,1);
 $('undo').disabled=!g.history.length;$('clear').disabled=!g.selected.length;
 $('status').textContent=equalBooks(g.counts)?t.equal:!g.selected.length?t.select:$('left').disabled&&$('right').disabled?t.blocked:t.ready;
}
for(const [id,dir] of [['left',-1],['right',1]]) $(id).onclick=()=>{const g=games[mode],next=moveBooks(g.counts,g.selected,dir);if(!next)return;g.history.push(g.counts.slice());g.counts=next;g.selected=[];render();};
$('undo').onclick=()=>{const g=games[mode];if(g.history.length){g.counts=g.history.pop();g.selected=[];render();}};
$('reset').onclick=()=>{const g=games[mode];g.counts=g.initial.slice();g.selected=[];g.history=[];render();};
$('clear').onclick=()=>{games[mode].selected=[];render();};
$('mode').onchange=()=>{mode=Number($('mode').value);render();};
$('language').onchange=()=>{lang=$('language').value;render();};
$('new').onclick=$('size').onchange=()=>{source=randomBooks(Number($('size').value));start();};
start();root.hidden=false;
