export const MIN_COINS = 2;
export const MAX_COINS = 24;

export function sideFor({ left, right, width }, coin) {
    if (left != null && left <= coin && coin < left + width) return 'left';
    if (right != null && right <= coin && coin < right + width) return 'right';
    return 'level';
}

export class CoinRound {
    #heavy;

    constructor(size = 6, mode = 'free', random = Math.random) {
        if (!Number.isInteger(size) || size < MIN_COINS || size > MAX_COINS) throw new RangeError('Invalid coin count');
        if (!['free', 'plan'].includes(mode)) throw new RangeError('Invalid mode');
        this.size = size;
        this.mode = mode;
        this.#heavy = 1 + Math.floor(random() * size);
        if (!this.validCoin(this.#heavy)) throw new RangeError('Expected a sample in [0, 1)');
        this.phase = 'select';
        this.draft = { width: 1, left: null, right: null };
        this.rows = [];
        this.pick = null;
        this.verdict = null;
    }

    validCoin(i) {
        return Number.isInteger(i) && i >= 1 && i <= this.size;
    }

    get planning() { return this.mode === 'plan' && this.phase === 'select'; }
    get ready() { return this.phase === 'select' && this.draft.right !== null; }
    get canRun() {
        return this.planning && (this.ready || (this.draft.left === null && this.rows.length > 0));
    }
    get canUndo() {
        return this.phase === 'select' && (this.draft.left !== null || (this.planning && this.rows.length > 0));
    }

    setWidth(width) {
        if (this.phase !== 'select' || !Number.isInteger(width) || width < 1 || 2 * width > this.size) return false;
        if (width !== this.draft.width) this.draft = { width, left: null, right: null };
        return true;
    }

    // A tap selects a block starting here. A drag specifies both ends.
    preview(start, end = start) {
        if (this.phase !== 'select' || !this.validCoin(start) || !this.validCoin(end)) return { error: 'invalid' };
        const { left, width } = this.draft;
        const first = Math.min(start, end);
        const count = start === end ? width : Math.abs(end - start) + 1;
        if (first + count - 1 > this.size) return { error: 'edge' };
        if (left === null || this.ready) {
            if (Math.max(first - 1, this.size - first - count + 1) < count) return { error: 'space' };
            return { left: first, right: null, width: count };
        }
        if (count !== width) return { error: 'length' };
        if (Math.abs(first - left) < width) return { error: 'overlap' };
        return { left, right: first, width };
    }

    select(start, end = start) {
        const next = this.preview(start, end);
        if (next.error) return next.error;
        this.draft = next;
        return null;
    }

    undo() {
        if (!this.canUndo) return false;
        if (this.ready) this.draft.right = null;
        else if (this.draft.left !== null) this.draft.left = null;
        else this.draft = this.rows.pop();
        return true;
    }

    // A revealed weighing is permanent. Only an unmeasured plan can be edited.
    commit() {
        if (!this.ready) return false;
        const row = this.draft;
        if (!this.planning) row.result = sideFor(row, this.#heavy);
        this.rows.push(row);
        this.draft = { width: row.width, left: null, right: null };
        return true;
    }

    weighPlan() {
        if (!this.canRun) return false;
        if (this.ready) this.commit();
        for (const row of this.rows) row.result = sideFor(row, this.#heavy);
        this.phase = 'guess';
        return true;
    }

    beginGuess() {
        if (this.mode !== 'free' || this.phase !== 'select') return false;
        this.phase = 'guess';
        return true;
    }

    cancelGuess() {
        if (this.mode !== 'free' || this.phase !== 'guess') return false;
        this.pick = null;
        this.phase = 'select';
        return true;
    }

    choose(i) {
        if (this.phase !== 'guess' || !this.validCoin(i)) return false;
        this.pick = i;
        return true;
    }

    confirm() {
        if (this.phase !== 'guess' || this.pick === null) return false;
        // Evaluate only after the player has committed to a single answer.
        const signatures = Array.from({ length: this.size }, (_, i) =>
            this.rows.map(row => sideFor(row, i + 1)).join('|'));
        const actual = signatures[this.#heavy - 1];
        const conclusive = this.mode === 'plan'
            ? new Set(signatures).size === this.size
            : signatures.filter(s => s === actual).length === 1;
        this.verdict = { heavy: this.#heavy, correct: this.pick === this.#heavy, conclusive };
        this.phase = 'done';
        return true;
    }

    replayPlan() {
        if (this.mode !== 'plan' || this.phase !== 'done') return null;
        const next = new CoinRound(this.size, this.mode);
        next.rows = this.rows.map(({ left, right, width }) => ({ left, right, width }));
        next.setWidth(this.rows.at(-1).width);
        return next;
    }
}
