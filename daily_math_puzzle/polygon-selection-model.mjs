export const MIN_SIDES = 3;
export const MAX_SIDES = 12;

const edgeKey = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;

function solve(matrix, rhs) {
    const a = matrix.map((row, i) => [...row, rhs[i]]);
    for (let col = 0; col < a.length; col++) {
        let pivot = col;
        for (let row = col + 1; row < a.length; row++) {
            if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
        }
        [a[col], a[pivot]] = [a[pivot], a[col]];
        const divisor = a[col][col];
        if (Math.abs(divisor) < 1e-10) throw new Error('Singular embedding');
        for (let j = col; j <= a.length; j++) a[col][j] /= divisor;
        for (let row = 0; row < a.length; row++) {
            if (row === col) continue;
            const scale = a[row][col];
            for (let j = col; j <= a.length; j++) a[row][j] -= scale * a[col][j];
        }
    }
    return a.map(row => row.at(-1));
}

function makePattern(n, random) {
    // A cyclically ordered tree is embedded with the outer vertices fixed.
    // Triangulation is used only to sample its topology; its edges are not drawn.
    const triangles = [];
    function triangulate(indices) {
        if (indices.length < 3) return;
        const k = 1 + Math.floor(random() * (indices.length - 2));
        triangles.push([indices[0], indices[k], indices.at(-1)]);
        triangulate(indices.slice(0, k + 1));
        triangulate(indices.slice(k));
    }
    triangulate(Array.from({ length: n }, (_, i) => i));
    const owners = new Map();
    triangles.forEach((triangle, i) => triangle.forEach((v, j) => {
        const key = edgeKey(v, triangle[(j + 1) % 3]);
        owners.set(key, [...(owners.get(key) ?? []), n + i]);
    }));
    let edges = [];
    for (const nodes of owners.values()) if (nodes.length === 2) edges.push(nodes);
    for (let i = 0; i < n; i++) edges.push([i, owners.get(edgeKey(i, (i + 1) % n))[0]]);
    for (const [a, b] of [...edges]) {
        if (a < n || b < n || random() > 0.24) continue;
        if (!edges.some(([u, v]) => u === a && v === b)) continue;
        edges = edges.filter(([u, v]) => !(u === a && v === b))
            .map(([u, v]) => [u === b ? a : u, v === b ? a : v]);
    }
    const ids = [...new Set(edges.flat())].sort((a, b) => a - b);
    edges = edges.map(edge => edge.map(v => ids.indexOf(v)));
    const adjacency = ids.map(() => []);
    edges.forEach(([a, b]) => { adjacency[a].push(b); adjacency[b].push(a); });
    const rotation = random() * 2 * Math.PI;
    const vertices = Array.from({ length: n }, (_, i) => {
        const angle = rotation + 2 * Math.PI * (i + (random() - 0.5) * 0.14) / n;
        return { x: 210 + 174 * Math.cos(angle), y: 210 + 174 * Math.sin(angle) };
    });
    const inner = ids.length - n;
    const matrix = Array.from({ length: inner }, () => Array(inner).fill(0));
    const bx = Array(inner).fill(0), by = Array(inner).fill(0);
    for (let i = n; i < ids.length; i++) {
        matrix[i - n][i - n] = adjacency[i].length;
        for (const j of adjacency[i]) {
            if (j >= n) matrix[i - n][j - n] -= 1;
            else { bx[i - n] += vertices[j].x; by[i - n] += vertices[j].y; }
        }
    }
    const x = solve(matrix, bx), y = solve(matrix, by);
    x.forEach((value, i) => vertices.push({ x: value, y: y[i] }));
    function path(start, end, parent = -1) {
        if (start === end) return [start];
        for (const next of adjacency[start]) {
            if (next === parent) continue;
            const rest = path(next, end, start);
            if (rest) return [start, ...rest];
        }
        return null;
    }
    const faces = Array.from({ length: n }, (_, i) => path(i, (i + 1) % n));
    return { n, vertices, edges, faces };
}

export function generatePattern(n = 8, random = Math.random) {
    if (!Number.isInteger(n) || n < MIN_SIDES || n > MAX_SIDES) throw new RangeError('Unsupported side count');
    let best, bestSpacing = -1;
    for (let attempt = 0; attempt < 40; attempt++) {
        const pattern = makePattern(n, random);
        let spacing = Infinity;
        pattern.vertices.forEach((a, i) => pattern.vertices.slice(i + 1).forEach(b => {
            spacing = Math.min(spacing, Math.hypot(a.x - b.x, a.y - b.y));
        }));
        if (spacing > bestSpacing) { best = pattern; bestSpacing = spacing; }
        if (spacing >= 34) return pattern;
    }
    return best;
}

export function faceCenter(pattern, id) {
    const points = pattern.faces[id].map(v => pattern.vertices[v]);
    let area = 0, x = 0, y = 0;
    points.forEach((a, i) => {
        const b = points[(i + 1) % points.length];
        const cross = a.x * b.y - b.x * a.y;
        area += cross; x += (a.x + b.x) * cross; y += (a.y + b.y) * cross;
    });
    return { x: x / (3 * area), y: y / (3 * area) };
}

export function createState(pattern) {
    return { pattern, vertices: [], faces: [], history: [] };
}

export function coverage(state) {
    return state.pattern.faces.map(face => face.some(v => state.vertices.includes(v)));
}

export function conflicts(state, id) {
    if (!Number.isInteger(id) || !state.pattern.faces[id]) return [];
    return state.faces.filter(other => other !== id &&
        state.pattern.faces[other].some(v => state.pattern.faces[id].includes(v)));
}

export function toggleSelection(state, mode, id) {
    if (!['vertices', 'faces'].includes(mode)) return { state, reason: 'invalid' };
    const limit = mode === 'vertices' ? state.pattern.vertices.length : state.pattern.faces.length;
    if (!Number.isInteger(id) || id < 0 || id >= limit) return { state, reason: 'invalid' };
    const selected = state[mode].includes(id);
    if (mode === 'faces' && !selected && conflicts(state, id).length) return { state, reason: 'touching' };
    const history = [...state.history, { vertices: [...state.vertices], faces: [...state.faces] }];
    return { state: { ...state, history, [mode]: selected ? state[mode].filter(v => v !== id) : [...state[mode], id] }, reason: null };
}

export function undoSelection(state) {
    if (!state.history.length) return state;
    return { ...state, ...state.history.at(-1), history: state.history.slice(0, -1) };
}

export function resetSelection(state) {
    return createState(state.pattern);
}
