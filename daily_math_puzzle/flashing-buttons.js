import {makeSchedule, eventsAt, inspectSchedule, timeline} from './flashing-buttons-model.mjs';
const root = document.querySelector('#flashing-buttons');
const el = name => document.querySelector('#fb-' + name);
const words = {
  en: {language:'言語',blue:'Blue buttons',period:'Period T (s)',instruction:'Choose the first press time for each button.',undo:'Undo',reset:'Reset',random:'Random times',time:'Time',seconds:'s',play:'Play',pause:'Pause',step:'Next second',rewind:'Rewind',timeline:'Flash times: first two periods',note:'Numbers are seconds. ×2, ×3, … mark simultaneous flashes.',red:'Red',blueOne:'Blue',first:'First press (s)',clear:'No overlapping flashes',overlap:'Recurring overlap slots',pressed:'Pressed',none:'None',end:'End of two periods',flash:'flashes',from:'from buttons'},
  ja: {language:'Language',blue:'青いボタン',period:'周期 T（秒）',instruction:'各ボタンを最初に押す時刻を選んでください。',undo:'1手戻す',reset:'リセット',random:'時刻をランダムに',time:'時刻',seconds:'秒',play:'再生',pause:'一時停止',step:'1秒進む',rewind:'最初に戻る',timeline:'発光時刻：最初の2周期',note:'数字は秒数。×2、×3、… は同時に重なる光の数です。',red:'赤',blueOne:'青',first:'最初に押す時刻（秒）',clear:'光の重なりなし',overlap:'繰り返し中の重なり箇所',pressed:'押したボタン',none:'なし',end:'2周期の再生終了',flash:'個の光',from:'押したボタン'}
};
let lang = 'en', schedule = makeSchedule(), initial = structuredClone(schedule), history = [], time = -1, timer = null;
const t = key => words[lang][key];
const name = i => `${i + 1} (${i === 0 ? t('red') : t('blueOne')})`;
function options(select, min, max, selected) {select.replaceChildren(...Array.from({length:max-min+1},(_,i)=>new Option(String(min+i),String(min+i),false,min+i===selected)));}
options(el('size'),2,8,3); options(el('period'),1,24,6);
function stop() {if(timer !== null) clearInterval(timer); timer=null;}
function rewind() {stop(); time=-1;}
function remember() {history.push(structuredClone(schedule)); rewind();}
function updatePlayback() {
  const current = time < 0 ? schedule.starts.map(()=>[]) : eventsAt(schedule,time);
  el('time').textContent = time < 0 ? '—' : String(time);
  el('play').textContent = t(timer === null ? 'play':'pause');
  el('step').disabled = timer !== null || time >= 2*schedule.period-1;
  el('play').disabled = timer === null && time >= 2*schedule.period-1;
  el('rewind').disabled = time < 0;
  const pressed = time < 0 ? [] : schedule.starts.flatMap((s,i)=>time>=s&&(time-s)%schedule.period===0?[i+1]:[]);
  el('current').textContent = `${t('pressed')}: ${pressed.join(', ') || t('none')}${time===2*schedule.period-1?' · '+t('end'):''}`;
  schedule.starts.forEach((_,i)=>{el('lamp-'+i).dataset.on=String(current[i].length>0);el('count-'+i).textContent=`${current[i].length} ${t('flash')}`;});
  root.querySelectorAll('.fb-event').forEach(e=>e.dataset.current=String(+e.dataset.time===time));
}
function render() {
  const focus = document.activeElement?.id;
  root.lang = lang;
  root.querySelectorAll('[data-label]').forEach(e=>e.textContent=t(e.dataset.label));
  el('size').value=String(schedule.n);el('period').value=String(schedule.period);
  el('buttons').replaceChildren(...schedule.starts.map((start,i)=>{
    const card=document.createElement('div');card.className='fb-card';
    const lamp=document.createElement('div');lamp.id='fb-lamp-'+i;lamp.className='fb-lamp';lamp.dataset.red=String(i===0);lamp.textContent=i+1;lamp.setAttribute('aria-label',name(i));card.append(lamp);
    const label=document.createElement('label');label.textContent=t('first');
    const select=document.createElement('select');select.id='fb-start-'+i;select.setAttribute('aria-label',`${name(i)}: ${t('first')}`);options(select,0,schedule.period-1,start);label.append(select);card.append(label);
    const count=document.createElement('span');count.id='fb-count-'+i;count.className='fb-count';card.append(count);
    select.addEventListener('change',()=>{const value=+select.value;if(value===schedule.starts[i])return;remember();schedule.starts[i]=value;render();});
    return card;
  }));
  const info=inspectSchedule(schedule);root.dataset.valid=String(info.valid);el('status').textContent=info.valid?t('clear'):`${t('overlap')}: ${info.collisionSlots}`;
  el('undo').disabled=history.length===0;
  const frames=timeline(schedule);
  el('timeline').replaceChildren(...schedule.starts.map((_,i)=>{
    const row=document.createElement('div');row.className='fb-row';const heading=document.createElement('h4');heading.textContent=name(i);row.append(heading);
    for(let cycle=0;cycle<2;cycle++){
      const group=document.createElement('div');group.className='fb-cycle';const range=document.createElement('span');range.className='fb-range';range.textContent=`${cycle*schedule.period}–${(cycle+1)*schedule.period-1} ${t('seconds')}`;group.append(range);
      const times=document.createElement('div');times.className='fb-times';
      for(let j=cycle*schedule.period;j<(cycle+1)*schedule.period;j++){
        const sources=frames[j][i];if(!sources.length)continue;
        const chip=document.createElement('span');chip.className='fb-event';chip.dataset.time=String(j);chip.dataset.overlap=String(sources.length>1);chip.textContent=String(j)+(sources.length>1?' ×'+sources.length:'');chip.title=`${j} ${t('seconds')}: ${t('from')} ${sources.map(x=>x+1).join(', ')}`;times.append(chip);
      }
      if(!times.childElementCount)times.textContent='—';group.append(times);row.append(group);
    }return row;
  }));
  updatePlayback();if(focus)document.getElementById(focus)?.focus({preventScroll:true});
}
function step() {if(time<2*schedule.period-1)time++;if(time>=2*schedule.period-1)stop();updatePlayback();}
el('language').addEventListener('change',e=>{lang=e.target.value;render();});
for(const id of['size','period'])el(id).addEventListener('change',()=>{rewind();schedule=makeSchedule(+el('size').value,+el('period').value);initial=structuredClone(schedule);history=[];render();});
el('undo').addEventListener('click',()=>{if(!history.length)return;rewind();schedule=history.pop();render();});
el('reset').addEventListener('click',()=>{rewind();schedule=structuredClone(initial);history=[];render();});
el('random').addEventListener('click',()=>{remember();schedule.starts=schedule.starts.map(()=>Math.floor(Math.random()*schedule.period));render();});
el('rewind').addEventListener('click',()=>{rewind();updatePlayback();});
el('step').addEventListener('click',step);
el('play').addEventListener('click',()=>{if(timer!==null){stop();updatePlayback();return;}timer=setInterval(step,1000);step();});
window.addEventListener('pagehide',stop);
render();root.hidden=false;
