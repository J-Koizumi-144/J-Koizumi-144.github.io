export const HOUSE_COUNTS = [4, 5, 6, 7, 8, 9, 10, 11, 12];

export function edgeKey(a, b) { return a < b ? `${a}-${b}` : `${b}-${a}`; }

export function neighbors(graph) {
    const result = Array.from({ length: graph.n }, () => []);
    for (const [a, b] of graph.edges) { result[a].push(b); result[b].push(a); }
    return result.map(row => row.sort((a, b) => a - b));
}

export function shortestPath(graph, start, end) {
    if (![start, end].every(i => Number.isInteger(i) && i >= 0 && i < graph.n)) return null;
    const adjacent = neighbors(graph), parent = Array(graph.n).fill(-1), queue = [start];
    parent[start] = start;
    for (let i = 0; i < queue.length && parent[end] < 0; i++) {
        for (const next of adjacent[queue[i]]) if (parent[next] < 0) {
            parent[next] = queue[i]; queue.push(next);
        }
    }
    if (parent[end] < 0) return null;
    const path = [end];
    while (path.at(-1) !== start) path.push(parent[path.at(-1)]);
    return path.reverse();
}

export function connected(graph) {
    const adjacent = neighbors(graph), seen = new Set([0]), queue = [0];
    for (let i = 0; i < queue.length; i++) for (const next of adjacent[queue[i]]) {
        if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
    return seen.size === graph.n;
}

export function makeVillage(n = 9, random = Math.random) {
    if (!HOUSE_COUNTS.includes(n)) throw new RangeError('Unsupported house count');
    const draw = random(), extraRoadCount = draw < .5 ? 0 : draw < .8 ? 1 : 2;
    const shuffle = items => {
        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }
        return items;
    };
    // Keep the chosen cycle count through retries, so geometry cannot bias its probability.
    for (let attempt = 0; attempt < 24; attempt++) {
        const fallback = attempt === 23;
        const graph = villageLayout(n, random, shuffle, fallback);
        if (!graph) continue;
        const parent = Array.from({ length: n }, (_, i) => i), edges = [], remaining = [];
        const find = i => { while (parent[i] !== i) i = parent[i]; return i; };
        for (const edge of shuffle(graph.edges)) {
            const [a,b] = edge, rootA = find(a), rootB = find(b);
            if (rootA === rootB) remaining.push(edge);
            else { edges.push(edge); parent[rootA] = rootB; }
        }
        if (edges.length !== n - 1 || remaining.length < 2) continue;
        edges.push(...shuffle(remaining).slice(0, extraRoadCount));
        return { n, edges, positions: graph.positions };
    }
    throw new Error('Could not connect the village layout');
}

function villageLayout(n, random, shuffle, fallback) {
    const columns = n === 4 ? 2 : 3, rows = Math.ceil(n / columns);
    const slots = Array.from({ length: columns * rows }, (_, i) => i);
    if (!fallback) shuffle(slots);
    const jitter = () => fallback ? 0 : (random() - .5) * 16;
    const positions = slots.slice(0, n).map(slot => ({
        x: (40 + slot % columns * 220 / (columns - 1) + jitter()) / 300,
        y: (54 + Math.floor(slot / columns) * 312 / (rows - 1) + jitter()) / 420,
    }));
    // Use conservative phone dimensions when keeping roads clear of other houses.
    const points = positions.map(p => ({ x: p.x * 260, y: p.y * 360 }));
    const turn = (a,b,c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    const onSegment = (a,b,c) => Math.abs(turn(a,b,c)) < 1e-8
        && c.x >= Math.min(a.x,b.x)-1e-8 && c.x <= Math.max(a.x,b.x)+1e-8
        && c.y >= Math.min(a.y,b.y)-1e-8 && c.y <= Math.max(a.y,b.y)+1e-8;
    const intersects = ([a,b],[c,d]) => {
        if ([a,b].includes(c) || [a,b].includes(d)) return false;
        const p=points[a],q=points[b],r=points[c],s=points[d];
        return turn(p,q,r)*turn(p,q,s)<0 && turn(r,s,p)*turn(r,s,q)<0
            || onSegment(p,q,r) || onSegment(p,q,s) || onSegment(r,s,p) || onSegment(r,s,q);
    };
    const passesHouse = (a,b,c) => {
        let low=0,high=1;
        for (const [axis,half] of [['x',32],['y',40]]) {
            const delta=points[b][axis]-points[a][axis],offset=points[c][axis]-points[a][axis];
            if (Math.abs(delta)<1e-8) { if (Math.abs(offset)>half) return false; }
            else {
                const left=(offset-half)/delta,right=(offset+half)/delta;
                low=Math.max(low,Math.min(left,right));high=Math.min(high,Math.max(left,right));
            }
        }
        return low<=high;
    };
    const candidates=[];
    for(let a=0;a<n;a++)for(let b=a+1;b<n;b++) {
        if(points.some((_,c)=>c!==a&&c!==b&&passesHouse(a,b,c))) continue;
        const length=Math.hypot(points[a].x-points[b].x,points[a].y-points[b].y);
        candidates.push({edge:[a,b],priority:length*(fallback ? 1 : .6+random()*1.4)});
    }
    candidates.sort((a,b)=>a.priority-b.priority);
    // Build a noncrossing pool first, including diagonals and cycles. Choosing a
    // random spanning tree afterwards avoids favoring the shortest grid edges.
    const edges=[];
    for(const {edge} of candidates) {
        if(!edges.some(other=>intersects(edge,other)))edges.push(edge);
    }
    if(edges.length<n+1||!connected({n,edges}))return null;
    return { n, edges, positions };
}

export class DeliveryGame {
    constructor(graph, start = 0, end = graph.n - 1) {
        this.graph = structuredClone(graph);
        this.setEndpoints(start, end);
    }
    setEndpoints(start, end) {
        if (![start,end].every(i => Number.isInteger(i) && i >= 0 && i < this.graph.n) || start === end) {
            throw new RangeError('Choose distinct houses');
        }
        this.start = start; this.end = end; this.reset();
    }
    reset() { this.order = [this.start]; this.paths = [[this.start]]; }
    get current() { return this.order.at(-1) ?? this.start; }
    get complete() { return this.order.length === this.graph.n && this.current === this.end; }
    inspect(target) {
        if (!Number.isInteger(target) || target < 0 || target >= this.graph.n) return { code: 'invalid', path: null };
        const path = shortestPath(this.graph, this.current, target);
        if (!connected(this.graph)) return { code: 'disconnected', path };
        if (this.order.includes(target)) return { code: 'delivered', path };
        if (target === this.end && this.order.length !== this.graph.n - 1) return { code: 'bobLast', path };
        if (!path) return { code: 'unreachable', path };
        if (path.length > 4) return { code: 'tooFar', path };
        return { code: 'ok', path };
    }
    deliver(target) {
        const result = this.inspect(target);
        if (result.code === 'ok') { this.order.push(target); this.paths.push(result.path); }
        return result;
    }
    undo() {
        if (this.order.length <= 1) return false;
        this.order.pop(); this.paths.pop(); return true;
    }
    get stuck() {
        return !this.complete && connected(this.graph)
            && !Array.from({ length: this.graph.n }, (_, i) => i).some(i => this.inspect(i).code === 'ok');
    }
    toggleRoad(a, b) {
        if (![a,b].every(i => Number.isInteger(i) && i >= 0 && i < this.graph.n) || a === b) return false;
        const key = edgeKey(a, b), index = this.graph.edges.findIndex(([x,y]) => edgeKey(x,y) === key);
        if (index < 0) this.graph.edges.push([Math.min(a,b),Math.max(a,b)]);
        else this.graph.edges.splice(index, 1);
        this.reset(); return true;
    }
}
