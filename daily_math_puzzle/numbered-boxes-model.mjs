export function createState(order = [2, 1]) {
    if (!Array.isArray(order) || order.length > 4 || order.some((x, i) => !Number.isInteger(x) || x < 1 || x > order.length || order.indexOf(x) !== i)) throw new RangeError('Invalid order');
    const counts = Array(order.length + 1).fill(0);
    return {order: [...order], counts, day: 0, phase: 'morning', checked: 0, records: [[...counts]], last: null};
}
export function nextStep(state) {
    const s = structuredClone(state);
    if (s.phase === 'morning') {
        s.day++; s.counts[0]++; s.checked = 0;
        s.last = {kind: 'add', to: 0}; s.phase = s.order.length ? 'check' : 'evening';
    } else if (s.phase === 'check') {
        const number = ++s.checked, right = s.order.indexOf(number) + 1, left = right - 1;
        const difference = s.counts[left] - s.counts[right];
        s.last = {kind: 'check', number, left, right, from: null, to: null};
        if (Math.abs(difference) >= 2) {
            const from = difference > 0 ? left : right, to = difference > 0 ? right : left;
            s.counts[from]--; s.counts[to]++; Object.assign(s.last, {from, to});
        }
        if (s.checked === s.order.length) s.phase = 'evening';
    } else if (s.phase === 'evening') {
        s.records.push([...s.counts]); s.last = {kind: 'record'}; s.phase = 'morning';
    } else throw new RangeError('Invalid phase');
    return s;
}
export function finishDay(state) {
    let s = state;
    do { s = nextStep(s); } while (s.last.kind !== 'record');
    return s;
}
export function swapNumbers(state, a, b) {
    if (![a,b].every(i => Number.isInteger(i) && i >= 1 && i <= state.order.length) || a === b) throw new RangeError('Select two numbered boxes');
    const order = [...state.order]; [order[a-1], order[b-1]] = [order[b-1], order[a-1]];
    return createState(order);
}
