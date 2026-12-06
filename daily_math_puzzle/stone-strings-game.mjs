export const MIN_STONES = 2;
export const MAX_STONES = 12;

export function orientation(a, b, c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

export function segmentsIntersect(a, b, c, d) {
    const on = (p, q, r) => orientation(p, q, r) === 0 &&
        r.x >= Math.min(p.x, q.x) && r.x <= Math.max(p.x, q.x) &&
        r.y >= Math.min(p.y, q.y) && r.y <= Math.max(p.y, q.y);
    const p = orientation(a, b, c), q = orientation(a, b, d);
    const r = orientation(c, d, a), s = orientation(c, d, b);
    return (p * q < 0 && r * s < 0) || on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b);
}

export function validatePuzzle({points, edges}) {
    const n = points.length;
    if (!Number.isInteger(n) || n < MIN_STONES || n > MAX_STONES || edges.length !== n - 1) throw new Error('Invalid puzzle size');
    if (points.some(p => !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 90 || p.x > 910 || p.y < 75 || p.y > 925)) throw new Error('Invalid point');
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        if (points[a].x === points[b].x && points[a].y === points[b].y) throw new Error('Repeated point');
        for (let c = b + 1; c < n; c++) if (orientation(points[a], points[b], points[c]) === 0) throw new Error('Collinear points');
    }
    const keys = new Set(), neighbors = points.map(() => []);
    for (const edge of edges) {
        if (edge.length !== 2 || edge.some(v => !Number.isInteger(v) || v < 0 || v >= n) || edge[0] === edge[1]) throw new Error('Invalid string');
        const [a, b] = edge, key = [a, b].sort((x, y) => x - y).join(',');
        if (keys.has(key)) throw new Error('Repeated string');
        keys.add(key); neighbors[a].push(b); neighbors[b].push(a);
    }
    const seen = new Set([0]), queue = [0];
    for (let i = 0; i < queue.length; i++) for (const v of neighbors[queue[i]]) if (!seen.has(v)) { seen.add(v); queue.push(v); }
    if (seen.size !== n) throw new Error('Disconnected strings');
    return true;
}

export function createState(puzzle) {
    validatePuzzle(puzzle);
    return {points: puzzle.points.map(p => ({...p})), edges: puzzle.edges.map(e => [...e]), positions: puzzle.points.map((_, i) => i), history: []};
}

export function crossingPairs(state) {
    const result = [];
    for (let i = 0; i < state.edges.length; i++) for (let j = i + 1; j < state.edges.length; j++) {
        const [a, b] = state.edges[i], [c, d] = state.edges[j];
        if (a === c || a === d || b === c || b === d) continue;
        const [p, q, r, s] = [a, b, c, d].map(v => state.points[state.positions[v]]);
        if (segmentsIntersect(p, q, r, s)) {
            const dx = q.x - p.x, dy = q.y - p.y, ex = s.x - r.x, ey = s.y - r.y;
            const t = ((r.x - p.x) * ey - (r.y - p.y) * ex) / (dx * ey - dy * ex);
            result.push({edges: [i, j], x: p.x + t * dx, y: p.y + t * dy});
        }
    }
    return result;
}

export function swapStones(state, a, b) {
    if (![a, b].every(v => Number.isInteger(v) && v >= 0 && v < state.points.length) || a === b) throw new Error('Select two different stones');
    const positions = [...state.positions];
    [positions[a], positions[b]] = [positions[b], positions[a]];
    return {...state, positions, history: [...state.history, [...state.positions]]};
}

export function undoSwap(state) {
    if (!state.history.length) return state;
    return {...state, positions: [...state.history.at(-1)], history: state.history.slice(0, -1)};
}

export function resetState(state) {
    return {...state, positions: state.points.map((_, i) => i), history: []};
}

export function initialPuzzle() {
    return createState({
        points: [{x: 399, y: 173}, {x: 498, y: 881}, {x: 593, y: 106}, {x: 899, y: 407}, {x: 161, y: 780}, {x: 146, y: 556}, {x: 713, y: 770}, {x: 370, y: 565}],
        edges: [[4, 2], [2, 3], [5, 0], [6, 0], [0, 3], [3, 1], [1, 7]],
    });
}

function scatteredPoints(n, rng) {
    // Measure clearance at the smallest board (240 by 420 CSS pixels).
    const minAltitude = [0, 0, 0, 30, 28, 24, 20, 17, 15, 13, 11, 9.5, 8.5][n];
    const distance = (a, b) => Math.hypot((a.x-b.x)*.24, (a.y-b.y)*.42);
    for (let restart = 0; restart < 600; restart++) {
        const points = [];
        for (let trial = 0; trial < 4000 && points.length < n; trial++) {
            const p = {x: 100 + Math.floor(rng()*801), y: 90 + Math.floor(rng()*821)};
            if (points.some(q => distance(p,q) < 52)) continue;
            let clear = true;
            for (let a = 0; a < points.length && clear; a++) for (let b = a+1; b < points.length; b++) {
                const q = points[a], r = points[b];
                const height = Math.abs(orientation(p,q,r)) * .24 * .42 / Math.max(distance(p,q),distance(p,r),distance(q,r));
                if (height < minAltitude) { clear = false; break; }
            }
            if (clear) points.push(p);
        }
        if (points.length === n) {
            // A point set with no possible pair of crossing segments starts solved.
            let canCross = n < 4;
            for (let a=0;a<n&&!canCross;a++) for (let b=a+1;b<n&&!canCross;b++) for (let c=b+1;c<n&&!canCross;c++) for (let d=c+1;d<n&&!canCross;d++) {
                canCross = segmentsIntersect(points[a],points[b],points[c],points[d]) ||
                    segmentsIntersect(points[a],points[c],points[b],points[d]) ||
                    segmentsIntersect(points[a],points[d],points[b],points[c]);
            }
            if (!canCross) continue;
            for (let i=n-1;i>0;i--) {const j=Math.floor(rng()*(i+1));[points[i],points[j]]=[points[j],points[i]];}
            return points;
        }
    }
    throw new Error('Could not create sufficiently separated points');
}

export function randomPuzzle(n, rng = Math.random) {
    if (!Number.isInteger(n) || n < MIN_STONES || n > MAX_STONES) throw new Error('Invalid number of stones');
    const randomInt = m => Math.floor(rng() * m);
    const points = scatteredPoints(n, rng);
    for (let attempt = 0; attempt < 250; attempt++) {
        // Decode a random Prüfer word; the strings always form a tree.
        const word = Array.from({length: n - 2}, () => randomInt(n));
        const degree = Array(n).fill(1), edges = [];
        for (const v of word) degree[v]++;
        for (const v of word) {
            const leaf = degree.indexOf(1);
            edges.push([leaf, v]); degree[leaf]--; degree[v]--;
        }
        edges.push(degree.flatMap((d, i) => d === 1 ? [i] : []));
        let state;
        try { state = createState({points, edges}); } catch { continue; }
        if (n < 4 || crossingPairs(state).length > 0) return state;
    }
    throw new Error('Could not create a new puzzle');
}
