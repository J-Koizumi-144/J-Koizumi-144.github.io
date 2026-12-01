export const MIN_LAMPS = 1;
export const MAX_LAMPS = 12;
export const INITIAL_LAMPS = 8;

function checkCount(count) {
    if (!Number.isInteger(count) || count < MIN_LAMPS || count > MAX_LAMPS) throw new RangeError('Invalid lamp count');
}

function distanceToSegment(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

function layoutCost(points, edges) {
    let cost = 0;
    const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    for (let i = 0; i < edges.length; i++) {
        const [u, v] = edges[i], a = points[u], b = points[v];
        cost += Math.hypot(a.x - b.x, a.y - b.y);
        for (let k = 0; k < points.length; k++) {
            if (k !== u && k !== v) cost += Math.max(0, 40 - distanceToSegment(points[k], a, b)) * 35;
        }
        for (let j = i + 1; j < edges.length; j++) {
            const [w, z] = edges[j];
            if (u === w || u === z || v === w || v === z) continue;
            const c = points[w], d = points[z];
            if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) cost += 160;
        }
    }
    return cost;
}

export function generateGraph(count = INITIAL_LAMPS, random = Math.random) {
    checkCount(count);
    const edges = [], probability = 0.18 + random() * 0.24;
    for (let u = 0; u < count; u++) for (let v = u + 1; v < count; v++) {
        if (random() < probability) edges.push([u, v]);
    }
    const columns = count < 3 ? count : count < 5 ? 2 : 3;
    const rows = Math.ceil(count / columns), height = rows <= 2 ? 280 : rows === 3 ? 360 : 440;
    const points = [];
    for (let row = 0; row < rows; row++) {
        const inRow = Math.min(columns, count - row * columns);
        for (let col = 0; col < inRow; col++) points.push({
            x: 180 + (col - (inRow - 1) / 2) * 124 + (random() - 0.5) * 18,
            y: (rows === 1 ? height / 2 : 56 + row * (height - 112) / (rows - 1)) + (random() - 0.5) * 18,
        });
    }
    for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [points[i], points[j]] = [points[j], points[i]];
    }
    let cost = layoutCost(points, edges);
    for (let attempt = 0; attempt < count * 28; attempt++) {
        const a = Math.floor(random() * count), b = Math.floor(random() * count);
        if (a === b) continue;
        [points[a], points[b]] = [points[b], points[a]];
        const next = layoutCost(points, edges);
        if (next < cost) cost = next;
        else [points[a], points[b]] = [points[b], points[a]];
    }
    return { count, edges, points, width: 360, height };
}

export function createState(graph) {
    checkCount(graph.count);
    const seen = new Set();
    for (const edge of graph.edges) {
        if (!Array.isArray(edge) || edge.length !== 2) throw new TypeError('Invalid edge');
        const [a, b] = edge;
        if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= graph.count || b >= graph.count || a === b) throw new RangeError('Invalid edge');
        const key = [Math.min(a, b), Math.max(a, b)].join(':');
        if (seen.has(key)) throw new RangeError('Duplicate edge');
        seen.add(key);
    }
    return { graph, lights: Array(graph.count).fill(false), history: [] };
}

export function affectedLamps(graph, lamp) {
    if (!Number.isInteger(lamp) || lamp < 0 || lamp >= graph.count) throw new RangeError('Invalid lamp');
    const affected = [lamp];
    for (const [a, b] of graph.edges) {
        if (a === lamp) affected.push(b);
        else if (b === lamp) affected.push(a);
    }
    return affected.sort((a, b) => a - b);
}

export function pressLamp(state, lamp) {
    const lights = state.lights.slice();
    for (const affected of affectedLamps(state.graph, lamp)) lights[affected] = !lights[affected];
    return { graph: state.graph, lights, history: [...state.history, lamp] };
}

export function undo(state) {
    if (!state.history.length) return state;
    const previous = pressLamp(state, state.history.at(-1));
    return { ...previous, history: state.history.slice(0, -1) };
}

export function reset(state) {
    return createState(state.graph);
}

export function summarize(state) {
    const lit = state.lights.filter(Boolean).length;
    return { lit, moves: state.history.length, complete: lit === state.graph.count, last: state.history.at(-1) ?? null };
}
