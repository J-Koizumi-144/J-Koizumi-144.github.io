export const INITIAL_STRING = 'AABBAABBAABB';

export function reverseSegment(text, start, end) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end >= text.length) {
        throw new RangeError('Invalid segment');
    }
    if (text[start] !== text[end]) throw new Error('Endpoints must match');
    return text.slice(0, start) + [...text.slice(start, end + 1)].reverse().join('') + text.slice(end + 1);
}

export function createGame() {
    return { text: INITIAL_STRING, moves: 0, found: [INITIAL_STRING], history: [] };
}

export function applyReversal(state, start, end) {
    const text = reverseSegment(state.text, start, end);
    return {
        text, moves: state.moves + 1,
        found: state.found.includes(text) ? state.found : [...state.found, text],
        history: [...state.history, { text: state.text, moves: state.moves, found: state.found }],
    };
}

export function undoReversal(state) {
    if (!state.history.length) return state;
    return { ...state.history.at(-1), history: state.history.slice(0, -1) };
}
