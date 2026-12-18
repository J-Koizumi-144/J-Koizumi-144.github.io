export function createGame(upper,lower){
 if(upper.length!==lower.length||upper.length<1||upper.length>6||[upper,lower].some(a=>a.some((x,i)=>!Number.isFinite(x)||x<0||x>100||(i>0&&x<=a[i-1]))))throw Error('Invalid marks');
 return {upper:[...upper],lower:[...lower],birds:upper.map((_,i)=>({row:0,spot:i})),order:[],returned:0};
}
export function nextBird(s){return s.order.length<s.upper.length?null:s.returned<s.upper.length?s.order[s.order.length-1-s.returned]:null;}
export function candidates(s,bird){
 if(!Number.isInteger(bird)||!s.birds[bird]||s.returned===s.upper.length)return [];
 const out=s.order.length<s.upper.length;if(out?s.order.includes(bird):nextBird(s)!==bird)return [];
 const b=s.birds[bird],row=1-b.row,marks=row?s.lower:s.upper,x=(b.row?s.lower:s.upper)[b.spot];
 const free=marks.map((v,i)=>({i,d:Math.abs(v-x)})).filter(o=>!s.birds.some(b=>b.row===row&&b.spot===o.i));
 const d=Math.min(...free.map(o=>o.d));return free.filter(o=>Math.abs(o.d-d)<1e-9).map(o=>o.i);
}
export function fly(s,bird,spot){if(!candidates(s,bird).includes(spot))throw Error('Invalid flight');const t=structuredClone(s),out=t.order.length<t.upper.length;t.birds[bird]={row:out?1:0,spot};if(out)t.order.push(bird);else t.returned++;return t;}
export function randomMarks(n,rng=Math.random){const a=Array.from({length:n},()=>rng()).sort((a,b)=>a-b);return a.map((v,i)=>Math.round(i*12+v*(100-12*(n-1))));}
