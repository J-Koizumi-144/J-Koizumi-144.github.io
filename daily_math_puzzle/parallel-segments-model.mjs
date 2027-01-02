export function points(n) {
  if (!Number.isInteger(n) || n < 2 || n > 8) throw new RangeError('n');
  return Array.from({length: 2*n}, (_, i) => ({x: Math.sin(i*Math.PI/n), y: -Math.cos(i*Math.PI/n)}));
}
export function direction(a,b,n) {
  const p=points(n);
  if (!Number.isInteger(a)||!Number.isInteger(b)||a===b||!p[a]||!p[b]) throw new RangeError('vertices');
  let angle=Math.atan2(p[b].y-p[a].y,p[b].x-p[a].x);
  angle=(angle+Math.PI)%Math.PI;
  return Math.round(angle*(2*n)/Math.PI)%(2*n);
}
export function groups(colors) {
  const n=colors.length/2;points(n);
  if(colors.some(c=>c!=='r'&&c!=='b')||colors.filter(c=>c==='r').length!==n)throw new RangeError('colors');
  const result=Array.from({length:2*n},()=>[]);
  for(let a=0;a<2*n;a++)for(let b=a+1;b<2*n;b++)if(colors[a]!==colors[b])result[direction(a,b,n)].push([a,b]);
  return result;
}
export function swap(colors,a,b){
  if(!Number.isInteger(a)||!Number.isInteger(b)||!colors[a]||!colors[b]||colors[a]===colors[b])return null;
  const result=[...colors];[result[a],result[b]]=[result[b],result[a]];return result;
}
export function randomColors(n,rng=Math.random){
  points(n);const c=Array(n).fill('r').concat(Array(n).fill('b'));
  for(let i=c.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[c[i],c[j]]=[c[j],c[i]];}return c;
}
