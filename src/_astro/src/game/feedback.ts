import type { TurnContext } from '@/api/types.ts';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Game logic#Farm delta feedback]]
export interface FarmAlertRef {
  readonly id: string;
  /** Kind or message the alert carried, so a cleared alert can be named. */
  readonly reason?: string;
  /** Alert family the engine published (event, work_order, finance). */
  readonly source?: string;
  /** Published severity, when the alert carries one. */
  readonly severity?: string;
}

export interface FarmSnapshot {
  readonly day: number;
  readonly phase: string;
  readonly cashCents: number;
  readonly inboxCount: number;
  readonly alertCount: number;
  readonly deadlineCount: number;
  /** Alert ids (and reasons) the turn carried, when they are published. */
  readonly alerts?: readonly FarmAlertRef[];
  /** Debt and NAV the finance view published at this snapshot. */
  readonly debtCents?: number;
  readonly navCents?: number;
  /** Work-order ids present at this snapshot, when the context publishes them. */
  readonly workOrderIds?: readonly string[];
  /** Opportunity ids present at this snapshot, when the context publishes them. */
  readonly opportunityIds?: readonly string[];
  /** Active enterprise domains the observation derived from state presence. */
  readonly domains?: readonly string[];
  /** Open lender covenant breaches published at this snapshot. */
  readonly openBreaches?: number;
}

export interface FarmDelta {
  readonly changed: boolean;
  /** True when a snapshot was missing, so no before/after comparison exists. */
  readonly unavailable?: boolean;
  readonly cashDeltaCents: number;
  readonly newMessages: number;
  readonly alertDelta: number;
  readonly deadlineDelta: number;
  readonly dayChanged: boolean;
  readonly phaseChanged: boolean;
  /** Alert ids/reasons present before the refresh and gone after it. */
  readonly clearedAlerts?: readonly FarmAlertRef[];
  /** Alert ids/reasons that appeared between the two snapshots. */
  readonly newAlerts?: readonly FarmAlertRef[];
  /** Debt and NAV movement between the two snapshots. */
  readonly debtDeltaCents?: number;
  readonly navDeltaCents?: number;
  /** Work-order ids that appeared or disappeared between snapshots. */
  readonly newWorkOrderIds?: readonly string[];
  readonly clearedWorkOrderIds?: readonly string[];
  /** Enterprise domains the engine activated between the two snapshots. */
  readonly newDomains?: readonly string[];
  /** Opportunity ids that opened or expired between the two snapshots. */
  readonly newOpportunityIds?: readonly string[];
  readonly clearedOpportunityIds?: readonly string[];
  /** Change in open lender covenant breaches between the two snapshots. */
  readonly breachDelta?: number;
}

const NO_DELTA: FarmDelta = {
  changed: false,
  cashDeltaCents: 0,
  newMessages: 0,
  alertDelta: 0,
  deadlineDelta: 0,
  dayChanged: false,
  phaseChanged: false,
};

function alertRefs(alerts: readonly unknown[]): FarmAlertRef[] {
  const refs: FarmAlertRef[] = [];
  for (const entry of alerts) {
    if (typeof entry !== 'object' || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const id = record['id'];
    if (typeof id !== 'string' || id.length === 0) continue;
    const reason =
      typeof record['kind'] === 'string'
        ? record['kind']
        : typeof record['message'] === 'string'
          ? record['message']
          : undefined;
    const source = typeof record['kind'] === 'string' ? record['kind'] : undefined;
    const severity =
      typeof record['severity'] === 'string' ? record['severity'] : undefined;
    refs.push({
      id,
      ...(reason === undefined ? {} : { reason }),
      ...(source === undefined ? {} : { source }),
      ...(severity === undefined ? {} : { severity }),
    });
  }
  return refs;
}

export function snapshotFromContext(
  context: TurnContext | undefined,
  inboxCount: number,
): FarmSnapshot | undefined {
  if (context === undefined) return undefined;
  return {
    day: context.session.day,
    phase: context.session.phase,
    cashCents: context.finance.cashCents,
    inboxCount,
    alertCount: context.alerts.length,
    deadlineCount: context.deadlines.length,
    alerts: alertRefs(context.alerts),
    debtCents: context.finance.debtCents,
    ...(context.finance.navCents === undefined
      ? {}
      : { navCents: context.finance.navCents }),
    workOrderIds: (context.workOrders ?? [])
      .map((order) => (order as { id?: unknown }).id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0),
    opportunityIds: (context.opportunities ?? [])
      .map((entry) => (entry as { id?: unknown }).id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0),
    ...(context.domains === undefined
      ? {}
      : {
          domains: context.domains.filter(
            (domain): domain is string => typeof domain === 'string',
          ),
        }),
    ...(context.desks?.lender?.openBreaches === undefined
      ? {}
      : { openBreaches: context.desks.lender.openBreaches }),
  };
}

export function computeFarmDelta(
  before: FarmSnapshot | undefined,
  after: FarmSnapshot | undefined,
): FarmDelta {
  if (before === undefined || after === undefined) {
    return { ...NO_DELTA, unavailable: true };
  }
  const cashDeltaCents = after.cashCents - before.cashCents;
  const newMessages = Math.max(0, after.inboxCount - before.inboxCount);
  const alertDelta = after.alertCount - before.alertCount;
  const deadlineDelta = after.deadlineCount - before.deadlineCount;
  const dayChanged = after.day !== before.day;
  const phaseChanged = after.phase !== before.phase;
  const clearedAlerts =
    before.alerts === undefined || after.alerts === undefined
      ? undefined
      : before.alerts.filter(
          (entry) => !after.alerts?.some((next) => next.id === entry.id),
        );
  const newAlerts =
    before.alerts === undefined || after.alerts === undefined
      ? undefined
      : after.alerts.filter(
          (entry) => !before.alerts?.some((prev) => prev.id === entry.id),
        );
  const debtDeltaCents =
    before.debtCents === undefined || after.debtCents === undefined
      ? undefined
      : after.debtCents - before.debtCents;
  const navDeltaCents =
    before.navCents === undefined || after.navCents === undefined
      ? undefined
      : after.navCents - before.navCents;
  const beforeOrders = before.workOrderIds ?? [];
  const afterOrders = after.workOrderIds ?? [];
  const newWorkOrderIds = afterOrders.filter(
    (id) => !beforeOrders.includes(id),
  );
  const clearedWorkOrderIds = beforeOrders.filter(
    (id) => !afterOrders.includes(id),
  );
  const beforeOpportunities = before.opportunityIds ?? [];
  const afterOpportunities = after.opportunityIds ?? [];
  const newOpportunityIds = afterOpportunities.filter(
    (id) => !beforeOpportunities.includes(id),
  );
  const clearedOpportunityIds = beforeOpportunities.filter(
    (id) => !afterOpportunities.includes(id),
  );
  const beforeDomains = before.domains ?? [];
  const newDomains = (after.domains ?? []).filter(
    (domain) => !beforeDomains.includes(domain),
  );
  const breachDelta =
    before.openBreaches === undefined || after.openBreaches === undefined
      ? undefined
      : after.openBreaches - before.openBreaches;
  return {
    changed:
      cashDeltaCents !== 0 ||
      newMessages > 0 ||
      alertDelta !== 0 ||
      deadlineDelta !== 0 ||
      dayChanged ||
      phaseChanged ||
      (debtDeltaCents ?? 0) !== 0 ||
      (navDeltaCents ?? 0) !== 0 ||
      newWorkOrderIds.length > 0 ||
      clearedWorkOrderIds.length > 0 ||
      newDomains.length > 0 ||
      newOpportunityIds.length > 0 ||
      clearedOpportunityIds.length > 0 ||
      (newAlerts?.length ?? 0) > 0 ||
      (clearedAlerts?.length ?? 0) > 0 ||
      (breachDelta ?? 0) !== 0,
    cashDeltaCents,
    newMessages,
    alertDelta,
    deadlineDelta,
    dayChanged,
    phaseChanged,
    ...(clearedAlerts === undefined || clearedAlerts.length === 0
      ? {}
      : { clearedAlerts }),
    ...(newAlerts === undefined || newAlerts.length === 0
      ? {}
      : { newAlerts }),
    ...(debtDeltaCents === undefined ? {} : { debtDeltaCents }),
    ...(navDeltaCents === undefined ? {} : { navDeltaCents }),
    ...(newWorkOrderIds.length === 0 ? {} : { newWorkOrderIds }),
    ...(clearedWorkOrderIds.length === 0 ? {} : { clearedWorkOrderIds }),
    ...(newDomains.length === 0 ? {} : { newDomains }),
    ...(newOpportunityIds.length === 0 ? {} : { newOpportunityIds }),
    ...(clearedOpportunityIds.length === 0
      ? {}
      : { clearedOpportunityIds }),
    ...(breachDelta === undefined || breachDelta === 0
      ? {}
      : { breachDelta }),
  };
}

function formatAlertRef(ref: FarmAlertRef): string {
  if (ref.source === undefined && ref.severity === undefined) return ref.id;
  const tags = [ref.source, ref.severity].filter(
    (part): part is string => part !== undefined,
  );
  return `${ref.id} (${tags.join(' ')})`;
}

export function describeFarmDelta(delta: FarmDelta): string[] {
  const lines: string[] = [];
  if (delta.unavailable === true) {
    lines.push(
      'Delta unavailable: a snapshot is missing, so nothing can be compared.',
    );
    return lines;
  }
  if (delta.dayChanged || delta.phaseChanged) {
    lines.push('The clock moved to a new phase.');
  }
  if (delta.cashDeltaCents !== 0) {
    lines.push(
      `Cash ${delta.cashDeltaCents > 0 ? '+' : '-'}${money(
        Math.abs(delta.cashDeltaCents),
      )}`,
    );
  }
  if (delta.newMessages > 0) {
    lines.push(
      `${delta.newMessages} new message${delta.newMessages === 1 ? '' : 's'}`,
    );
  }
  if (delta.alertDelta !== 0) {
    lines.push(
      delta.alertDelta > 0
        ? `${delta.alertDelta} more alert${delta.alertDelta === 1 ? '' : 's'}`
        : `${Math.abs(delta.alertDelta)} alert${
            Math.abs(delta.alertDelta) === 1 ? '' : 's'
          } cleared`,
    );
  }
  if ((delta.newAlerts?.length ?? 0) > 0) {
    lines.push(
      `New alert${delta.newAlerts?.length === 1 ? '' : 's'}: ${(delta.newAlerts ?? [])
        .map(formatAlertRef)
        .join(', ')}`,
    );
  }
  if ((delta.clearedAlerts?.length ?? 0) > 0) {
    lines.push(
      `Cleared alert${delta.clearedAlerts?.length === 1 ? '' : 's'}: ${(delta.clearedAlerts ?? [])
        .map(formatAlertRef)
        .join(', ')}`,
    );
  }
  if (delta.deadlineDelta !== 0) {
    lines.push(
      delta.deadlineDelta > 0
        ? `${delta.deadlineDelta} new deadline${
            delta.deadlineDelta === 1 ? '' : 's'
          }`
        : `${Math.abs(delta.deadlineDelta)} deadline${
            Math.abs(delta.deadlineDelta) === 1 ? '' : 's'
          } cleared`,
    );
  }
  if ((delta.newDomains?.length ?? 0) > 0) {
    lines.push(
      `New domain${delta.newDomains?.length === 1 ? '' : 's'} activated: ${(delta.newDomains ?? []).join(', ')}`,
    );
  }
  if ((delta.newOpportunityIds?.length ?? 0) > 0) {
    lines.push(
      `${delta.newOpportunityIds?.length} opportunit${
        delta.newOpportunityIds?.length === 1 ? 'y' : 'ies'
      } opened: ${(delta.newOpportunityIds ?? []).join(', ')}`,
    );
  }
  if ((delta.clearedOpportunityIds?.length ?? 0) > 0) {
    lines.push(
      `${delta.clearedOpportunityIds?.length} opportunit${
        delta.clearedOpportunityIds?.length === 1 ? 'y' : 'ies'
      } expired: ${(delta.clearedOpportunityIds ?? []).join(', ')}`,
    );
  }
  if (delta.breachDelta !== undefined && delta.breachDelta !== 0) {
    lines.push(
      delta.breachDelta > 0
        ? `Covenant: ${delta.breachDelta} new breach${delta.breachDelta === 1 ? '' : 'es'}`
        : `Covenant: ${Math.abs(delta.breachDelta)} breach${Math.abs(delta.breachDelta) === 1 ? '' : 'es'} cleared`,
    );
  }
  return lines;
}
