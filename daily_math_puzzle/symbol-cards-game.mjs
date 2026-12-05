export const CARD_COUNTS = Object.freeze([6, 9, 12]);
export const SYMBOL_IDS = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7]);

export function shuffled(items, random = Math.random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

export function patternKey(pattern) {
    return pattern.cards.map(pair => [...pair].sort((a,b) => a-b).join('-')).sort().join('|');
}

export function validatePattern(pattern) {
    if (!pattern || !CARD_COUNTS.includes(pattern.cards?.length)) return false;
    if (!Array.isArray(pattern.symbols) || new Set(pattern.symbols).size !== pattern.symbols.length) return false;
    const occurrences = new Map(pattern.symbols.map(symbol => [symbol, 0]));
    if (pattern.symbols.length !== pattern.cards.length * 2 / 3) return false;
    if (pattern.symbols.some(symbol => !SYMBOL_IDS.includes(symbol))) return false;
    for (const pair of pattern.cards) {
        if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]) return false;
        for (const symbol of pair) {
            if (!occurrences.has(symbol)) return false;
            occurrences.set(symbol, occurrences.get(symbol) + 1);
        }
    }
    return [...occurrences.values()].every(count => count === 3);
}

export function createPattern(cardCount = 9, random = Math.random, previous = null) {
    if (!CARD_COUNTS.includes(cardCount)) throw new RangeError('Unsupported card count');
    for (let attempt = 0; attempt < 100; attempt++) {
        const symbols = shuffled(SYMBOL_IDS, random).slice(0, cardCount * 2 / 3).sort((a,b) => a-b);
        const pool = shuffled(symbols.flatMap(symbol => [symbol, symbol, symbol]), random);
        const cards = Array.from({length: cardCount}, (_, i) => pool.slice(2*i, 2*i+2));
        for (let i = 0; i < cards.length; i++) {
            const [a,b] = cards[i];
            if (a !== b) continue;
            const choices = cards.map((pair,j) => j !== i && !pair.includes(a) ? j : -1).filter(j => j >= 0);
            const j = choices[Math.floor(random() * choices.length)];
            const [c,d] = cards[j];
            cards[i] = [a,c];
            cards[j] = [a,d];
        }
        const pattern = {symbols, cards: shuffled(cards, random).map(pair => shuffled(pair, random))};
        if (!validatePattern(pattern)) throw new Error('Invalid generated pattern');
        if (!previous || patternKey(pattern) !== patternKey(previous)) return pattern;
    }
    throw new Error('Please try generating another pattern.');
}

export function createState(pattern) {
    if (!validatePattern(pattern)) throw new TypeError('Invalid pattern');
    return {pattern, colours: Array(pattern.cards.length).fill(null), selected: null, history: []};
}

export function selectCard(state, index) {
    if (!Number.isInteger(index) || index < 0 || index >= state.colours.length) throw new RangeError('Invalid card');
    return {...state, selected: state.selected === index ? null : index};
}

export function paintCard(state, colour) {
    if (!['red','blue'].includes(colour)) throw new TypeError('Invalid colour');
    if (state.selected === null || state.colours[state.selected] === colour) return state;
    const colours = [...state.colours];
    colours[state.selected] = colour;
    const history = [...state.history, {colours: [...state.colours], selected: state.selected}];
    return {...state, colours, history};
}

export function undo(state) {
    if (!state.history.length) return state;
    return {...state, ...state.history.at(-1), history: state.history.slice(0,-1)};
}

export function reset(state) {
    return createState(state.pattern);
}

export function progress(state) {
    const tally = state.pattern.symbols.map(symbol => {
        const matching = state.pattern.cards.map((pair,i) => pair.includes(symbol) ? state.colours[i] : undefined);
        const red = matching.filter(colour => colour === 'red').length;
        const blue = matching.filter(colour => colour === 'blue').length;
        return {symbol, red, blue, uncoloured: 3-red-blue, balanced: red+blue === 3 && Math.abs(red-blue) === 1};
    });
    const coloured = state.colours.filter(Boolean).length;
    const balanced = tally.filter(item => item.balanced).length;
    return {tally, coloured, balanced, complete: coloured === state.colours.length && balanced === tally.length};
}
