export function validate(cases) {
  const n = cases.length;
  if (!Number.isInteger(n) || n < 1 || n > 8 || cases.some(row => row.length !== n)) throw new Error('Invalid size');
  const totals = Array(n).fill(0);
  for (const row of cases) for (const c of row) {
    if (!Number.isInteger(c) || c < 0 || c >= n) throw new Error('Invalid color');
    totals[c]++;
  }
  if (totals.some(t => t !== n)) throw new Error('Invalid color totals');
  return true;
}
export const copy = cases => cases.map(row => row.slice());
export function initial(n = 4, random = Math.random) {
  if (!Number.isInteger(n) || n < 1 || n > 8) throw new Error('Invalid size');
  const colors = Array.from({length: n*n}, (_, i) => Math.floor(i/n));
  for (let i=colors.length-1; i>0; i--) { const j=Math.floor(random()*(i+1)); [colors[i],colors[j]]=[colors[j],colors[i]]; }
  return Array.from({length:n},(_,i)=>colors.slice(i*n,(i+1)*n));
}
export function applyRound(cases, pairs) {
  validate(cases);
  if (!Array.isArray(pairs) || !pairs.length) throw new Error('Choose a pair');
  const used = new Set(), next = copy(cases), n = cases.length;
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid pair');
    for (const pos of pair) {
      if (!Array.isArray(pos) || pos.length!==2 || pos.some(i=>!Number.isInteger(i)||i<0||i>=n) || used.has(pos[0])) throw new Error('Cases must be disjoint');
      used.add(pos[0]);
    }
    const [[a,i],[b,j]] = pair;
    next[a][i]=cases[b][j]; next[b][j]=cases[a][i];
  }
  return next;
}
export const completed = cases => cases.filter(row => new Set(row).size === cases.length).length;
