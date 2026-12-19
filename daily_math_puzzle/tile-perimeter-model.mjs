export function perimeter(a){if(!a.length)return 0;return 2*a.reduce((s,t)=>s+t.w,0)+a[0].h+a.at(-1).h+a.slice(1).reduce((s,t,i)=>s+Math.abs(t.h-a[i].h),0);}
export function create(a){if(!a.length||a.some(t=>!Number.isFinite(t.h)||!Number.isFinite(t.w)||t.h<=0||t.w<=0))throw Error('Invalid tiles');return {tiles:a.map(t=>({...t})),moves:0,increases:0,delta:0};}
export function reverse(s,k){if(!Number.isInteger(k)||k<1||k>s.tiles.length)throw Error('Invalid prefix');const tiles=[...s.tiles.slice(0,k).reverse(),...s.tiles.slice(k)];const delta=perimeter(tiles)-perimeter(s.tiles);return {tiles,moves:s.moves+1,increases:s.increases+(delta>0?1:0),delta};}
export function sorted(s){return s.tiles.every((t,i)=>i===0||s.tiles[i-1].h<=t.h);}
export function randomTiles(n){return Array.from({length:n},(_,i)=>({id:i,h:1+Math.floor(Math.random()*6),w:1+Math.floor(Math.random()*3)}));}
