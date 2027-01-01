import {createState,segment,flip,stats} from './diagonal-flips-model.mjs';
const root=document.querySelector('#diagonal-flips');
if(root){
  const el=id=>document.getElementById('df-'+id);
  let state=createState(),history=[],selected=null,direction='h',lang='en';
  const words={en:{instruction:'Choose the left or top square of a segment, then flip.',horizontal:'Horizontal →',vertical:'Vertical ↓',flip:'Flip',clear:'Clear selection',undo:'Undo',reset:'Reset',moves:'Moves',missing:'White on diagonal',outside:'Black off diagonal',choose:'Select a starting square.',invalid:'This segment extends beyond the grid.',ready:'Selected squares: ',complete:'Only the diagonal is black.',board:'Grid',directions:'Direction',white:'white',black:'black',diagonal:', diagonal'},ja:{instruction:'区間の左端か上端のマスを選び，反転します．',horizontal:'横 →',vertical:'縦 ↓',flip:'反転',clear:'選択解除',undo:'1手戻す',reset:'リセット',moves:'手数',missing:'対角線上の白マス',outside:'対角線外の黒マス',choose:'始点のマスを選んでください．',invalid:'区間が方眼からはみ出します．',ready:'選択したマス：',complete:'対角線だけが黒くなりました．',board:'方眼',directions:'方向',white:'白',black:'黒',diagonal:'，対角線上'}};
  function lengths(){el('length').replaceChildren(...Array.from({length:state.n},(_,i)=>new Option(String(i+1),String(i+1))));el('length').value=String(state.k);}
  function render(){
    const w=words[lang],focus=document.activeElement?.id,cells=segment(state.n,state.k,selected,direction),s=stats(state);
    root.lang=lang;el('language-label').textContent=lang==='en'?'言語':'Language';
    for(const key of ['instruction','horizontal','vertical','flip','clear','undo','reset'])el(key).textContent=w[key];
    for(const key of ['moves','missing','outside'])el(key+'-label').textContent=w[key];
    el('moves').textContent=state.moves;el('missing').textContent=s.missing;el('outside').textContent=s.outside;
    el('directions').setAttribute('aria-label',w.directions);
    el('horizontal').setAttribute('aria-pressed',String(direction==='h'));el('vertical').setAttribute('aria-pressed',String(direction==='v'));
    const board=el('board');board.style.setProperty('--n',state.n);board.dataset.complete=String(s.complete);board.setAttribute('aria-label',`${w.board} ${state.n} × ${state.n}`);
    board.replaceChildren(...state.board.map((black,i)=>{
      const b=document.createElement('button'),r=Math.floor(i/state.n),c=i%state.n;b.type='button';b.className='df-cell';b.id='df-cell-'+i;b.dataset.index=i;b.dataset.black=String(Boolean(black));b.dataset.diagonal=String(r===c);b.dataset.start=String(i===selected);b.setAttribute('aria-pressed',String(cells.includes(i)));b.setAttribute('aria-label',lang==='en'?`Row ${r+1}, column ${c+1}, ${black?w.black:w.white}${r===c?w.diagonal:''}`:`${r+1}行${c+1}列，${black?w.black:w.white}${r===c?w.diagonal:''}`);return b;
    }));
    el('flip').disabled=cells.length===0;el('clear').disabled=selected===null;el('undo').disabled=history.length===0;
    el('message').textContent=s.complete?w.complete:selected===null?w.choose:cells.length?w.ready+cells.length:w.invalid;el('message').dataset.state=s.complete?'complete':selected!==null&&!cells.length?'blocked':'';
    if(focus?.startsWith('df-cell-'))document.getElementById(focus)?.focus({preventScroll:true});
  }
  function reset(){state=createState(state.n,state.k);history=[];selected=null;render();}
  el('language').addEventListener('change',e=>{lang=e.target.value;render();});
  el('size').addEventListener('change',e=>{state=createState(Number(e.target.value),Math.min(state.k,Number(e.target.value)));lengths();reset();});
  el('length').addEventListener('change',e=>{state=createState(state.n,Number(e.target.value));reset();});
  for(const [name,value]of[['horizontal','h'],['vertical','v']])el(name).addEventListener('click',()=>{direction=value;render();});
  el('board').addEventListener('click',e=>{const b=e.target.closest('.df-cell');if(b){selected=Number(b.dataset.index);render();}});
  el('board').addEventListener('keydown',e=>{const b=e.target.closest('.df-cell');if(!b)return;const i=Number(b.dataset.index),r=Math.floor(i/state.n),c=i%state.n;let next=i;if(e.key==='ArrowLeft'&&c>0)next--;if(e.key==='ArrowRight'&&c<state.n-1)next++;if(e.key==='ArrowUp'&&r>0)next-=state.n;if(e.key==='ArrowDown'&&r<state.n-1)next+=state.n;if(e.key.startsWith('Arrow')){e.preventDefault();document.getElementById('df-cell-'+next).focus();}});
  el('flip').addEventListener('click',()=>{const next=flip(state,selected,direction);if(next){history.push({state,selected,direction});state=next;selected=null;render();}});
  el('clear').addEventListener('click',()=>{selected=null;render();});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'){selected=null;render();}});
  el('undo').addEventListener('click',()=>{const prev=history.pop();if(prev){({state,selected,direction}=prev);render();}});
  el('reset').addEventListener('click',reset);
  lengths();render();root.hidden=false;
}
