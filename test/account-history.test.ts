import { afterEach, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/store';
import { Service } from '../src/service';
import * as codex from '../src/codex';

const start = Date.parse('2026-01-01T00:00:00Z');
const at = (minute: number) => new Date(start + minute * 60000).toISOString();
function sample(accountKey: string, minute: number, usedPercent: number, reset = 30) {
  return {
    id: accountKey + minute,
    observedAt: at(minute),
    accountKey,
    source: 'codex' as const,
    plan: 'plus',
    windows: [
      { id: 'weekly', name: 'Weekly', usedPercent, resetsAt: at(reset), windowMinutes: 10080 },
    ],
  };
}

afterEach(() => vi.restoreAllMocks());

it('keeps accounts separate and deduplicates reminders across a restart and reset', () => {
  const dir = mkdtempSync(join(tmpdir(), 'quota-test-'));
  const file = join(dir, 'test.sqlite');
  let service = new Service(new Store(file));
  try {
    service.saveQuota(sample('first', 0, 92));
    service.tickNotices(start);
    service.tickNotices(start);
    service.saveQuota(sample('second', 1, 30));
    service.tickNotices(start + 60000);
    expect(service.store.notices().filter((n) => n.kind === 'restore')).toHaveLength(0);
    service.store.close();
    service = new Service(new Store(file));
    service.saveQuota(sample('first', 25, 94));
    service.tickNotices(start + 25 * 60000);
    service.tickNotices(start + 30 * 60000);
    expect(service.snapshot(start + 30 * 60000).plan.fresh).toBe(false);
    service.saveQuota(sample('first', 31, 20, 60));
    service.tickNotices(start + 31 * 60000);
    service.saveQuota(sample('first', 32, 5, 60));
    const state = service.snapshot(start + 32 * 60000);
    expect(state.notices.filter((n) => n.kind === 'upcoming')).toHaveLength(3);
    expect(state.notices.filter((n) => n.kind === 'reserve')).toHaveLength(1);
    expect(state.notices.filter((n) => n.kind === 'restore').map((n) => n.title)).toEqual([
      '已观察到周期额度恢复',
    ]);
    expect(state.accountHistory.map((a) => [a.label, a.remaining, a.fresh])).toEqual([
      ['first', 95, true],
      ['second', 70, false],
    ]);
    expect(() => service.saveQuota(sample('second', 4, 15))).toThrow('早于');
    expect(service.store.quota()?.id).toBe('first32');
  } finally {
    service.store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

it('rearms reserve warnings after recovery if the provider gives no reset time', () => {
  const service = new Service(new Store(':memory:'));
  try {
    [94, 96, 30, 94, 95].forEach((percent, minute) => {
      const q = sample('first', minute, percent);
      service.saveQuota({ ...q, windows: [{ ...q.windows[0], resetsAt: null }] });
    });
    expect(service.store.notices().filter((n) => n.kind === 'reserve')).toHaveLength(2);
  } finally {
    service.store.close();
  }
});

it('excludes expired and differently sized windows from burn forecasts', () => {
  const service = new Service(new Store(':memory:'));
  try {
    for (const minute of [0, 5, 10]) {
      const q = sample('first', minute, 30 + minute);
      if (minute === 10) q.windows[0].windowMinutes = 300;
      service.saveQuota(q);
    }
    const burn = service.snapshot(start + 10 * 60000).burn[0];
    expect(burn.samples).toBe(1);
    expect(burn.perHour).toBeNull();
    expect(service.snapshot(start + 30 * 60000).burn).toEqual([]);
  } finally {
    service.store.close();
  }
});

it('uses the last reading for the returning account, without comparing different plans', () => {
  const service = new Service(new Store(':memory:'));
  try {
    service.saveQuota(sample('first', 0, 92));
    service.saveQuota(sample('second', 1, 1));
    service.saveQuota(sample('first', 32, 25, 60));
    service.saveQuota({ ...sample('first', 33, 0, 60), plan: 'pro' });
    expect(service.store.notices().filter((n) => n.kind === 'restore')).toHaveLength(1);
  } finally {
    service.store.close();
  }
});

it('combines concurrent reads and blocks stale scheduling until successful recovery', async () => {
  const service = new Service(new Store(':memory:'));
  const read = vi
    .spyOn(codex, 'readQuota')
    .mockRejectedValueOnce(new Error('private-provider-text'))
    .mockResolvedValueOnce(sample('first', 2, 25));
  try {
    service.saveQuota(sample('first', 0, 20));
    const outcomes = await Promise.allSettled([service.refreshQuota(), service.refreshQuota()]);
    expect(read).toHaveBeenCalledTimes(1);
    expect(outcomes.every((r) => r.status === 'rejected')).toBe(true);
    const failed = service.snapshot(start + 60000);
    expect(failed.quota?.id).toBe('first0');
    expect(failed.plan.fresh).toBe(false);
    expect(JSON.stringify(failed)).not.toContain('private-provider-text');
    await service.refreshQuota();
    expect(service.snapshot(start + 120000).plan.fresh).toBe(true);
    expect(service.snapshot().syncFailedAt).toBeNull();
  } finally {
    service.store.close();
  }
});

it('reports a missing CLI on the first read without inventing a prior balance', async () => {
  const service = new Service(new Store(':memory:'));
  vi.spyOn(codex, 'readQuota').mockRejectedValueOnce(new codex.CliSetupError('未找到 Codex CLI'));
  try {
    await expect(service.refreshQuota()).rejects.toThrow('未找到 Codex CLI');
    const state = service.snapshot();
    expect(state.quota).toBeNull();
    expect(state.syncHint).toBe('未找到 Codex CLI');
    expect(state.plan.fresh).toBe(false);
    expect(state.executionEnabled).toBe(false);
  } finally {
    service.store.close();
  }
});
