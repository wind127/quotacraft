import type { Decision, Policy, QuotaSnapshot, Signal, Task } from './domain.js';

export function isFresh(q: QuotaSnapshot | null, policy: Policy, now: number) {
  if (!q || !q.windows.length) return false;
  const age = now - Date.parse(q.observedAt);
  return (
    age >= -60_000 &&
    age <= policy.staleMinutes * 60_000 &&
    q.windows.every((w) => w.resetsAt === null || Date.parse(w.resetsAt) > now)
  );
}

function isGlobalAnnouncement(s: Signal, now: number): s is Signal & { resetAt: string } {
  return (
    s.kind === 'announced' &&
    s.scope === 'all' &&
    s.origin !== 'demo' &&
    s.resetAt !== null &&
    Date.parse(s.resetAt) > now &&
    Date.parse(s.occurredAt) <= now &&
    Date.parse(s.knownAt) <= now &&
    now - Date.parse(s.knownAt) < 7 * 86400_000
  );
}

export function forecast(signals: Signal[], now: number) {
  // One event per 12h cluster: multiple posts about the same rollout are not extra resets.
  const events = signals
    .filter(
      (s) =>
        s.kind === 'confirmed' &&
        s.scope === 'all' &&
        s.origin !== 'demo' &&
        Date.parse(s.occurredAt) <= now &&
        Date.parse(s.knownAt) <= now,
    )
    .sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
  const dates: number[] = [];
  for (const s of events) {
    const t = Date.parse(s.occurredAt);
    if (!dates.length || t - dates.at(-1)! > 12 * 3600_000) dates.push(t);
  }
  const announcement = signals
    .filter((s) => isGlobalAnnouncement(s, now))
    .sort((a, b) => Date.parse(b.knownAt) - Date.parse(a.knownAt))[0];
  const gaps = dates.slice(1).map((t, i) => (t - dates[i]) / 86400_000);
  const age = dates.length ? (now - dates.at(-1)!) / 86400_000 : 0;
  const exposed = gaps.filter((g) => g > age);
  const enough = gaps.length >= 10 && exposed.length >= 5;
  const probability = (days: number) =>
    enough ? (exposed.filter((g) => g <= age + days).length + 2) / (exposed.length + 4) : null;
  return {
    status: announcement ? 'announced' : enough ? 'experimental' : 'insufficient_history',
    probability24h: probability(1),
    probability72h: probability(3),
    probability7d: probability(7),
    sampleCount: gaps.length,
    conditionalSamples: exposed.length,
    lastResetAt: dates.length ? new Date(dates.at(-1)!).toISOString() : null,
    announcedAt: announcement?.resetAt ?? null,
    sourceUrl: announcement?.sourceUrl ?? null,
    method:
      'Conditional empirical survival with Beta(2,2) smoothing. Not calibrated; announcements remain separate from predictions.',
  };
}

// All amounts are percentage points. Ignore floating-point residue at a budget boundary
// (for instance, 100 - 79.9 - 20 is slightly less than 0.1).
function positiveDifference(a: number, b: number) {
  const difference = a - b;
  return difference > 1e-10 ? difference : 0;
}

export function makePlan(
  tasks: Task[],
  q: QuotaSnapshot | null,
  policy: Policy,
  signals: Signal[],
  now = Date.now(),
) {
  const fresh = isFresh(q, policy, now);
  const remaining = q?.windows.length ? Math.min(...q.windows.map((w) => 100 - w.usedPercent)) : 0;
  let budget = positiveDifference(remaining, policy.reservePercent);
  const initialBudget = budget;
  const upcoming = signals.some(
    (s) => isGlobalAnnouncement(s, now) && Date.parse(s.resetAt) - now < 24 * 3600_000,
  );
  // An announcement can lower the protected floor, never replenish a depleted window.
  const release =
    fresh && policy.opportunistic && upcoming
      ? Math.min(policy.opportunityPercent, policy.reservePercent)
      : 0;
  const protectedReserve = policy.reservePercent - release;
  const opportunity = Math.min(release, positiveDifference(remaining, protectedReserve));
  let opportunityBudget = opportunity;
  const boundary = Math.min(
    ...(q?.windows.map((w) => (w.resetsAt ? Date.parse(w.resetsAt) : Infinity)) ?? [Infinity]),
  );
  let cursor = now;
  const rank = { must: 0, should: 1, could: 2 };
  const ordered = [...tasks].sort((a, b) => {
    if (a.status === 'running' || b.status === 'running')
      return Number(b.status === 'running') - Number(a.status === 'running');
    return (
      rank[a.priority] - rank[b.priority] ||
      (a.deadline ? Date.parse(a.deadline) : Infinity) -
        (b.deadline ? Date.parse(b.deadline) : Infinity) ||
      a.estimateHigh - b.estimateHigh ||
      a.createdAt.localeCompare(b.createdAt)
    );
  });
  const decisions: Decision[] = ordered.map((task) => {
    const model =
      task.quality === 'high'
        ? policy.modelHigh
        : task.quality === 'economy'
          ? policy.modelEconomy
          : policy.modelBalanced;
    const cost =
      task.status === 'running' ? task.finishReserve : task.estimateHigh + task.finishReserve;
    const d: Decision = {
      taskId: task.id,
      action: 'wait',
      reason: '',
      budget: cost,
      model,
      effort: task.quality === 'high' ? 'high' : task.quality === 'economy' ? 'low' : 'medium',
      startsAt: null,
      projectedFinish: null,
      deadlineRisk: false,
      opportunity: false,
    };
    if (task.status === 'done') return { ...d, action: 'done', reason: '任务已验收' };
    if (task.status === 'review')
      return { ...d, action: 'review', reason: '等待确认验收结果，完成前不启动同一任务' };
    if (task.status === 'paused') return { ...d, reason: '已保存断点；检查进度后点击恢复' };
    if (!fresh)
      return {
        ...d,
        reason: '额度数据缺失、过期或窗口已到期，请同步后再安排',
        deadlineRisk: Boolean(
          task.deadline && Date.parse(task.deadline) <= now + task.minutes * 60_000,
        ),
      };
    const extra = positiveDifference(cost, budget);
    if (task.status === 'running') {
      opportunityBudget = positiveDifference(opportunityBudget, extra);
      budget = positiveDifference(budget, cost);
      cursor += task.minutes * 60_000;
      return {
        ...d,
        action: 'finish',
        reason: '优先收尾并完成验证，暂缓其他任务',
        startsAt: new Date(now).toISOString(),
        projectedFinish: new Date(cursor).toISOString(),
        deadlineRisk: Boolean(task.deadline && cursor > Date.parse(task.deadline)),
      };
    }
    const finish = cursor + task.minutes * 60_000;
    const deadlineRiskAfterReset = Boolean(
      task.deadline &&
      Math.max(cursor, boundary) + task.minutes * 60_000 > Date.parse(task.deadline),
    );
    const canUseOpportunity =
      task.priority === 'could' && extra > 0 && positiveDifference(extra, opportunityBudget) === 0;
    if (extra > 0 && !canUseOpportunity) {
      d.reason = `本轮可用预算不足；需要 ${cost.toFixed(1)} 个百分点，预留额度 ${policy.reservePercent}%`;
      d.deadlineRisk = deadlineRiskAfterReset;
      return d;
    }
    if (finish >= boundary)
      return {
        ...d,
        reason: '预计执行跨越额度窗口，等待恢复后重新评估',
        deadlineRisk: deadlineRiskAfterReset,
      };
    if (canUseOpportunity) {
      opportunityBudget = positiveDifference(opportunityBudget, extra);
      budget = 0;
      d.opportunity = true;
    } else budget = positiveDifference(budget, cost);
    d.action = 'ready';
    d.reason =
      task.priority === 'must'
        ? '优先保障必做任务，已计入收尾预算'
        : d.opportunity
          ? '使用你允许的临时重置机会预算'
          : '预算充足，按截止时间安排';
    d.startsAt = new Date(cursor).toISOString();
    d.projectedFinish = new Date(finish).toISOString();
    cursor = finish;
    d.deadlineRisk = Boolean(task.deadline && finish > Date.parse(task.deadline));
    return d;
  });
  return {
    decisions,
    fresh,
    remaining,
    availableBudget: initialBudget,
    unallocatedBudget: budget,
    opportunityBudget: opportunity,
    allocated: decisions
      .filter((d) => d.action === 'ready' || d.action === 'finish')
      .reduce((n, d) => n + d.budget, 0),
    readyCount: decisions.filter((d) => d.action === 'ready').length,
    nextResetAt:
      q?.windows
        .filter((w) => w.resetsAt)
        .sort((a, b) => Date.parse(a.resetsAt!) - Date.parse(b.resetsAt!))[0]?.resetsAt ?? null,
  };
}

export function burnRate(history: QuotaSnapshot[], now: number) {
  const current = history.at(-1);
  if (!current) return [];
  return current.windows.map((w) => {
    const compatible = history.filter(
      (q) =>
        q.source === current.source &&
        q.accountKey === current.accountKey &&
        q.plan === current.plan &&
        now - Date.parse(q.observedAt) <= 6 * 3600_000 &&
        Date.parse(q.observedAt) <= Math.min(now, Date.parse(current.observedAt)) &&
        q.windows.some(
          (x) =>
            x.id === w.id &&
            Number.isFinite(x.usedPercent) &&
            x.usedPercent >= 0 &&
            x.usedPercent <= 100,
        ),
    );
    // A refresh retry can return the same instant twice. Keep its latest reading.
    const unique = [...new Map(compatible.map((q) => [Date.parse(q.observedAt), q])).values()].sort(
      (a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt),
    );
    // Start a new segment after any restoration; never average across a reset.
    let start = unique.length - 1;
    while (start > 0) {
      const previous = unique[start - 1].windows.find((x) => x.id === w.id)!;
      const next = unique[start].windows.find((x) => x.id === w.id)!;
      if (
        previous.windowMinutes !== w.windowMinutes ||
        previous.resetsAt !== w.resetsAt ||
        next.usedPercent < previous.usedPercent ||
        Date.parse(unique[start].observedAt) - Date.parse(unique[start - 1].observedAt) >
          30 * 60_000
      )
        break;
      start--;
    }
    const samples = unique.slice(start);
    const first = samples[0];
    const hours = first
      ? (Date.parse(current.observedAt) - Date.parse(first.observedAt)) / 3600_000
      : 0;
    const change = first
      ? w.usedPercent - first.windows.find((x) => x.id === w.id)!.usedPercent
      : 0;
    const valid = samples.at(-1) === current && (!w.resetsAt || Date.parse(w.resetsAt) > now);
    const rate =
      valid && samples.length >= 3 && hours >= 1 / 6 && change > 0 ? change / hours : null;
    const basis = !valid
      ? '读数无效或窗口已重置'
      : samples.length < 3 || hours < 1 / 6
        ? '至少需要 3 次连续读数，覆盖 10 分钟'
        : change <= 0
          ? '尚未观察到消耗'
          : '按连续样本的净消耗估计';
    const hoursLeft = w.resetsAt ? Math.max(0, (Date.parse(w.resetsAt) - now) / 3600_000) : null;
    return {
      id: w.id,
      name: w.name,
      basis,
      spanMinutes: samples.length && valid ? Math.round(hours * 60) : 0,
      perHour: rate,
      minutesToEmpty: rate ? ((100 - w.usedPercent) / rate) * 60 : null,
      sustainablePerHour:
        valid && hoursLeft && hoursLeft > 0 ? (100 - w.usedPercent) / hoursLeft : null,
      samples: samples.length,
    };
  });
}
