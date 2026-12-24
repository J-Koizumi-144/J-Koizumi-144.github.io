export const WIDTH=10, LIMIT=12;
export const example=[[0,2],[2,4],[5,8],[1,3],[3,6],[7,9]];
export function stack(intervals){
 const tops=Array(WIDTH).fill(0),blocks=[];
 for(const [left,right] of intervals){
  if(!Number.isInteger(left)||!Number.isInteger(right)||left<0||right>=WIDTH||left>right)throw new RangeError('Invalid interval');
  const y=Math.max(...tops.slice(left,right+1));
  blocks.push({left,right,y});for(let x=left;x<=right;x++)tops[x]=y+1;
 }
 return {blocks,height:Math.max(...tops)};
}
export function newState(base=example){return{base:base.map(b=>[...b]),mode:'build',added:0};}
export function sequence(s){const copy=s.mode==='reverse'?[...s.base].reverse():s.base;return [...s.base,...copy.slice(0,s.added)];}
export function change(s,action,interval){
 if(action==='drop'&&s.mode==='build'&&s.base.length<LIMIT){stack([interval]);return{...s,base:[...s.base,[...interval]]};}
 if(action==='drop'&&s.mode!=='build'&&s.added<s.base.length)return{...s,added:s.added+1};
 if(['reverse','same'].includes(action)&&s.mode==='build'&&s.base.length)return{...s,mode:action,added:0};
 if(action==='base'&&s.mode!=='build')return{...s,mode:'build',added:0};
 return null;
}
export function randomBase(count=6){return Array.from({length:count},()=>{const left=Math.floor(Math.random()*WIDTH);return[left,left+Math.floor(Math.random()*(WIDTH-left))];});}
