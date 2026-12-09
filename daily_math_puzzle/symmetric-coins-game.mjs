export const COIN_COUNTS = [1, 3, 5, 7, 9];

export function createGame(coins) {
    if (!Array.isArray(coins) || !COIN_COUNTS.includes(coins.length) ||
        !coins.every(face => face === 0 || face === 1)) throw new RangeError('Invalid coins');
    return { coins: [...coins], initial: [...coins], history: [] };
}

export function createRandomGame(count = 7, random = Math.random) {
    if (!COIN_COUNTS.includes(count)) throw new RangeError('Invalid coin count');
    return createGame(Array.from({ length: count }, () => random() < 0.5 ? 0 : 1));
}

export function isSymmetric(coins) {
    return coins.every((face, i) => face === coins[coins.length - 1 - i]);
}

export function canFlip(coins, left) {
    return Number.isInteger(left) && left >= 0 && left + 1 < coins.length && coins[left] === coins[left + 1];
}

function withCoins(state, coins) {
    return { ...state, coins, history: [...state.history, [...state.coins]] };
}

export function flipPair(state, left) {
    if (!canFlip(state.coins, left)) return state;
    return withCoins(state, state.coins.map((face, i) => i === left || i === left + 1 ? 1 - face : face));
}

export function undoMove(state) {
    if (!state.history.length) return state;
    return { ...state, coins: [...state.history.at(-1)], history: state.history.slice(0, -1) };
}

export function resetGame(state) {
    return { ...state, coins: [...state.initial], history: [] };
}
