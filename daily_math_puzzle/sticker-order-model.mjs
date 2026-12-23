export function visibility(circles, order) {
  if (order.length !== circles.length || new Set(order).size !== circles.length || order.some(i => !Number.isInteger(i) || i < 0 || i >= circles.length)) throw new RangeError('Invalid order');
  const dots = circles.map(() => [false, false]);
  order.forEach((id, pos) => {
    const c = circles[id];
    dots[id] = [-1, 1].map(side => !order.slice(pos + 1).some(j => {
      const d = circles[j];
      return (c.x + side*c.r - d.x)**2 + (c.y - d.y)**2 <= d.r**2 + 1e-8;
    }));
  });
  const red = dots.filter(v => v[0]).length, blue = dots.filter(v => v[1]).length;
  const hidden = dots.flatMap((v, i) => v.some(Boolean) ? [] : [i]);
  return { dots, red, blue, hidden, difference: Math.abs(red-blue), complete: hidden.length === 0 && Math.abs(red-blue) <= 1 };
}
export function moveOrder(order, id, delta) {
  const at = order.indexOf(id), to = at + delta;
  if (at < 0 || ![-1,1].includes(delta) || to < 0 || to >= order.length) return null;
  const next = [...order]; [next[at], next[to]] = [next[to], next[at]]; return next;
}
export const initialCircles = [
 {x:100,y:150,r:70},{x:205,y:150,r:70},{x:310,y:150,r:70},
 {x:395,y:225,r:80},{x:490,y:150,r:70},{x:570,y:225,r:65}
];
export function randomCircles(n, random = Math.random) {
  if (!Number.isInteger(n) || n < 2 || n > 10) throw new RangeError('Sticker count');
  const circles=[];
  while(circles.length<n){
    const r=42+random()*50, c={x:100+random()*460,y:105+random()*180,r};
    if(circles.some(d=>[-1,1].some(a=>[-1,1].some(b=>Math.hypot(c.x+a*c.r-d.x-b*d.r,c.y-d.y)<8)))) continue;
    circles.push(c);
  }
  return circles;
}
