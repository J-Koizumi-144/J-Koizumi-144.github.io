export function sideOf(n,edges,index){
 const seen=new Set([edges[index][0]]), queue=[edges[index][0]];
 for(const v of queue) for(let j=0;j<edges.length;j++) if(j!==index){const [a,b]=edges[j];const w=a===v?b:b===v?a:-1;if(w>=0&&!seen.has(w)){seen.add(w);queue.push(w);}}
 return [...seen];
}
export function validInitial(colors,edges){
 const n=colors.length;
 return colors.every(c=>c===0||c===1)&&colors.reduce((a,b)=>a+b,0)===n/2&&edges.every((_,i)=>Math.abs(sideOf(n,edges,i).reduce((sum,v)=>sum+(colors[v]?1:-1),0))<=1);
}
export function generate(n,random=Math.random){
 if(![2,4,6,8,10,12].includes(n))throw new Error('Invalid room count');
 const cols=Math.min(3,n), candidates=[];
 for(let v=0;v<n;v++){if(v%cols<cols-1&&v+1<n)candidates.push([v,v+1]);if(v+cols<n)candidates.push([v,v+cols]);}
 for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
 const parent=Array.from({length:n},(_,i)=>i),root=v=>parent[v]===v?v:(parent[v]=root(parent[v])),edges=[];
 for(const [a,b]of candidates)if(root(a)!==root(b)){parent[root(a)]=root(b);edges.push([a,b]);}
 const choices=[];
 for(let mask=0;mask<2**n;mask++){const c=Array.from({length:n},(_,i)=>(mask>>i)&1);if(validInitial(c,edges))choices.push(c);}
 return {edges,colors:choices[Math.floor(random()*choices.length)]};
}
export function createState(colors,edges){return {initial:[...colors],colors:[...colors],edges:edges.map(e=>[...e]),used:edges.map(()=>false)};}
export function canMove(state,i){const e=state.edges[i];return !!e&&!state.used[i]&&(state.colors[e[0]]===1||state.colors[e[1]]===1);}
export function move(state,i){if(!canMove(state,i))return null;const next={...state,colors:[...state.colors],used:[...state.used]};const[a,b]=state.edges[i];[next.colors[a],next.colors[b]]=[next.colors[b],next.colors[a]];next.used[i]=true;return next;}
export function complete(state){return state.used.every(Boolean)&&state.colors.every((c,i)=>c!==state.initial[i]);}
