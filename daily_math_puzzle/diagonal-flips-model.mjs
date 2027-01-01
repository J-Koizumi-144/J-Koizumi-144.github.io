export function createState(n=4,k=3){
  if(!Number.isInteger(n)||n<1||n>6||!Number.isInteger(k)||k<1||k>n)throw new RangeError('Invalid size');
  return {n,k,board:Array(n*n).fill(0),moves:0};
}
export function segment(n,k,start,direction){
  if(!Number.isInteger(start)||start<0||start>=n*n||!Number.isInteger(k)||k<1||k>n||!['h','v'].includes(direction))return [];
  const r=Math.floor(start/n),c=start%n;
  if((direction==='h'?c:r)+k>n)return [];
  return Array.from({length:k},(_,i)=>start+i*(direction==='h'?1:n));
}
export function flip(state,start,direction){
  const cells=segment(state.n,state.k,start,direction);
  if(!cells.length)return null;
  const board=state.board.slice();for(const i of cells)board[i]^=1;
  return {...state,board,moves:state.moves+1};
}
export function stats(state){
  let missing=0,outside=0;
  for(let r=0;r<state.n;r++)for(let c=0;c<state.n;c++){
    if(r===c)missing+=1-state.board[r*state.n+c];else outside+=state.board[r*state.n+c];
  }
  return {missing,outside,complete:missing===0&&outside===0};
}
