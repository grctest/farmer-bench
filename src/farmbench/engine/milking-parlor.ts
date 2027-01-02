/**
 * Milking-parlor authorities shared by the collect handler and the machinery
 * Night pass.
 *
 * Purpose: one seam owns the parlor's liner-hours depletion penalty, its
 * calibration consequence and its winter readness gates (frozen water line,
 * summer-diesel cold start, milking cadence) so `manage_livestock action=collect`
 * and the Night calibration pass cannot disagree.
 * Owner: engine/milking-parlor.ts.
 * Sync: `PARLOR_LINER_HOURS_LIMIT`, the SCC lifts and the calibration multiplier
 * are the published thresholds; `calibrate_equipment kind=milking_parlor` resets
 * `linerHours` and re-stamps `calibrationDays.milking_parlor`.
 */
import { calibrationDue } from './calibration.ts';
import { coldStartFailureRisk } from './machinery.ts';
import type { MachineState } from './state/land-state.ts';

/** Teat-cup liner runtime hours before rubber fatigue starts to dock milk. */
export const PARLOR_LINER_HOURS_LIMIT = 100;
/** Bounded component haircut once liners are past the service limit. */
export const PARLOR_LINER_MAX_PENALTY_SHARE = 0.15;
/** SCC points added at the liner service limit. */
export const PARLOR_LINER_SCC_UPLIFT = 60;
/** Hours past the limit over which the liner penalty ramps to its maximum. */
export const PARLOR_LINER_PENALTY_RAMP_HOURS = 100;
/** SCC uplift while the parlor calibration is overdue. */
export const PARLOR_CALIBRATION_SCC_UPLIFT = 120;
/** Component/net multiplier while the parlor calibration is overdue. */
export const PARLOR_CALIBRATION_MULTIPLIER = 0.9;
/** Daily precipitation that saturates the bare parlor approach yard. */
export const PARLOR_YARD_SATURATION_MM = 12;

export interface ParlorLinerWear {
  readonly linerHours: number;
  readonly thresholdHours: number;
  readonly overLimit: boolean;
  readonly penaltyShare: number;
  readonly sccUplift: number;
}

/** Bounded component/SCC penalty from the parlor's persisted liner hours. */
export function parlorLinerWear(
  linerHours: number | undefined,
): ParlorLinerWear {
  const hours =
    typeof linerHours === 'number' &&
    Number.isFinite(linerHours) &&
    linerHours > 0
      ? linerHours
      : 0;
  const overBy = Math.max(0, hours - PARLOR_LINER_HOURS_LIMIT);
  if (overBy <= 0) {
    return {
      linerHours: hours,
      thresholdHours: PARLOR_LINER_HOURS_LIMIT,
      overLimit: false,
      penaltyShare: 0,
      sccUplift: 0,
    };
  }
  const ramp = Math.min(1, overBy / PARLOR_LINER_PENALTY_RAMP_HOURS);
  return {
    linerHours: hours,
    thresholdHours: PARLOR_LINER_HOURS_LIMIT,
    overLimit: true,
    penaltyShare:
      Math.round(PARLOR_LINER_MAX_PENALTY_SHARE * ramp * 10_000) / 10_000,
    sccUplift: Math.round(PARLOR_LINER_SCC_UPLIFT * ramp),
  };
}

/** Whether the parlor calibration is overdue on the crop-year ordinal. */
export function parlorCalibrationOverdue(
  parlor: Pick<MachineState, 'calibrationDays'>,
  ordinal: number,
): boolean {
  return calibrationDue(
    'milking_parlor',
    parlor.calibrationDays?.['milking_parlor'] ?? 0,
    ordinal,
  );
}

/**
 * Shared parlor calibration consequence: an overdue vacuum/liner setup lifts SCC
 * and docks the component/net multiplier once, at the same published values for
 * the collect path and the Night advisory.
 */
export function applyParlorCalibrationConsequence(input: {
  readonly overdue: boolean;
  readonly scc: number;
}): { readonly scc: number; readonly multiplier: number } {
  if (!input.overdue) return { scc: input.scc, multiplier: 1 };
  return {
    scc: input.scc + PARLOR_CALIBRATION_SCC_UPLIFT,
    multiplier: PARLOR_CALIBRATION_MULTIPLIER,
  };
}

/** Readiness gates evaluated before a milking round may run. */
export type ParlorMilkingGateCode =
  | 'WATER_FROZEN'
  | 'COLD_START_REFUSED'
  | 'MILKING_CADENCE_REACHED';

export interface ParlorMilkingGateInput {
  readonly machineId: string;
  readonly freezing: boolean;
  readonly winterised: boolean;
  readonly winterDiesel: boolean;
  readonly sessionsToday: number;
  readonly milkingsPerDay: number;
}

export interface ParlorMilkingGate {
  readonly code: ParlorMilkingGateCode;
  readonly data: Record<string, unknown>;
}

/**
 * Winter and cadence gates for one milking round. Purpose: a frozen water line
 * (`WATER_FROZEN`), a summer-diesel cold start on a freezing day
 * (`COLD_START_REFUSED`, carrying the published `coldStartFailureRisk`) and an
 * over-cadence round (`MILKING_CADENCE_REACHED`) are all refused with an
 * actionable enabling tool instead of silently minting milk.
 */
export function checkParlorMilking(
  input: ParlorMilkingGateInput,
): ParlorMilkingGate | undefined {
  if (input.freezing && !input.winterised) {
    return {
      code: 'WATER_FROZEN',
      data: {
        machineId: input.machineId,
        reason:
          'parlor water line is not winterised for a freezing day; drain and heat-trace it first',
        enablingTool: 'manage_dairy',
        enablingArgs: { action: 'winterise_parlor' },
      },
    };
  }
  const coldRisk = coldStartFailureRisk(input.winterDiesel, input.freezing);
  if (coldRisk > 0) {
    return {
      code: 'COLD_START_REFUSED',
      data: {
        machineId: input.machineId,
        coldStartRiskPct: Math.round(coldRisk * 100),
        reason:
          'parlor vacuum pump will not start on summer-grade diesel in a freeze; winterise it and fill winter grade',
        enablingTool: 'manage_dairy',
        enablingArgs: { action: 'winterise_parlor' },
      },
    };
  }
  if (input.sessionsToday >= Math.max(1, input.milkingsPerDay)) {
    return {
      code: 'MILKING_CADENCE_REACHED',
      data: {
        machineId: input.machineId,
        sessionsToday: input.sessionsToday,
        milkingsPerDay: input.milkingsPerDay,
        reason:
          'the herd has already been milked its scheduled times today; raise the cadence or wait for tomorrow',
        enablingTool: 'manage_livestock action:set_milking',
      },
    };
  }
  return undefined;
}
