import{INITIAL,validDirections,simulate,sample,reversed,randomDirections}from'./circle-points-model.mjs';
const root=document.querySelector('#circle-points'),$=id=>root.querySelector('#cp-'+id);
const words={en:{language:'言語',speed:'Playback speed',instruction:'Select the four points that start clockwise.',random:'Random directions',undo:'Undo',reset:'Reset',elapsed:'Elapsed time',seconds:'s',step:'Next second',rewind:'Rewind',comparison:'Initial → current direction',clockwise:'↻ Clockwise',counterclockwise:'↺ Counterclockwise',play:'Play',pause:'Pause',choose:n=>`Clockwise: ${n} / 4`,select:'Select exactly four points to play.',record:'Reversed at 50 s',pending:'The 50-second record will appear here.',none:'None',point:'Point',moving:'Moving points',initial:'initial',current:'current'},ja:{language:'Language',speed:'再生速度',instruction:'最初に時計回りに動く4点を選んでください。',random:'ランダムな向き',undo:'1手戻す',reset:'リセット',elapsed:'経過時間',seconds:'秒',step:'1秒進める',rewind:'巻き戻す',comparison:'最初 → 現在の向き',clockwise:'↻ 時計回り',counterclockwise:'↺ 反時計回り',play:'再生',pause:'一時停止',choose:n=>`時計回り: ${n} / 4`,select:'時計回りの点を4個選んでください。',record:'50秒後に逆向きの点',pending:'50秒後の記録はここに表示されます。',none:'なし',point:'点',moving:'動いている10点',initial:'最初',current:'現在'}};
let initial=[...INITIAL],time=0,lang='en',history=[],frames=simulate(initial),playing=false,raf=0,lastStamp=0;
const arrow=d=>d===1?'↻':'↺',color=d=>d===1?'#b44c3d':'#0072b2';
function save(){history.push({initial:[...initial],time});if(history.length>120)history.shift();}
function rebuild(){frames=validDirections(initial)?simulate(initial):null;}
function stop(){playing=false;cancelAnimationFrame(raf);lastStamp=0;}
for(let i=0;i<10;i++){
 const button=document.createElement('button');button.type='button';button.id='cp-point-'+(i+1);
 button.addEventListener('click',()=>{if(time!==0||playing)return;save();initial[i]*=-1;rebuild();render();});
 button.addEventListener('keydown',e=>{const keys={ArrowRight:1,ArrowLeft:-1,ArrowDown:5,ArrowUp:-5};if(keys[e.key]){e.preventDefault();$('point-'+((i+keys[e.key]+10)%10+1)).focus();}});
 $('initial').append(button);
 const card=document.createElement('div');card.className='cp-card';card.id='cp-card-'+(i+1);$('comparison').append(card);
}
function render(){
 const w=words[lang],current=frames?sample(frames,time):{positions:Array.from({length:10},(_,i)=>i*10),directions:initial};
 root.lang=lang;root.dataset.time=String(time);root.dataset.valid=String(!!frames);
 root.querySelectorAll('[data-label]').forEach(e=>e.textContent=w[e.dataset.label]);
 $('speed').setAttribute('aria-label',w.speed);$('circle').setAttribute('aria-label',w.moving);
 $('selection').textContent=w.choose(initial.filter(d=>d===1).length)+(frames?'':' — '+w.select);
 initial.forEach((d,i)=>{const b=$('point-'+(i+1));b.textContent=`${i+1} ${arrow(d)}`;b.setAttribute('aria-pressed',String(d===1));b.setAttribute('aria-label',`${w.point} ${i+1}: ${d===1?w.clockwise:w.counterclockwise}`);b.disabled=playing||time!==0;});
 $('play').textContent=playing?w.pause:w.play;$('play').disabled=!frames||time>=50;
 $('step').disabled=!frames||playing||time>=50;$('rewind').disabled=playing||time===0;
 $('undo').disabled=playing||!history.length;$('reset').disabled=playing;$('random').disabled=playing;
 $('time').textContent=(Math.floor(time*10)/10).toFixed(1);
 let svg='<circle cx="220" cy="220" r="145" fill="none" stroke="#aaa" stroke-width="2"/>';
 current.positions.forEach((p,i)=>{
  const a=p*Math.PI/50-Math.PI/2,x=220+145*Math.cos(a),y=220+145*Math.sin(a),radius=i%2===0?173:201,lx=220+radius*Math.cos(a),ly=220+radius*Math.sin(a),d=current.directions[i];
  svg+=`<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="#ccc"/><circle cx="${x}" cy="${y}" r="7" fill="${color(d)}" stroke="white" stroke-width="1.5"/><text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" fill="${color(d)}">${i+1}${arrow(d)}</text>`;
 });
 $('circle').innerHTML=svg;
 current.directions.forEach((d,i)=>{const c=$('card-'+(i+1));c.dataset.reversed=String(d!==initial[i]);c.setAttribute('aria-label',`${w.point} ${i+1}: ${w.initial} ${initial[i]===1?w.clockwise:w.counterclockwise}, ${w.current} ${d===1?w.clockwise:w.counterclockwise}`);c.innerHTML=`<strong>${i+1}</strong><span><b class="${initial[i]===1?'cp-cw':'cp-ccw'}">${arrow(initial[i])}</b>→<b class="${d===1?'cp-cw':'cp-ccw'}">${arrow(d)}</b></span>`;});
 const record=time===50?reversed(initial,current.directions):null;
 $('record').textContent=record?`${w.record}: ${record.join(', ')||w.none}`:w.pending;
}
function tick(stamp){if(!playing)return;if(lastStamp)time=Math.min(50,time+(stamp-lastStamp)/1000*Number($('speed').value));lastStamp=stamp;if(time>=50)stop();render();if(playing)raf=requestAnimationFrame(tick);}
$('language').addEventListener('change',()=>{lang=$('language').value;render();});
$('play').addEventListener('click',()=>{if(playing){stop();render();return;}if(!frames||time>=50)return;save();playing=true;lastStamp=0;render();raf=requestAnimationFrame(tick);});
$('step').addEventListener('click',()=>{if(!frames||playing||time>=50)return;save();time=Math.min(50,Math.floor(time+1e-7)+1);render();});
$('rewind').addEventListener('click',()=>{if(playing||time===0)return;save();time=0;render();});
$('undo').addEventListener('click',()=>{if(playing||!history.length)return;({initial,time}=history.pop());rebuild();render();});
$('reset').addEventListener('click',()=>{stop();initial=[...INITIAL];time=0;history=[];rebuild();render();});
$('random').addEventListener('click',()=>{if(playing)return;save();initial=randomDirections();time=0;rebuild();render();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();render();}});
render();root.hidden=false;
