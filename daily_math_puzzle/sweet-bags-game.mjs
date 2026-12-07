export const MIN_COUNT = 2;
export const MAX_COUNT = 5;
export const WEIGHT_LIMIT = 10;

function checkCount(value) {
    if (!Number.isInteger(value) || value < MIN_COUNT || value > MAX_COUNT) {
        throw new RangeError('Choose a count from 2 to 5.');
    }
}

export function validateWeights(weights) {
    if (!Array.isArray(weights)) throw new TypeError('Expected rows of weights.');
    checkCount(weights.length);
    const bags = weights[0]?.length;
    checkCount(bags);
    for (const row of weights) {
        if (!Array.isArray(row) || row.length !== bags ||
            row.some(w => !Number.isSafeInteger(w) || w <= 0) ||
            Math.max(...row) - Math.min(...row) > WEIGHT_LIMIT) {
            throw new RangeError('Each type needs one positive whole-gram weight per bag, within 10 g.');
        }
    }
    return { types: weights.length, bags };
}

export function emptyPlacement(weights) {
    const { types, bags } = validateWeights(weights);
    return Array(types * bags).fill(-1);
}

export function packingSummary(weights, locations) {
    const { types, bags } = validateWeights(weights);
    if (!Array.isArray(locations) || locations.length !== types * bags ||
        locations.some(b => !Number.isInteger(b) || b < -1 || b >= bags)) {
        throw new RangeError('Invalid placement.');
    }
    const totals = Array(bags).fill(0), counts = Array(bags).fill(0);
    let packed = 0;
    for (let type = 0; type < types; type++) {
        const seen = new Set();
        for (let item = 0; item < bags; item++) {
            const bag = locations[type * bags + item];
            if (bag === -1) continue;
            if (seen.has(bag)) throw new RangeError('A bag already contains this type.');
            seen.add(bag);
            totals[bag] += weights[type][item];
            counts[bag]++;
            packed++;
        }
    }
    const difference = Math.max(...totals) - Math.min(...totals);
    return { types, bags, totals, counts, packed, total: types * bags, difference,
        complete: packed === types * bags && difference <= WEIGHT_LIMIT };
}

export function moveSweet(weights, locations, item, destination) {
    const { bags, total } = packingSummary(weights, locations);
    if (!Number.isInteger(item) || item < 0 || item >= total ||
        !Number.isInteger(destination) || destination < -1 || destination >= bags) {
        throw new RangeError('Invalid sweet or bag.');
    }
    if (locations[item] === destination) return [...locations];
    const type = Math.floor(item / bags);
    if (destination !== -1 && locations.some((bag, id) =>
        id !== item && Math.floor(id / bags) === type && bag === destination)) {
        throw new RangeError('A bag already contains this type.');
    }
    const next = [...locations];
    next[item] = destination;
    return next;
}

export function createPuzzle(types = 3, bags = 4, random = Math.random) {
    checkCount(types);
    checkCount(bags);
    const integer = max => {
        const value = random();
        if (!Number.isFinite(value) || value < 0 || value >= 1) {
            throw new RangeError('Random values must lie in [0, 1).');
        }
        return Math.floor(value * max);
    };
    return Array.from({ length: types }, (_, type) => {
        const base = 8 + type * 9 + integer(9);
        const span = [8, 9, 9, 9, 10, 10, 10, 10, 10, 10][integer(10)];
        const available = Array.from({ length: span - 1 }, (_, i) => i + 1);
        const row = [base, base + span];
        while (row.length < bags) {
            const offset = available.splice(integer(available.length), 1)[0];
            row.push(base + offset);
        }
        return row.sort((a, b) => a - b);
    });
}
