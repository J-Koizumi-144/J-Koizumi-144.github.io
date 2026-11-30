import { generateLetters, createState, moveLetter, undoMove, resetLetters, assessLetters } from './mail-sorting-game.mjs';

const root = document.getElementById('mail-sorting');
const find = selector => root.querySelector(selector);
const all = selector => [...root.querySelectorAll(selector)];
const person = index => String.fromCharCode(65 + index);
const copy = {
    en: {
        language: '言語', people: 'People', newLetters: 'New letters',
        instruction: 'Select a letter, then tap a delivery day.',
        keys: 'With a letter focused, press 1, 2 or 3 to choose a day, or 0 to return it. Arrow keys move between letters; Escape cancels selection.',
        unsorted: 'Unsorted', day1: 'Day 1', day2: 'Day 2', day3: 'Day 3', emptyDay: 'No letters',
        emptySource: 'All letters sorted', undo: 'Undo', reset: 'Reset', highlight: 'Show conflicts',
        to: 'To', from: 'From', ready: 'Choose a letter.', clear: 'No conflicts so far.',
        complete: '✓ All letters sorted. Every day works!', conflict: 'Some senders or recipients appear twice on the same day.',
        selected: letter => `${person(letter.sender)} → ${person(letter.recipient)}: choose a delivery day.`,
        progress: (n, total) => `${n} / ${total} sorted`, clashes: n => n === 1 ? '1 conflict' : `${n} conflicts`,
        trayOK: '✓ Clear', trayClashes: n => `! ${n} ${n === 1 ? 'conflict' : 'conflicts'}`,
        letter: letter => `Letter ${letter.id}, from ${person(letter.sender)} to ${person(letter.recipient)}`,
        tray: (name, n) => `${name}, ${n} ${n === 1 ? 'letter' : 'letters'}`,
        roleConflict: (role, name, n) => `${role === 'sender' ? 'From' : 'To'} ${name} × ${n}`,
    },
    ja: {
        language: 'Language', people: '人数', newLetters: '別の手紙',
        instruction: '手紙を選んでから，配達日をタップしてください．',
        keys: '手紙にフォーカスした状態で1・2・3を押すと配達日を指定でき，0で未仕分けに戻せます．矢印キーで手紙を選び，Escapeで選択を解除できます．',
        unsorted: '未仕分け', day1: '1日目', day2: '2日目', day3: '3日目', emptyDay: '手紙なし',
        emptySource: '仕分け済み', undo: '1手戻す', reset: 'リセット', highlight: '重複を強調',
        to: '宛先', from: '差出', ready: '手紙を選んでください．', clear: '今のところ重複はありません．',
        complete: '✓ 仕分け完了．どの日も条件を満たしています！', conflict: '同じ日に差出人か受取人が重複しています．',
        selected: letter => `${person(letter.sender)} → ${person(letter.recipient)}：配達日を選んでください．`,
        progress: (n, total) => `${n} / ${total} 通を仕分け`, clashes: n => `重複 ${n}件`,
        trayOK: '✓ 重複なし', trayClashes: n => `! 重複 ${n}件`,
        letter: letter => `手紙${letter.id}，差出人${person(letter.sender)}，受取人${person(letter.recipient)}`,
        tray: (name, n) => `${name}，${n}通`,
        roleConflict: (role, name, n) => `${role === 'sender' ? '差出' : '宛先'} ${name} × ${n}`,
    },
};
let language = 'en';
let state = createState(generateLetters(4));
let selected = null;
const cards = new Map();
const t = () => copy[language];
const trayName = day => t()[day === 0 ? 'unsorted' : `day${day}`];

function cardFor(letter) {
    if (!cards.has(letter.id)) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'mail-envelope';
        card.dataset.letter = letter.id;
        card.setAttribute('aria-describedby', 'mail-key-help');
        card.innerHTML = '<span class="mail-stamp" aria-hidden="true">✧</span>' +
            '<span class="mail-address mail-to"><small></small><strong></strong></span>' +
            '<span class="mail-address mail-from"><small></small><strong></strong></span>' +
            '<span class="mail-serial" aria-hidden="true"></span>' +
            '<span class="mail-conflict-mark" aria-hidden="true" hidden>!</span>';
        cards.set(letter.id, card);
    }
    return cards.get(letter.id);
}

function render() {
    const result = assessLetters(state.letters);
    const highlight = find('#mail-highlight').checked;
    const selection = state.letters.find(letter => letter.id === selected);
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    const scrollPositions = all('.mail-slots').map(slots => slots.scrollTop);
    root.lang = language;
    root.classList.toggle('has-selection', selected !== null);
    root.classList.toggle('is-complete', result.complete);
    root.dataset.complete = String(result.complete);
    for (const element of all('[data-copy]')) element.textContent = t()[element.dataset.copy];
    find('#mail-language-label').lang = language === 'en' ? 'ja' : 'en';
    for (let day = 0; day <= 3; day++) {
        const tray = find(`.mail-tray[data-day="${day}"]`);
        const slots = tray.querySelector('.mail-slots');
        const issues = result.conflicts.filter(item => item.day === day);
        const dayLetters = state.letters.filter(letter => letter.day === day);
        const desiredCards = dayLetters.map(cardFor);
        // Retain nodes and focus during translations, selection, and most moves.
        for (const card of [...slots.children]) if (!desiredCards.includes(card)) card.remove();
        desiredCards.forEach((card, index) => {
            if (slots.children[index] !== card) slots.insertBefore(card, slots.children[index] ?? null);
        });
        tray.querySelector('.mail-count').textContent = result.counts[day];
        const destination = tray.querySelector('.mail-destination');
        destination.setAttribute('aria-label', t().tray(trayName(day), result.counts[day]));
        destination.disabled = !selection || selection.day === day;
        tray.querySelector('.mail-empty').hidden = dayLetters.length > 0;
        tray.classList.toggle('has-conflict', highlight && issues.length > 0);
        if (day > 0) {
            const status = tray.querySelector('.mail-tray-status');
            status.textContent = issues.length ? t().trayClashes(issues.length) : dayLetters.length ? t().trayOK : '';
            status.title = issues.map(issue => t().roleConflict(issue.role, person(issue.person), issue.ids.length)).join(' · ');
            status.setAttribute('aria-label', issues.length ? status.title : status.textContent);
        }
    }
    for (const letter of state.letters) {
        const card = cardFor(letter);
        const flags = result.flags.get(letter.id);
        card.dataset.sender = letter.sender;
        card.dataset.recipient = letter.recipient;
        card.dataset.day = letter.day;
        card.setAttribute('aria-pressed', String(selected === letter.id));
        const issueText = [...flags].map(role => t().roleConflict(role, person(letter[role]), state.letters.filter(item => item.day === letter.day && item[role] === letter[role]).length)).join(' · ');
        card.setAttribute('aria-label', `${t().letter(letter)}; ${trayName(letter.day)}${issueText ? '; ' + issueText : ''}`);
        card.title = `${t().letter(letter)}${issueText ? ' · ' + issueText : ''}`;
        card.querySelector('.mail-to small').textContent = t().to;
        card.querySelector('.mail-to strong').textContent = person(letter.recipient);
        card.querySelector('.mail-from small').textContent = t().from;
        card.querySelector('.mail-from strong').textContent = person(letter.sender);
        card.querySelector('.mail-serial').textContent = String(letter.id).padStart(2, '0');
        card.classList.toggle('has-conflict', highlight && flags.size > 0);
        card.querySelector('.mail-conflict-mark').hidden = !(highlight && flags.size > 0);
        card.querySelector('.mail-to').classList.toggle('is-conflict', highlight && flags.has('recipient'));
        card.querySelector('.mail-from').classList.toggle('is-conflict', highlight && flags.has('sender'));
    }
    find('#mail-progress').textContent = t().progress(result.assigned, result.total);
    find('#mail-conflicts').textContent = t().clashes(result.conflicts.length);
    const message = find('#mail-status');
    message.textContent = selection ? t().selected(selection) : result.complete ? t().complete :
        result.conflicts.length ? t().conflict : result.assigned ? t().clear : t().ready;
    message.dataset.state = selection ? 'selected' : result.complete ? 'complete' : result.conflicts.length ? 'conflict' : 'ready';
    find('#mail-undo').disabled = state.history.length === 0;
    find('#mail-reset').disabled = result.assigned === 0 && state.history.length === 0;
    all('.mail-slots').forEach((slots, index) => { slots.scrollTop = scrollPositions[index]; });
    if (focused?.isConnected && !focused.disabled && document.activeElement !== focused) focused.focus({ preventScroll: true });
}

function move(id, day) {
    state = moveLetter(state, id, day);
    selected = null;
    render();
    const card = cards.get(id);
    card.focus({ preventScroll: true });
    const slots = card.parentElement;
    const bounds = card.getBoundingClientRect();
    const parent = slots.getBoundingClientRect();
    if (bounds.bottom > parent.bottom) slots.scrollTop += bounds.bottom - parent.bottom;
    if (bounds.top < parent.top) slots.scrollTop += bounds.top - parent.top;
}

function newLetters() {
    selected = null;
    state = createState(generateLetters(Number(find('#mail-people').value)));
    cards.clear();
    all('.mail-slots').forEach(slots => { slots.replaceChildren(); slots.scrollTop = 0; });
    render();
}

find('#mail-new').addEventListener('click', newLetters);
find('#mail-people').addEventListener('change', newLetters);
find('#mail-language').addEventListener('change', event => { language = event.target.value; render(); });
find('#mail-highlight').addEventListener('change', render);
find('#mail-undo').addEventListener('click', () => { selected = null; state = undoMove(state); render(); });
find('#mail-reset').addEventListener('click', () => { selected = null; state = resetLetters(state); render(); });

root.addEventListener('click', event => {
    const card = event.target.closest('.mail-envelope');
    if (card) {
        const id = Number(card.dataset.letter);
        selected = selected === id ? null : id;
        render();
        return;
    }
    const destination = event.target.closest('.mail-destination');
    if (destination && !destination.disabled && selected !== null) move(selected, Number(destination.dataset.destination));
});

root.addEventListener('keydown', event => {
    if (event.key === 'Escape') { selected = null; render(); event.preventDefault(); return; }
    const card = event.target.closest('.mail-envelope');
    if (!card) return;
    if (/^[0-3]$/.test(event.key)) {
        event.preventDefault();
        move(Number(card.dataset.letter), Number(event.key));
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const siblings = [...card.parentElement.children];
        const columns = getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length;
        const index = siblings.indexOf(card);
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? siblings.length - 1 : Math.max(0, Math.min(siblings.length - 1, index + step));
        siblings[next]?.focus({ preventScroll: true });
        siblings[next]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
});

render();
root.hidden = false;
