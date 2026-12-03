export const BOARD_SIZES = Object.freeze([
    [2, 2], [2, 3], [2, 4], [2, 6], [4, 3], [4, 4],
    [4, 5], [4, 6], [4, 8], [6, 5], [6, 6], [6, 8], [8, 8],
].map(size => Object.freeze(size)));

export class DominoBalanceGame {
    constructor(rows = 4, columns = 6) {
        if (!BOARD_SIZES.some(([r, c]) => r === rows && c === columns)) {
            throw new RangeError('Unsupported board size');
        }
        this.rows = rows;
        this.columns = columns;
        this.cells = Array(rows * columns).fill(-1);
        this.history = [];
        this.pending = null;
        this.selected = null;
    }

    validCell(index) {
        return Number.isInteger(index) && index >= 0 && index < this.cells.length;
    }

    adjacent(first, second) {
        if (!this.validCell(first) || !this.validCell(second)) return false;
        return Math.abs(Math.floor(first / this.columns) - Math.floor(second / this.columns))
            + Math.abs(first % this.columns - second % this.columns) === 1;
    }

    clearSelection() {
        this.pending = null;
        this.selected = null;
    }

    choose(index) {
        if (!this.validCell(index)) return 'invalid';
        if (this.cells[index] !== -1) {
            const tile = Math.min(index, this.cells[index]);
            this.pending = null;
            this.selected = this.selected === tile ? null : tile;
            return this.selected === null ? 'cleared' : 'selected';
        }
        this.selected = null;
        if (this.pending === index) {
            this.pending = null;
            return 'cleared';
        }
        if (this.pending === null) {
            this.pending = index;
            return 'first';
        }
        return this.place(this.pending, index);
    }

    remember(focus = 0) {
        this.history.push({ cells: this.cells.slice(), focus });
    }

    place(first, second) {
        if (!this.validCell(first) || !this.validCell(second)) return 'invalid';
        if (!this.adjacent(first, second)) return 'nonadjacent';
        if (this.cells[first] !== -1 || this.cells[second] !== -1) return 'occupied';
        this.remember(first);
        this.cells[first] = second;
        this.cells[second] = first;
        this.clearSelection();
        return 'placed';
    }

    removeSelected() {
        if (this.selected === null) return false;
        const first = this.selected;
        const second = this.cells[first];
        if (second === -1) return false;
        this.remember(first);
        this.cells[first] = this.cells[second] = -1;
        this.clearSelection();
        return true;
    }

    randomize(random = Math.random) {
        this.remember();
        const cells = Array(this.rows * this.columns).fill(-1);
        const pair = (a, b) => { cells[a] = b; cells[b] = a; };
        const horizontal = this.columns % 2 === 0 && random() < 0.5;
        for (let cell = 0; cell < cells.length; cell++) {
            if (cells[cell] === -1) pair(cell, cell + (horizontal ? 1 : this.columns));
        }
        const steps = cells.length * 30 + Math.floor(random() * cells.length);
        for (let step = 0; step < steps; step++) {
            const row = Math.floor(random() * (this.rows - 1));
            const column = Math.floor(random() * (this.columns - 1));
            const a = row * this.columns + column, b = a + 1;
            const c = a + this.columns, d = c + 1;
            if (cells[a] === b && cells[c] === d) {
                pair(a, c); pair(b, d);
            } else if (cells[a] === c && cells[b] === d) {
                pair(a, b); pair(c, d);
            }
        }
        this.cells = cells;
        this.clearSelection();
    }

    undo() {
        const previous = this.history.pop();
        if (!previous) return false;
        this.cells = previous.cells;
        this.clearSelection();
        return previous.focus;
    }

    reset() {
        this.cells.fill(-1);
        this.history = [];
        this.clearSelection();
    }

    get analysis() {
        let dominoes = 0, empty = 0, available = 0, leftWhite = 0, leftGray = 0;
        this.cells.forEach((partner, index) => {
            if (partner > index) {
                dominoes++;
                const row = Math.floor(index / this.columns);
                if (Math.floor(partner / this.columns) === row) {
                    if ((row + index % this.columns) % 2 === 0) leftGray++;
                    else leftWhite++;
                }
            }
            if (partner !== -1) return;
            empty++;
            if (index % this.columns + 1 < this.columns && this.cells[index + 1] === -1) available++;
            if (index + this.columns < this.cells.length && this.cells[index + this.columns] === -1) available++;
        });
        return { dominoes, empty, available, leftWhite, leftGray, complete: empty === 0, blocked: empty > 0 && available === 0 };
    }
}
