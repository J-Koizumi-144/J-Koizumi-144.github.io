export const initialBooks = [4,1,2,1,1,3];
export function moveBooks(counts, selected, direction) {
  if (!Array.isArray(counts) || counts.length < 2 || !counts.every(x=>Number.isInteger(x)&&x>0) || ![-1,1].includes(direction)) return null;
  const chosen = [...new Set(selected)];
  if (!chosen.length || chosen.some(i=>!Number.isInteger(i)||i<0||i>=counts.length||i+direction<0||i+direction>=counts.length)) return null;
  const next=counts.slice();
  for(const i of chosen){next[i]--;next[i+direction]++;}
  return next.every(x=>x>=1)?next:null;
}
export const equalBooks = counts => counts.every(x=>x===counts[0]);
export const rotateBooks = counts => [...counts.slice(1),counts[0]];
export function randomBooks(n, random=Math.random){
  if(!Number.isInteger(n)||n<2||n>6) throw new RangeError('Invalid stack count');
  const counts=Array(n).fill(1);
  for(let i=0;i<n;i++) counts[Math.min(n-1,Math.floor(random()*n))]++;
  if(equalBooks(counts)){counts[0]++;counts[1]--;}
  return counts;
}
