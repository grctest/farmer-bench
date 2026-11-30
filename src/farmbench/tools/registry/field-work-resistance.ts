/** Shared spray booking and scouting resistance decisions for field work tools. */
import { fieldMoaResistance } from '../../engine/agronomy.ts';
import { consultationIsFresh } from '../../engine/consultation.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import { productMode } from '../../engine/sprayer-hygiene.ts';
import type { FarmState } from '../../engine/state/types.ts';
import type { ToolInvocationResult } from '../registry-types.ts';
import { pestProfileForCrop } from './field-work-advisory.ts';

/** How long a scouting threshold decision stays valid for spray gating. */
export const SPRAY_SCOUT_FRESHNESS_DAYS = 45;

/**
 * Machine-readable reason attached when a spray has no fresh scouting read.
 * Purpose: tells the agent which enabling tool unlocks the booking without
 * inventing an unregistered result code. Owner: field-work resistance gate.
 * Sync: the wire code stays `ENABLING_TOOL_REQUIRED`; this tag and
 * `enablingTool: 'scout_field'` carry the specific requirement.
 */
export const SCOUT_REQUIRED = 'SCOUT_REQUIRED';

/** Resistance level above which another chemistry pass is refused. */
const SPRAY_RESISTANCE_GATE = 0.9;

/**
 * One per-field same-mode resistance decision shared by the booking gate and
 * the scouting advice, so neither surface can disagree about a streak.
 */
// @lat: [[crops#Soil]]
export function sprayResistanceDecision(state: FarmState, fieldId: string) {
  const resistance = fieldMoaResistance(state.workOrders, fieldId);
  return { resistance, blocked: resistance >= SPRAY_RESISTANCE_GATE };
}

/** Stores a booked spray's label mode of action on its effect for streak math. */
export function withRecordedSprayMode(
  result: ToolInvocationResult,
): ToolInvocationResult {
  const order = result.data as WorkOrderState | undefined;
  const effect = order?.effectData;
  if (order === undefined || effect?.kind !== 'spray_field') return result;
  const modeOfAction = productMode(effect.productId);
  if (modeOfAction === undefined) return result;
  return {
    ...result,
    state: {
      ...result.state,
      workOrders: result.state.workOrders.map((candidate) => {
        if (
          candidate.id !== order.id ||
          candidate.effectData?.kind !== 'spray_field'
        ) {
          return candidate;
        }
        const stored = candidate.effectData as typeof candidate.effectData & {
          readonly modeOfAction?: string;
        };
        if (stored.modeOfAction === modeOfAction) return candidate;
        return {
          ...candidate,
          effectData: {
            ...candidate.effectData,
            modeOfAction,
          } as typeof candidate.effectData,
        };
      }),
    },
  };
}

/**
 * Pressure-based fallback for scouting records without an explicit treatment
 * decision (paid visits): a fresh read below the crop's action threshold still
 * refuses the spray instead of silently passing the gate.
 */
function scoutingPressureBlock(
  pressure: number,
  cropId: string,
  fieldId: string,
  scoutedDay: number,
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const profile = pestProfileForCrop(cropId, {
    weeds: pressure,
    insects: pressure,
    disease: pressure,
  });
  if (profile === undefined || pressure >= profile.actionThreshold) {
    return null;
  }
  return {
    code: 'BELOW_ACTION_THRESHOLD',
    data: {
      fieldId,
      enablingTool: 'scout_field',
      enablingTools: ['scout_field', 'scout_field_visit'],
      scoutedDay,
      reason: 'most recent scouting pressure is below the action threshold',
    },
  };
}

/** Refuses a spray with no fresh scouting or extreme same-mode resistance. */
export function sprayThresholdBlock(
  state: FarmState,
  fieldId: string,
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined || field.cropStand === undefined) return null;
  // Scouting is a pest-threshold decision. On a crop with no published pest
  // profile there is no economic threshold a scout read could decide, so the
  // audit's "scout before spray" rule is not applicable: requiring it would
  // block legitimate protective passes on those crops outright. The
  // consultation and resistance gates below still apply to every crop.
  const scoutingApplicable =
    pestProfileForCrop(field.cropStand.cropId, {
      weeds: 1,
      insects: 1,
      disease: 1,
    }) !== undefined;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const latest = (field.scoutingHistory ?? []).find(
    (entry) => now - (entry.yearIndex * 365 + entry.day) >= 0,
  );
  if (latest === undefined && scoutingApplicable) {
    return {
      code: 'ENABLING_TOOL_REQUIRED',
      data: {
        fieldId,
        code: SCOUT_REQUIRED,
        enablingTool: 'scout_field',
        enablingTools: ['scout_field', 'scout_field_visit'],
        freshnessDays: SPRAY_SCOUT_FRESHNESS_DAYS,
        reason: 'no scouting record exists for an economic spray decision',
      },
    };
  }
  if (latest !== undefined) {
    const age = now - (latest.yearIndex * 365 + latest.day);
    if (age > SPRAY_SCOUT_FRESHNESS_DAYS && scoutingApplicable) {
      return {
        code: 'ENABLING_TOOL_REQUIRED',
        data: {
          fieldId,
          code: SCOUT_REQUIRED,
          enablingTool: 'scout_field',
          enablingTools: ['scout_field', 'scout_field_visit'],
          lastScoutedDay: latest.day,
          scoutAgeDays: age,
          freshnessDays: SPRAY_SCOUT_FRESHNESS_DAYS,
          reason: 'the latest scouting read is stale for a spray decision',
        },
      };
    }
    const treatment = latest.treatment;
    if (treatment !== undefined && treatment !== null && !treatment.treat) {
      return {
        code: 'BELOW_ACTION_THRESHOLD',
        data: {
          fieldId,
          enablingTool: 'scout_field',
          enablingTools: ['scout_field', 'scout_field_visit'],
          scoutedDay: latest.day,
          reason:
            'most recent scouting is below the economic treatment threshold',
        },
      };
    }
    if (treatment === undefined || treatment === null) {
      const pressureBlock = scoutingPressureBlock(
        latest.pressure,
        field.cropStand.cropId,
        fieldId,
        latest.day,
      );
      if (pressureBlock !== null) return pressureBlock;
    }
  }
  const cropConsult = (state.extendedSystems?.consultations?.requests ?? [])
    .filter(
      (request) =>
        request.topic === 'crop' &&
        request.specialistId === 'agronomist' &&
        request.suggestion !== undefined &&
        consultationIsFresh(request, state.clock),
    )
    .sort(
      (left, right) =>
        right.arrivalYearIndex * 365 +
        right.arrivalDay -
        (left.arrivalYearIndex * 365 + left.arrivalDay),
    )[0];
  const conflictHold =
    cropConsult !== undefined &&
    cropConsult.conflictOfInterest === true &&
    (cropConsult.suggestion === 'treat' ||
      cropConsult.suggestion === 'change_plan');
  if (
    cropConsult !== undefined &&
    cropConsult.secondOpinion?.cleared !== true &&
    (conflictHold ||
      cropConsult.suggestion === 'seek_second_opinion' ||
      (cropConsult.confidence ?? 1) < 0.6)
  ) {
    return {
      code: 'BELOW_ACTION_THRESHOLD',
      data: {
        fieldId,
        enablingTool: 'manage_consultation action=resolve_second_opinion',
        reason:
          'the latest paid crop consult advises verification before spraying',
      },
    };
  }
  const resistance = sprayResistanceDecision(state, fieldId);
  if (resistance.blocked) {
    return {
      code: 'RESISTANCE_LIMIT',
      data: {
        fieldId,
        enablingTool: 'scout_field',
        enablingTools: ['scout_field', 'scout_field_visit'],
        resistance: resistance.resistance,
        reason: 'same-mode resistance too high for another spray pass',
      },
    };
  }
  return null;
}
