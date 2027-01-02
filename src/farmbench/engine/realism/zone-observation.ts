/**
 * Zone/pen observation readers: pure reads over zone/pen truth. A state without
 * zones, cohorts or a grid gets empty slices, and the legacy shapes are
 * additive: a work order only gains `doneAcres` when it carries zone detail,
 * and a legacy herd with no tracked individuals only raises WITHDRAWAL_ACTIVE
 * when herd detail (cohorts or individuals) is actually present. Observations
 * stay byte-identical for shapes that carry no zone/pen detail.
 */
import type { AlertObservation } from '../observe.ts';
import type {
  WorkOrderState,
  WorkOrderStatus,
} from '../scheduler/work-orders.ts';
import type { FarmState } from '../state/types.ts';
import { buildZoneAlerts, type ZoneAlert } from '../zone-observability.ts';

declare module '../observe.ts' {
  interface AlertObservation {
    /** Structured cause chain for a zone/pen briefing alert. */
    readonly causeChain?: readonly string[];
    /** Zone alert type, preserved beside the message text. */
    readonly zoneAlertType?: string;
    /**
     * The zone alert's own severity word (`critical`/`warn`/`info`), preserved
     * beside the translated generic severity so "warn" is not lost as "medium".
     */
    readonly nativeSeverity?: string;
  }
}

/** Additive per-zone slice of a work-order observation; empty without zone detail. */
export interface ZoneWorkOrderSlice {
  readonly zoneId?: string;
  readonly zoneProgress?: Readonly<Record<string, number>>;
  readonly doneAcres?: number;
  /** Committed zone ids once coverage has crossed 100% for a zone. */
  readonly committedZones?: readonly string[];
}

/**
 * Reads the additive zone truth off a work order (absent without zones).
 *
 * Read-only projection, not a slicing authority: the slice that binds a zone
 * request to an order is `resolveZoneRequest` plus the order's own `zoneId`
 * and `zones` fields. This helper only publishes what the order already holds
 * so a zone order gains a slice a zone-less order never gets (F-10).
 */
export function zoneWorkOrderSlice(order: WorkOrderState): ZoneWorkOrderSlice {
  const hasZoneDetail =
    order.zoneId !== undefined || order.zoneProgress !== undefined;
  return {
    ...(order.zoneId === undefined ? {} : { zoneId: order.zoneId }),
    ...(order.zoneProgress === undefined
      ? {}
      : { zoneProgress: order.zoneProgress }),
    ...(order.committedZones === undefined
      ? {}
      : { committedZones: order.committedZones }),
    // Coverage-only `doneAcres` is zone truth, not legacy truth: a zone-less
    // order must not gain a realism slice the module-absent build would omit.
    ...(hasZoneDetail && order.coverage !== undefined
      ? { doneAcres: order.coverage.doneAcres }
      : {}),
  };
}

// @lat: [[engine-support#Engine support utilities#Zones and spatial readers]]
/** Zone briefing deltas with cause chains; empty when no zones or herd detail exist. */
export function zoneBriefingAlerts(state: FarmState): AlertObservation[] {
  return buildZoneAlerts(state).map((alert) => ({
    id: alert.id,
    kind: 'event' as const,
    message: `[${alert.type}] ${alert.message} Cause: ${alert.causeChain.join(' <- ')}`,
    severity:
      alert.severity === 'critical'
        ? ('critical' as NonNullable<AlertObservation['severity']>)
        : alert.severity === 'warn'
          ? ('medium' as const)
          : ('low' as const),
    requires: alert.requires,
    causeChain: [...alert.causeChain],
    zoneAlertType: alert.type,
    nativeSeverity: alert.severity,
    ...(alert.enablingTool === undefined
      ? {}
      : { enablingTool: alert.enablingTool }),
    data: {
      zoneAlertType: alert.type,
      causeChain: [...alert.causeChain],
      ...(alert.zoneId === undefined ? {} : { zoneId: alert.zoneId }),
      ...(alert.fieldId === undefined ? {} : { fieldId: alert.fieldId }),
      ...(alert.herdId === undefined ? {} : { herdId: alert.herdId }),
      ...(alert.cohortId === undefined ? {} : { cohortId: alert.cohortId }),
    },
  }));
}

/** Multi-day sleep interrupt mode. `critical` wakes early on critical zone/pen events. */
export type WakeInterrupt = 'critical' | 'none';

/** Terminal work-order statuses, exhaustive over the shared status union. */
const TERMINAL_WORK_ORDER_STATUS: Readonly<Record<WorkOrderStatus, boolean>> = {
  proposed: false,
  reserved: false,
  queued: false,
  active: false,
  paused_weather: false,
  paused_operator: false,
  paused_zone_blocked: false,
  complete: true,
  cancelled: true,
  failed: true,
};

/** True when one zone alert must interrupt a multi-day critical sleep. */
function isWakeWorthy(alert: ZoneAlert): boolean {
  return (
    (alert.type === 'ZONE_STRESS_ALERT' && alert.severity === 'critical') ||
    (alert.type === 'PEN_HEALTH_ALERT' && alert.severity === 'critical') ||
    alert.type === 'WITHDRAWAL_ACTIVE'
  );
}

/**
 * Wake-worthy alerts for a multi-day sleep: critical `ZONE_STRESS_ALERT`,
 * critical `PEN_HEALTH_ALERT`, or any `WITHDRAWAL_ACTIVE` (sale-blocking).
 * Single-phase sleeps are unchanged and never consult this list.
 */
export function criticalWakeAlerts(state: FarmState): readonly ZoneAlert[] {
  return buildZoneAlerts(state).filter(isWakeWorthy);
}

/**
 * Returns true when a multi-day sleep with the given interrupt mode must wake
 * early for the supplied zone alerts. `interrupt: 'none'` never wakes;
 * single-phase sleeps never consult this helper.
 */
export function shouldWakeEarlyForAlerts(
  alerts: readonly ZoneAlert[],
  interrupt: WakeInterrupt = 'critical',
): boolean {
  if (interrupt === 'none') return false;
  return alerts.some(isWakeWorthy);
}

/**
 * Morning `quiet_day_hint`: non-null only when nothing needs doing — no
 * unfinished work orders, no near-term (<=3d) obligation/scheduled deadlines,
 * no warn-or-worse zone/pen alerts, and no critical/high observation alert.
 * Callers that already hold the observation alerts pass them in so a
 * high-severity feed-reserve or finance alert blocks the hint too; callers
 * without an observation fall back to the zone alert set. Pure reader; never
 * mutates state.
 */
export function quietDayHint(
  state: FarmState,
  alerts?: readonly AlertObservation[],
): string | null {
  const unfinished = state.workOrders.some(
    (order) => !TERMINAL_WORK_ORDER_STATUS[order.status],
  );
  if (unfinished) return null;
  const nearDeadline =
    state.obligations.some((obligation) => {
      const daysUntil =
        obligation.dueDay >= state.clock.day
          ? obligation.dueDay - state.clock.day
          : 365 - state.clock.day + obligation.dueDay;
      return daysUntil <= 3;
    }) ||
    state.scheduled.some((item) => {
      const dueYear = item.dueYearIndex ?? state.clock.yearIndex;
      const daysUntil =
        (dueYear - state.clock.yearIndex) * 365 + item.dueDay - state.clock.day;
      return daysUntil <= 3;
    });
  if (nearDeadline) return null;
  const zoneNoisy = buildZoneAlerts(state).some(
    (alert) => alert.severity === 'warn' || alert.severity === 'critical',
  );
  if (zoneNoisy) return null;
  const alertNoisy = (alerts ?? []).some(
    (alert) => alert.severity === 'critical' || alert.severity === 'high',
  );
  if (alertNoisy) return null;
  return 'Quiet day: no running work orders, near-term deadlines, zone/pen stress alerts or critical/high warnings.';
}
