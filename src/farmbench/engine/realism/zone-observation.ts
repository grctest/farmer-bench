/** Realism zone/pen observation readers: additive, empty without zone/pen detail.
 *
 * Purpose: everything here is a pure reader over zone/pen truth; a state
 * without zones, cohorts or a grid (the legacy standard shape) gets empty
 * slices, so its observations are byte-identical with this module present or
 * absent.
 * Owner: engine/realism/. Sync: observe.ts delegates its zone slices here;
 * the wake/quiet-day helpers are consumed by tools/registry/clock.ts.
 */
import type { AlertObservation } from '../observe.ts';
import type {
  WorkOrderState,
  WorkOrderStatus,
} from '../scheduler/work-orders.ts';
import type { FarmState } from '../state/types.ts';
import { buildZoneAlerts, type ZoneAlert } from '../zone-observability.ts';

/** Additive per-zone slice of a work-order observation; empty without zone detail. */
export interface ZoneWorkOrderSlice {
  readonly zoneId?: string;
  readonly zoneProgress?: Readonly<Record<string, number>>;
  readonly doneAcres?: number;
}

/** Reads the additive zone truth off a work order (absent without zones). */
export function zoneWorkOrderSlice(order: WorkOrderState): ZoneWorkOrderSlice {
  return {
    ...(order.zoneId === undefined ? {} : { zoneId: order.zoneId }),
    ...(order.zoneProgress === undefined
      ? {}
      : { zoneProgress: order.zoneProgress }),
    ...(order.coverage === undefined
      ? {}
      : { doneAcres: order.coverage.doneAcres }),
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
        ? ('high' as const)
        : alert.severity === 'warn'
          ? ('medium' as const)
          : ('low' as const),
    requires: alert.requires,
    ...(alert.enablingTool === undefined
      ? {}
      : { enablingTool: alert.enablingTool }),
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
 * and no warn-or-worse zone/pen alerts. Pure reader; never mutates state.
 */
export function quietDayHint(state: FarmState): string | null {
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
  const noisy = buildZoneAlerts(state).some(
    (alert) => alert.severity === 'warn' || alert.severity === 'critical',
  );
  if (noisy) return null;
  return 'Quiet day: no scheduled events, running work orders or near-term deadlines.';
}
