export const copy = a => a.map(row => [...row]);
export function rectangle(a,b){return [Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])];}
export function allowed(board,initial,a,b){
 if(!a||!b)return false;
 const [r,s,c,d]=rectangle(a,b),rows=board.length,cols=board[0].length;
 if(![r,s,c,d].every(Number.isInteger)||r<0||s>=rows||c<0||d>=cols||r===s||c===d)return false;
 return board[r][c]===board[s][d]&&board[r][d]===board[s][c]&&board[r][c]!==board[r][d]&&board[r][c]===initial[r][c]&&board[r][d]===initial[r][d];
}
export function flip(board,initial,a,b){if(!allowed(board,initial,a,b))return null;const next=copy(board),[r,s,c,d]=rectangle(a,b);for(const i of [r,s])for(const j of [c,d])next[i][j]^=1;return next;}
export function reversed(board,initial){return board.flat().filter((x,k)=>x!==initial.flat()[k]).length;}
export function balanced(board){const r=board.length,c=board[0].length;return board.every(row=>row.length===c&&row.every(x=>x===0||x===1)&&row.reduce((a,b)=>a+b,0)===c/2)&&Array.from({length:c},(_,j)=>board.reduce((s,row)=>s+row[j],0)).every(n=>n===r/2);}
export function randomBoard(rows,cols,rng=Math.random){
 if(![2,4,6].includes(rows)||![2,4,6].includes(cols))throw new RangeError('Invalid dimensions');
 const b=Array.from({length:rows},(_,r)=>Array.from({length:cols},(_,c)=>(r+c)%2));
 for(let k=0;k<rows*cols*30;k++){const r=Math.floor(rng()*rows),s=Math.floor(rng()*rows),c=Math.floor(rng()*cols),d=Math.floor(rng()*cols);if(r!==s&&c!==d&&b[r][c]===b[s][d]&&b[r][d]===b[s][c]&&b[r][c]!==b[r][d])for(const i of [r,s])for(const j of [c,d])b[i][j]^=1;}
 return b;
}
