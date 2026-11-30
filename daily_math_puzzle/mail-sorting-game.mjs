export const PEOPLE_COUNTS = [3, 4, 5, 6, 7, 8];

function shuffle(items, random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

export function generateLetters(people = 4, random = Math.random) {
    if (!PEOPLE_COUNTS.includes(people)) throw new RangeError('Unsupported number of people');
    const senders = Array.from({ length: people * 3 }, (_, i) => Math.floor(i / 3));
    const recipients = shuffle(senders, random);
    // Swap addresses to avoid self-addressed letters without changing anyone's totals.
    for (let i = 0; i < senders.length; i++) {
        if (senders[i] !== recipients[i]) continue;
        const candidates = senders.map((_, j) => j).filter(j =>
            senders[j] !== recipients[i] && recipients[j] !== senders[i]);
        const j = candidates[Math.floor(random() * candidates.length)];
        [recipients[i], recipients[j]] = [recipients[j], recipients[i]];
    }
    return shuffle(senders.map((sender, i) => ({ sender, recipient: recipients[i] })), random)
        .map((letter, i) => ({ id: i + 1, ...letter, day: 0 }));
}

export function createState(letters) {
    const ids = new Set();
    for (const letter of letters) {
        if (!Number.isInteger(letter.id) || ids.has(letter.id) ||
            !Number.isInteger(letter.sender) || letter.sender < 0 ||
            !Number.isInteger(letter.recipient) || letter.recipient < 0) {
            throw new TypeError('Invalid letter');
        }
        ids.add(letter.id);
    }
    for (const role of ['sender', 'recipient']) {
        const counts = new Map();
        for (const letter of letters) {
            counts.set(letter[role], (counts.get(letter[role]) ?? 0) + 1);
            if (counts.get(letter[role]) > 3) throw new RangeError('More than three letters per role');
        }
    }
    return { letters: letters.map(letter => ({ ...letter, day: 0 })), history: [] };
}

export function moveLetter(state, id, day) {
    if (!Number.isInteger(day) || day < 0 || day > 3) throw new RangeError('Invalid day');
    const letter = state.letters.find(item => item.id === id);
    if (!letter) throw new RangeError('Unknown letter');
    if (letter.day === day) return state;
    return {
        letters: state.letters.map(item => item.id === id ? { ...item, day } : item),
        history: [...state.history, state.letters.map(item => item.day)],
    };
}

export function undoMove(state) {
    if (!state.history.length) return state;
    const days = state.history.at(-1);
    return {
        letters: state.letters.map((letter, i) => ({ ...letter, day: days[i] })),
        history: state.history.slice(0, -1),
    };
}

export function resetLetters(state) {
    return createState(state.letters);
}

export function assessLetters(letters) {
    const conflicts = [];
    const flags = new Map(letters.map(letter => [letter.id, new Set()]));
    const counts = [0, 0, 0, 0];
    for (const letter of letters) counts[letter.day]++;
    for (let day = 1; day <= 3; day++) {
        for (const role of ['sender', 'recipient']) {
            const groups = new Map();
            for (const letter of letters.filter(item => item.day === day)) {
                if (!groups.has(letter[role])) groups.set(letter[role], []);
                groups.get(letter[role]).push(letter.id);
            }
            for (const [person, ids] of groups) {
                if (ids.length < 2) continue;
                conflicts.push({ day, role, person, ids });
                for (const id of ids) flags.get(id).add(role);
            }
        }
    }
    return {
        conflicts, flags, counts,
        assigned: letters.length - counts[0], total: letters.length,
        complete: letters.length > 0 && counts[0] === 0 && conflicts.length === 0,
    };
}
