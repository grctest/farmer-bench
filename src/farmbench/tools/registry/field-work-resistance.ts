/** Shared spray booking and scouting resistance decisions for field work tools. */
import { fieldMoaResistance } from '../../engine/agronomy.ts';
import { consultationIsFresh } from '../../engine/consultation.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import { productMode } from '../../engine/sprayer-hygiene.ts';
import type { FarmState } from '../../engine/state/types.ts';
import type { ToolInvocationResult } from '../registry-types.ts';
import { pestProfileForCrop } from './field-work-advisory.ts';

/** How long a scouting threshold decision stays valid for spray gating. */
const SPRAY_SCOUT_FRESHNESS_DAYS = 45;

/** Resistance level above which another chemistry pass is refused. */
const SPRAY_RESISTANCE_GATE = 0.9;

/**
 * One per-field same-mode resistance decision shared by the booking gate and
 * the scouting advice, so neither surface can disagree about a streak.
 */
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
  const modeOfAction = productMode(effect.productId) ?? effect.productId;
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
      scoutedDay,
      reason: 'most recent scouting pressure is below the action threshold',
    },
  };
}

/** Refuses sprays contradicted by fresh scouting or extreme resistance. */
export function sprayThresholdBlock(
  state: FarmState,
  fieldId: string,
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined || field.cropStand === undefined) return null;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const latest = (field.scoutingHistory ?? []).find(
    (entry) => now - (entry.yearIndex * 365 + entry.day) >= 0,
  );
  if (latest !== undefined) {
    const age = now - (latest.yearIndex * 365 + latest.day);
    if (age <= SPRAY_SCOUT_FRESHNESS_DAYS) {
      const treatment = latest.treatment;
      if (treatment !== undefined && treatment !== null && !treatment.treat) {
        return {
          code: 'BELOW_ACTION_THRESHOLD',
          data: {
            fieldId,
            enablingTool: 'scout_field',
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
  if (
    cropConsult !== undefined &&
    cropConsult.secondOpinion?.cleared !== true &&
    (cropConsult.suggestion === 'seek_second_opinion' ||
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
        resistance: resistance.resistance,
        reason: 'same-mode resistance too high for another spray pass',
      },
    };
  }
  return null;
}
