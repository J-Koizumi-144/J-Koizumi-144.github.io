export const BOX_COUNTS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
export const STONE_TOTALS = [16, 32, 64, 128];

function shuffled(values, random) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function cross(a, b, c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function crosses(a, b, c, d) {
    return cross(a, b, c) * cross(a, b, d) < 0 &&
        cross(c, d, a) * cross(c, d, b) < 0;
}

function distanceToSegment(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

export function randomGraph(boxCount = 6, total = 32, random = Math.random) {
    if (!BOX_COUNTS.includes(boxCount) || !STONE_TOTALS.includes(total)) {
        throw new RangeError('Unsupported box count or stone total.');
    }
    const columns = Math.ceil(Math.sqrt(boxCount));
    const rows = Math.ceil(boxCount / columns);
    const slots = shuffled(Array.from({ length: columns * rows }, (_, i) => i), random).slice(0, boxCount);
    const nodes = slots.map(slot => ({
        x: 0.12 + (slot % columns) * 0.76 / (columns - 1) + (random() - 0.5) * 0.018,
        y: rows === 1 ? 0.5 : 0.14 + Math.floor(slot / columns) * 0.72 / (rows - 1) + (random() - 0.5) * 0.018,
    }));
    const pairs = [];
    for (let a = 0; a < boxCount; a++) for (let b = a + 1; b < boxCount; b++) {
        pairs.push({ a, b, length: Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y) });
    }
    pairs.sort((a, b) => a.length - b.length);
    const parents = nodes.map((_, i) => i);
    const find = index => {
        while (parents[index] !== index) index = parents[index];
        return index;
    };
    const edges = [];
    for (const { a, b } of pairs) {
        const left = find(a), right = find(b);
        if (left !== right) {
            edges.push([a, b]);
            parents[left] = right;
        }
    }
    let extras = Math.floor(random() * (Math.floor(boxCount / 2) + 1));
    for (const { a, b } of shuffled(pairs, random)) {
        if (!extras) break;
        if (edges.some(([u, v]) => u === a && v === b)) continue;
        if (nodes.some((p, i) => i !== a && i !== b && distanceToSegment(p, nodes[a], nodes[b]) < 0.10)) continue;
        if (edges.some(([u, v]) => ![a, b].includes(u) && ![a, b].includes(v) && crosses(nodes[a], nodes[b], nodes[u], nodes[v]))) continue;
        edges.push([a, b]);
        extras--;
    }
    const cuts = shuffled(Array.from({ length: total - 1 }, (_, i) => i + 1), random).slice(0, boxCount - 1).sort((a, b) => a - b);
    const limits = [0, ...cuts, total];
    const counts = limits.slice(1).map((value, i) => value - limits[i]);
    return { nodes, edges, counts: shuffled(counts, random), rows };
}

export function createState(graph) {
    const { nodes, edges, counts } = graph;
    if (nodes.length !== counts.length || counts.some(n => !Number.isSafeInteger(n) || n < 1)) throw new Error('Invalid initial counts.');
    const total = counts.reduce((sum, n) => sum + n, 0);
    if (!Number.isInteger(Math.log2(total))) throw new Error('The total must be a power of two.');
    const reached = new Set([0]);
    for (let pass = 0; pass < counts.length; pass++) for (const [a, b] of edges) {
        if (a === b || !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= counts.length || b >= counts.length) throw new Error('Invalid edge.');
        if (reached.has(a) || reached.has(b)) { reached.add(a); reached.add(b); }
    }
    if (reached.size !== counts.length) throw new Error('The graph must be connected.');
    return {
        nodes: nodes.map(node => ({ ...node })),
        edges: edges.map(edge => [...edge]),
        rows: graph.rows ?? Math.ceil(Math.sqrt(counts.length)),
        initialCounts: [...counts], counts: [...counts], total,
        selected: [], history: [], notice: '', lastTransfer: null,
    };
}

export function adjacent(edges, a, b) {
    return edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a));
}

export function winner(state) {
    return state.counts.findIndex(value => value === state.total);
}

export function hasMove(state) {
    return state.edges.some(([a, b]) => state.counts[a] > 0 && state.counts[b] > 0);
}

export function transfer(counts, edges, a, b, receiver = null) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a === b ||
        a < 0 || b < 0 || a >= counts.length || b >= counts.length ||
        !adjacent(edges, a, b)) return { error: 'notLinked' };
    if (counts[a] === 0 || counts[b] === 0) return { error: 'empty' };
    if (counts[a] === counts[b] && receiver !== a && receiver !== b) return { error: 'chooseReceiver' };
    const to = counts[a] === counts[b] ? receiver : counts[a] < counts[b] ? a : b;
    const from = to === a ? b : a;
    const amount = counts[to];
    const result = [...counts];
    result[from] -= amount;
    result[to] += amount;
    return { counts: result, from, to, amount };
}

function commit(state, result) {
    return {
        ...state, counts: result.counts, selected: [], notice: 'moved',
        history: [...state.history, [...state.counts]],
        lastTransfer: { from: result.from, to: result.to, amount: result.amount },
    };
}

export function tapBox(state, index) {
    if (!Number.isInteger(index) || index < 0 || index >= state.counts.length || winner(state) !== -1) return state;
    if (state.counts[index] === 0) return { ...state, notice: 'empty' };
    if (state.selected.length === 2) {
        if (state.selected.includes(index)) {
            return commit(state, transfer(state.counts, state.edges, ...state.selected, index));
        }
        return { ...state, selected: [index], notice: 'neighbor', lastTransfer: null };
    }
    if (state.selected.length === 0) return { ...state, selected: [index], notice: 'neighbor', lastTransfer: null };
    const first = state.selected[0];
    if (first === index) return { ...state, selected: [], notice: '', lastTransfer: null };
    if (!adjacent(state.edges, first, index)) {
        return { ...state, selected: [index], notice: 'notLinked', lastTransfer: null };
    }
    const result = transfer(state.counts, state.edges, first, index);
    if (result.error === 'chooseReceiver') return { ...state, selected: [first, index], notice: 'chooseReceiver', lastTransfer: null };
    return commit(state, result);
}

export function cancelSelection(state) {
    return { ...state, selected: [], notice: '', lastTransfer: null };
}

export function undoMove(state) {
    if (!state.history.length) return state;
    return { ...state, counts: [...state.history.at(-1)], history: state.history.slice(0, -1), selected: [], notice: 'undone', lastTransfer: null };
}

export function resetState(state) {
    return { ...state, counts: [...state.initialCounts], history: [], selected: [], notice: '', lastTransfer: null };
}
