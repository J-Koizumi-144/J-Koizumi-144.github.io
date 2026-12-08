export const MIN_ROOMS = 2;
export const MAX_ROOMS = 12;
export function initialState(n = 6) {
    if (!Number.isInteger(n) || n < MIN_ROOMS || n > MAX_ROOMS) throw new RangeError('Invalid room count');
    return { n, tokens: Array.from({ length: n }, (_, i) => i + 1), moves: 0 };
}
export function moveTokens(state, operation) {
    if (!['rotate', 'merge'].includes(operation)) throw new RangeError('Invalid operation');
    const tokens = state.tokens.map(room => operation === 'rotate' ? room % state.n + 1 : room === state.n ? 1 : room);
    return { n: state.n, tokens, moves: state.moves + 1 };
}
export function roomCounts(state) {
    const counts = Array(state.n).fill(0);
    for (const room of state.tokens) counts[room - 1]++;
    return counts;
}
export function isGathered(state) { return new Set(state.tokens).size === 1; }
