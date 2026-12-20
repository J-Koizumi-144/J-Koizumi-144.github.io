export const initialPoints = [
 {x:0.06,y:0.52,c:'r'},{x:0.18,y:0.18,c:'r'},{x:0.40,y:0.69,c:'r'},{x:0.84,y:0.26,c:'r'},{x:0.97,y:0.40,c:'r'},
 {x:0.29,y:0.92,c:'b'},{x:0.51,y:0.57,c:'b'},{x:0.65,y:0.08,c:'b'},{x:0.72,y:0.80,c:'b'},{x:0.88,y:0.96,c:'b'}];
const between=(v,a,b)=>v>=Math.min(a,b)&&v<=Math.max(a,b);
export function intersections(points,pairs){const hits=[];for(let i=0;i<pairs.length;i++)for(let j=i+1;j<pairs.length;j++){
 const [r,b]=pairs[i].map(k=>points[k]),[s,t]=pairs[j].map(k=>points[k]);
 if(between(t.x,r.x,b.x)&&between(r.y,s.y,t.y))hits.push({x:t.x,y:r.y,i,j});
 if(between(b.x,s.x,t.x)&&between(s.y,r.y,b.y))hits.push({x:b.x,y:s.y,i,j});
}return hits;}
export function connect(points,pairs,a,b){if(!Number.isInteger(a)||!Number.isInteger(b)||!points[a]||!points[b]||points[a].c===points[b].c)return null;
 const r=points[a].c==='r'?a:b,bl=r===a?b:a;return [...pairs.filter(p=>!p.includes(r)&&!p.includes(bl)),[r,bl]];}
export function generate(n,random=Math.random){if(!Number.isInteger(n)||n<1||n>8)throw new RangeError('size');
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const count=2*n;let ys;for(let t=0;t<20000;t++){ys=shuffle(Array.from({length:count},(_,i)=>i));let ok=true;for(let i=0;i<count;i++)for(let j=i+1;j<count;j++)if(Math.hypot(i-j,ys[i]-ys[j])/(count-1)<0.18)ok=false;if(ok)break;}
 const colors=shuffle(Array.from({length:count},(_,i)=>i<n?'r':'b'));return ys.map((y,x)=>({x:count===2?0.2+0.6*x:x/(count-1),y:count===2?0.2+0.6*y:y/(count-1),c:colors[x]}));}
