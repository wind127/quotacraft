// Offline synthetic decisions. A thrown exception never counts as a correct rejection.
import { burnRate } from '../src/planner.ts';

const fixtures = [
  ['ten-minute-boundary', true, [0, 5, 10]],
  ['regular', true, [0, 10, 20, 30]],
  ['half-hour-boundary', true, [0, 30, 60]],
  ['after-drop', true, [0, 5, 10, 15], 'restore'],
  ['after-account-change', true, [0, 5, 10, 15], 'account'],
  ['same-instant', false, [0, 0, 10]],
  ['duplicate-last', false, [0, 10, 10]],
  ['long-gap', false, [0, 5, 36]],
  ['switched-account', false, [0, 5, 10], 'account'],
  ['crossed-reset', false, [0, 5, 10], 'reset'],
];

function probe(minutes, mode) {
  const time = (minute) => Date.UTC(2026, 0, 1, 0, minute);
  const iso = (minute) => new Date(time(minute)).toISOString();
  const history = minutes.map((minute, index) => ({
    id: String(index),
    observedAt: iso(minute),
    source: 'codex',
    plan: 'plus',
    accountKey: index === 0 && mode === 'account' ? 'old' : 'new',
    windows: [
      {
        id: 'weekly',
        name: 'week',
        windowMinutes: 10080,
        usedPercent: index === 0 && mode === 'restore' ? 95 : 5 + minute,
        resetsAt: iso(index === 0 && mode === 'reset' ? 4 : 500),
      },
    ],
  }));
  const [row] = burnRate(history, time(minutes.at(-1)));
  if (row.perHour !== null && Math.abs(row.perHour - 60) > 1e-8) throw new Error('Incorrect rate');
  return row.perHour !== null;
}

const cases = fixtures.map(([id, expected, ...args]) => {
  try {
    const actual = probe(...args);
    if (typeof actual !== 'boolean') throw new TypeError('Expected a binary decision');
    return { id, expected, actual };
  } catch (error) {
    return { id, expected, actual: null, error: error.name };
  }
});
const failures = cases.filter((row) => row.expected !== row.actual).map((row) => row.id);
console.log(JSON.stringify({ suite: 'quotacraft', version: 1, cases, failures }, null, 2));
if (failures.length) process.exitCode = 1;
