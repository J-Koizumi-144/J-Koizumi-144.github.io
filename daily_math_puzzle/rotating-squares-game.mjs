export const SQUARES = [[0, 1, 4, 3], [1, 2, 5, 4], [3, 4, 7, 6], [4, 5, 8, 7]];

export function validBoard(board) {
    return Array.isArray(board) && board.length === 9 && new Set(board).size === 9
        && board.every(n => Number.isInteger(n) && n >= 1 && n <= 9);
}

export function rotateNumbers(board, square, direction = 1) {
    if (!validBoard(board)) throw new RangeError('Use each number from 1 to 9 once.');
    if (!Number.isInteger(square) || square < 0 || square > 3) throw new RangeError('Invalid square.');
    if (direction !== 1 && direction !== -1) throw new RangeError('Invalid direction.');
    const result = board.slice(), cells = SQUARES[square];
    cells.forEach((source, index) => { result[cells[(index + direction + 4) % 4]] = board[source]; });
    return result;
}

export function shuffledNumbers(random = Math.random) {
    const board = Array.from({ length: 9 }, (_, i) => i + 1);
    for (let i = board.length - 1; i > 0; i--) {
        const draw = random();
        if (!(draw >= 0 && draw < 1)) throw new RangeError('Random source must return a value in [0, 1).');
        const j = Math.floor(draw * (i + 1));
        [board[i], board[j]] = [board[j], board[i]];
    }
    return board;
}

export function isComplete(board) {
    return validBoard(board) && board.every((n, i) => n === i + 1);
}
