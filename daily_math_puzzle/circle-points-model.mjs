export const INITIAL = [1,1,-1,-1,1,-1,-1,1,-1,-1];
export function validDirections(d) {
  return Array.isArray(d) && d.length===10 && d.every(x=>x===1||x===-1) && d.filter(x=>x===1).length===4;
}
export function simulate(d) {
  if(!validDirections(d)) throw new RangeError('Choose exactly four clockwise points.');
  const frames=[{positions:Array.from({length:10},(_,i)=>10*i),directions:[...d],collisions:[]}];
  for(let t=1;t<=50;t++) {
    const prev=frames[t-1],positions=prev.positions.map((x,i)=>(x+prev.directions[i]+100)%100),directions=[...prev.directions],groups=new Map(),collisions=[];
    positions.forEach((x,i)=>{if(!groups.has(x))groups.set(x,[]);groups.get(x).push(i);});
    for(const group of groups.values())if(group.length===2){for(const i of group)directions[i]*=-1;collisions.push(group);}
    frames.push({positions,directions,collisions});
  }
  return frames;
}
export function sample(frames,time) {
  if(!Number.isFinite(time)||time<0||time>50)throw new RangeError('Time must be between 0 and 50.');
  const frame=frames[Math.floor(time)],fraction=time-Math.floor(time);
  return {...frame,positions:frame.positions.map((x,i)=>(x+fraction*frame.directions[i]+100)%100)};
}
export function reversed(initial,directions){return directions.flatMap((d,i)=>d!==initial[i]?[i+1]:[]);}
export function randomDirections(random=Math.random) {
  const indices=Array.from({length:10},(_,i)=>i);
  for(let i=9;i>0;i--){const j=Math.floor(random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]];}
  return indices.map((_,i)=>indices.slice(0,4).includes(i)?1:-1);
}
