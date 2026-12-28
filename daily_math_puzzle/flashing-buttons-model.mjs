export function validate(n, period, starts) {
  if (!Number.isInteger(n) || n < 2 || n > 8 || !Number.isInteger(period) || period < 1 || period > 24 || !Array.isArray(starts) || starts.length !== n + 1 || starts.some(x => !Number.isInteger(x) || x < 0 || x >= period)) throw new RangeError('Invalid schedule');
}
export function makeSchedule(n = 3, period = 6) {
  const starts = Array.from({length: n + 1}, (_, i) => i % period);
  validate(n, period, starts);
  return {n, period, starts};
}
export function delay(source, target) {
  return source === target ? 0 : source === 0 || target === 0 ? 1 : 2;
}
export function eventsAt(schedule, time) {
  const {n, period, starts} = schedule;
  validate(n, period, starts);
  return starts.map((_, target) => starts.flatMap((start, source) => {
    const elapsed = time - start - delay(source, target);
    return elapsed >= 0 && elapsed % period === 0 ? [source] : [];
  }));
}
export function inspectSchedule(schedule) {
  const {n, period, starts} = schedule;
  validate(n, period, starts);
  const collisions = starts.map((_, target) => {
    const slots = Array.from({length: period}, () => []);
    starts.forEach((start, source) => slots[(start + delay(source, target)) % period].push(source));
    return slots.filter(sources => sources.length > 1).length;
  });
  return {collisions, collisionSlots: collisions.reduce((a, b) => a + b, 0), valid: collisions.every(x => x === 0)};
}
export function timeline(schedule) {
  return Array.from({length: 2 * schedule.period}, (_, time) => eventsAt(schedule, time));
}
