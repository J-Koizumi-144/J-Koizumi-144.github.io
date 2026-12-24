import{WIDTH,LIMIT,example,stack,newState,sequence,change,randomBase}from'./falling-blocks-model.mjs';
const root=document.querySelector('#falling-blocks'),id=x=>document.querySelector('#fb-'+x);
let state=newState(),initial=example.map(x=>[...x]),history=[],lang='en';
const text={en:{language:'言語',left:'Left column',right:'Right column',drop:'Drop one block',reverse:'Copy in reverse',same:'Copy in same order',base:'Back to first set',undo:'Undo',reset:'Reset',clear:'Empty board',random:'Random first set',first:'First-set height',current:'Current height',count:'Blocks dropped',help:'Choose the left and right columns, then drop a block.',build:'Building the first set',reversing:'Adding copies in reverse order',copying:'Adding copies in the same order',done:'All copies dropped',limit:'First set: up to 12 blocks',invalid:'Choose the left column at or before the right column.',board:'Stack of blocks; numbers show the original drop order',next:'Next copy'},ja:{language:'Language',left:'左端の列',right:'右端の列',drop:'1個落とす',reverse:'逆順で積み足す',same:'同じ順で積み足す',base:'最初の一組へ戻る',undo:'1手戻す',reset:'リセット',clear:'空の盤面',random:'最初の一組をランダムに',first:'一組目の高さ',current:'現在の高さ',count:'落とした個数',help:'左右の端の列を選び，ブロックを落とします。',build:'最初の一組を作成中',reversing:'逆順で積み足し中',copying:'同じ順で積み足し中',done:'積み足し完了',limit:'最初の一組は12個まで',invalid:'左端が右端より右になっています。',board:'積み上げたブロック。数字は最初に落とした順番',next:'次のブロック'}};
const colors=['#afd7ed','#f5c58a','#b7d9b1','#cdb9df','#e9a9ae','#e8d78c'];
function render(){
 const t=text[lang],seq=sequence(state),result=stack(seq),first=stack(state.base).height,rows=Math.max(6,result.height+1),cell=40,bottom=rows*cell+12;
 root.lang=lang;root.querySelectorAll('[data-fb]').forEach(e=>e.textContent=t[e.dataset.fb]);
 id('board').setAttribute('viewBox',`0 0 440 ${bottom+30}`);id('board').setAttribute('aria-label',t.board);
 let svg='';for(let x=0;x<=WIDTH;x++)svg+=`<path d="M${20+x*cell} 12V${bottom}" stroke="#d7dce0"/>`;
 for(let y=0;y<=rows;y++)svg+=`<path d="M20 ${12+y*cell}H420" stroke="#d7dce0"/>`;
 result.blocks.forEach((b,i)=>{const j=i<state.base.length?i:(state.mode==='reverse'?2*state.base.length-1-i:i-state.base.length),x=20+b.left*cell,y=bottom-(b.y+1)*cell;svg+=`<g><rect x="${x+1}" y="${y+1}" width="${(b.right-b.left+1)*cell-2}" height="38" rx="3" fill="${colors[j%colors.length]}" stroke="#354654" stroke-width="2" ${i>=state.base.length?'stroke-dasharray="5 3"':''}/><text x="${x+(b.right-b.left+1)*20}" y="${y+26}" text-anchor="middle" fill="#172d3c" font-size="23">${j+1}</text></g>`;});
 for(let x=0;x<WIDTH;x++)svg+=`<text x="${40+x*40}" y="${bottom+24}" text-anchor="middle" font-size="19" fill="#455766">${x+1}</text>`;
 svg+=`<path d="M20 ${bottom}H420" stroke="#354654" stroke-width="3"/>`;id('board').innerHTML=svg;
 id('first').textContent=first;id('current').textContent=result.height;id('count').textContent=seq.length;
 const build=state.mode==='build',done=!build&&state.added===state.base.length;
 id('status').textContent=build?(state.base.length===LIMIT?t.limit:t.build):(done?t.done:(state.mode==='reverse'?t.reversing:t.copying));
 id('drop').disabled=build?(state.base.length>=LIMIT||+id('left').value>+id('right').value):done;
 for(const x of['left','right'])id(x).disabled=!build;
 for(const x of['reverse','same'])id(x).disabled=!build||!state.base.length;
 id('base').disabled=build;id('undo').disabled=!history.length;
 id('next').textContent=build?'—':done?'—':String(state.mode==='reverse'?state.base.length-state.added:state.added+1);
 root.hidden=false;
}
function act(action){const next=change(state,action,[+id('left').value-1,+id('right').value-1]);if(next){history.push(structuredClone(state));state=next;render();}}
for(const action of['drop','reverse','same','base'])id(action).addEventListener('click',()=>act(action));
id('undo').addEventListener('click',()=>{if(history.length){state=history.pop();render();}});
id('reset').addEventListener('click',()=>{state=newState(initial);history=[];render();});
for(const action of['clear','random'])id(action).addEventListener('click',()=>{initial=action==='clear'?[]:randomBase();state=newState(initial);history=[];render();});
id('language').addEventListener('change',e=>{lang=e.target.value;render();});
for(const x of['left','right'])id(x).addEventListener('change',()=>{render();if(+id('left').value>+id('right').value)id('status').textContent=text[lang].invalid;});
render();
