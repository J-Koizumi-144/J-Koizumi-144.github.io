export const MAX_COINS = 60;

export function totalCoins(state) {
    return state.slots.reduce((sum, count) => sum + count, 0);
}

function compactSlots(slots) {
    const packed = slots.filter(count => count > 0);
    if (packed.reduce((sum, count) => sum + count, 0) < MAX_COINS) packed.push(0);
    return packed;
}

export function createState(counts) {
    if (!Array.isArray(counts) || counts.length > MAX_COINS ||
        counts.some(count => !Number.isInteger(count) || count < 0) ||
        counts.reduce((sum, count) => sum + count, 0) > MAX_COINS) {
        throw new RangeError('Invalid coin piles.');
    }
    return { slots: compactSlots(counts), moves: 0, newest: null };
}

export function move(state) {
    const pileCount = state.slots.filter(count => count > 0).length;
    if (!pileCount) return state;
    const slots = state.slots.filter(count => count > 1).map(count => count - 1);
    const newest = slots.length;
    slots.push(pileCount);
    return { slots: compactSlots(slots), moves: state.moves + 1, newest };
}

export function editPile(state, index, delta) {
    if (!Number.isInteger(index) || index < 0 || index >= state.slots.length ||
        ![1, -1].includes(delta) || (delta === -1 && state.slots[index] === 0) ||
        (delta === 1 && totalCoins(state) >= MAX_COINS)) return state;
    const slots = [...state.slots];
    slots[index] += delta;
    return { slots: compactSlots(slots), moves: 0, newest: null };
}

export function repeatedSizes(state) {
    const sizes = new Map();
    for (const count of state.slots) {
        if (count) sizes.set(count, (sizes.get(count) ?? 0) + 1);
    }
    return [...sizes].filter(([, count]) => count >= 3).sort((a, b) => a[0] - b[0]);
}

export function randomState(random = Math.random) {
    const pileCount = 3 + Math.floor(random() * 6);
    const total = 12 + Math.floor(random() * 25);
    const counts = Array(pileCount).fill(1);
    for (let coin = pileCount; coin < total; coin++) counts[Math.floor(random() * pileCount)]++;
    return createState(counts);
}
