export const INITIAL_BOARD = [false, false, true, true, false, true, false, false, true];

export function packBoard(board, direction) {
    if (direction !== 'left' && direction !== 'down') throw new RangeError('Unknown direction');
    const next = Array(9).fill(false);
    const moves = [];
    for (let line = 0; line < 3; line++) {
        const occupied = [];
        for (let offset = 0; offset < 3; offset++) {
            const index = direction === 'left' ? line * 3 + offset : offset * 3 + line;
            if (board[index]) occupied.push(index);
        }
        occupied.forEach((from, offset) => {
            const to = direction === 'left' ? line * 3 + offset : (3 - occupied.length + offset) * 3 + line;
            next[to] = true;
            moves.push({ from, to });
        });
    }
    return { board: next, moves };
}

export function createGame(initial = INITIAL_BOARD) {
    if (initial.length !== 9 || initial.some(value => typeof value !== 'boolean')) throw new TypeError('Expected nine cells');
    const start = initial.slice();
    let board = start.slice();
    const history = [];
    return {
        get board() { return board.slice(); },
        get steps() { return history.length; },
        toggle(index) {
            if (!Number.isInteger(index) || index < 0 || index >= 9) throw new RangeError('Unknown cell');
            history.push(board.slice());
            board[index] = !board[index];
        },
        pack(direction) {
            const result = packBoard(board, direction);
            // Pressing a packing button is one step even when the layout stays the same.
            history.push(board.slice());
            board = result.board;
            return result.moves;
        },
        undo() {
            if (!history.length) return false;
            board = history.pop();
            return true;
        },
        reset() {
            board = start.slice();
            history.length = 0;
        }
    };
}
