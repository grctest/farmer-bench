/** Shared spray booking and scouting resistance decisions for field work tools. */
import { fieldMoaResistanceDetail } from '../../engine/agronomy.ts';
import { RESISTANCE_SPRAY_GATE } from '../../engine/application-constraints.ts';
import { clockAtTick } from '../../engine/clock.ts';
import {
  consultationIsFresh,
  secondOpinionClearedAt,
} from '../../engine/consultation.ts';
import { representativeFieldStand } from '../../engine/crop-zones.ts';
import { PEST_PROFILES, type PestKind } from '../../engine/pests.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import { productMode } from '../../engine/sprayer-hygiene.ts';
import type { FarmState } from '../../engine/state/types.ts';
import type { ToolInvocationResult } from '../registry-types.ts';
import { pestProfileForCrop } from './field-work-advisory.ts';

// @lat: [[crops#Crops and soil#Soil#Weed pressure and field reads]]
/** How long a scouting threshold decision stays valid for spray gating. */
export const SPRAY_SCOUT_FRESHNESS_DAYS = 45;

/**
 * Minimum days between a completed pass and another pass of the same guild.
 * Purpose: recent control must suppress the treatment decision so a saturated
 * degree-day model cannot re-authorise a spray the day after a pass.
 */
export const MIN_RETREATMENT_DAYS = 3;

/**
 * Machine-readable reason attached when a spray has no fresh scouting read.
 * Purpose: tells the agent which enabling tool unlocks the booking without
 * inventing an unregistered result code. Owner: field-work resistance gate.
 * Sync: the wire code stays `ENABLING_TOOL_REQUIRED`; this tag and
 * `enablingTool: 'scout_field'` carry the specific requirement.
 */
export const SCOUT_REQUIRED = 'SCOUT_REQUIRED';

/** Resistance level above which another chemistry pass is refused. */

/**
 * One per-field same-mode resistance decision shared by the booking gate and
 * the scouting advice, so neither surface can disagree about a streak.
 */
export function sprayResistanceDecision(
  state: FarmState,
  fieldId: string,
  mode?: string,
) {
  const detail = fieldMoaResistanceDetail(state.workOrders, fieldId);
  const resistance =
    mode === undefined ? detail.peak : (detail.modes[mode] ?? 0);
  return {
    resistance,
    blocked: resistance >= RESISTANCE_SPRAY_GATE,
    peak: detail.peak,
    ...(mode === undefined ? {} : { mode }),
  };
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

function sprayGuild(productId: string | undefined): PestKind | undefined {
  const normalized = productId?.toLowerCase() ?? '';
  if (normalized.startsWith('herbicide-')) return 'weed';
  if (normalized.startsWith('insecticide-')) return 'insect';
  if (normalized.startsWith('fungicide-')) return 'disease';
  return undefined;
}

function scoutingGuild(profileId: string | undefined): PestKind | undefined {
  if (profileId === undefined) return undefined;
  return PEST_PROFILES[profileId]?.kind;
}

/** Latest completed spray ordinal on a field for one guild, if any. */
function latestGuildSprayOrdinal(
  state: FarmState,
  fieldId: string,
  guild: PestKind | undefined,
): number | undefined {
  let latest: number | undefined;
  for (const order of state.workOrders) {
    if (
      order.fieldId !== fieldId ||
      order.operation !== 'spray' ||
      order.status !== 'complete' ||
      order.effectData?.kind !== 'spray_field'
    ) {
      continue;
    }
    if (
      guild !== undefined &&
      sprayGuild(order.effectData.productId) !== guild
    ) {
      continue;
    }
    const tick = order.lastProgressTick;
    if (typeof tick !== 'number') continue;
    const at = clockAtTick(tick);
    const ordinal = at.yearIndex * 365 + at.day;
    if (latest === undefined || ordinal > latest) latest = ordinal;
  }
  return latest;
}

/** True when a same-guild pass completed inside the re-treatment interval. */
export function recentGuildSprayActive(
  state: FarmState,
  fieldId: string,
  guild: PestKind | undefined,
  days = MIN_RETREATMENT_DAYS,
): boolean {
  const latest = latestGuildSprayOrdinal(state, fieldId, guild);
  if (latest === undefined) return false;
  const age = state.clock.yearIndex * 365 + state.clock.day - latest;
  return age >= 0 && age < days;
}

/** Refuses a spray with no fresh scouting or extreme same-mode resistance. */
export function sprayThresholdBlock(
  state: FarmState,
  fieldId: string,
  productId?: string,
  zoneIds?: readonly string[],
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return null;
  const stand = representativeFieldStand(field);
  if (stand === undefined) return null;
  const guild = sprayGuild(productId);
  const matchingScout = (
    entry: NonNullable<typeof field.scoutingHistory>[number],
  ) => {
    const profileId = entry.treatment?.profileId;
    const recordedGuild = scoutingGuild(profileId ?? undefined);
    const focus =
      entry.focus ??
      (profileId?.startsWith('scouting:')
        ? profileId.slice('scouting:'.length)
        : recordedGuild === 'weed'
          ? 'weed'
          : profileId === 'pest' ||
              (profileId === undefined && entry.source === 'walk')
            ? 'pest'
            : recordedGuild === undefined
              ? undefined
              : 'pest');
    if (guild === undefined) return true;
    if (guild === 'weed' ? focus !== 'weed' : focus !== 'pest') {
      return false;
    }
    return recordedGuild === undefined || guild === recordedGuild;
  };
  // Scouting is a pest-threshold decision: with no published pest profile there is
  // no threshold to decide, so scout-before-spray does not apply; the other gates still do.
  const scoutingApplicable =
    pestProfileForCrop(stand.cropId, {
      weeds: 1,
      insects: 1,
      disease: 1,
    }) !== undefined;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const freshHistory = (field.scoutingHistory ?? []).filter(
    (entry) =>
      matchingScout(entry) && now - (entry.yearIndex * 365 + entry.day) >= 0,
  );
  const zoneTargeted = zoneIds !== undefined && zoneIds.length > 0;
  const fieldLevelHistory = freshHistory.filter(
    (entry) => entry.zoneId === undefined,
  );
  const allZonesCovered =
    zoneTargeted &&
    (zoneIds ?? []).every((zoneId) =>
      freshHistory.some((entry) => entry.zoneId === zoneId),
    );
  const matchingHistory = allZonesCovered
    ? freshHistory.filter(
        (entry) =>
          entry.zoneId === undefined || (zoneIds ?? []).includes(entry.zoneId),
      )
    : fieldLevelHistory;
  // Prefer the newest economic-threshold decision (paid visit); a later free
  // pressure-only walk must not overwrite an existing fresh paid decision.
  const latest =
    matchingHistory.find(
      (entry) => entry.treatment !== undefined && entry.treatment !== null,
    ) ?? matchingHistory[0];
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
    const latestOrdinal = latest.yearIndex * 365 + latest.day;
    if (
      recentGuildSprayActive(state, fieldId, guild) &&
      latestOrdinal <= (latestGuildSprayOrdinal(state, fieldId, guild) ?? 0)
    ) {
      return {
        code: 'BELOW_ACTION_THRESHOLD',
        data: {
          fieldId,
          enablingTool: 'scout_field',
          enablingTools: ['scout_field', 'scout_field_visit'],
          scoutedDay: latest.day,
          minRetreatmentDays: MIN_RETREATMENT_DAYS,
          reason:
            'a same-guild pass completed within the re-treatment interval and no new scout followed it',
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
      if (scoutingApplicable) {
        // A free `scout_field` walk writes a pressure-only record; it is a
        // recon read, not an economic-threshold decision. Only a paid
        // `scout_field_visit` publishes the threshold, so refuse the spray and
        // point at that tool.
        return {
          code: 'ENABLING_TOOL_REQUIRED',
          data: {
            fieldId,
            code: SCOUT_REQUIRED,
            enablingTool: 'scout_field_visit',
            enablingTools: ['scout_field_visit'],
            scoutedDay: latest.day,
            freshnessDays: SPRAY_SCOUT_FRESHNESS_DAYS,
            reason:
              'the latest scouting record is a pressure-only walk without an economic threshold decision',
          },
        };
      }
    }
  }
  const cropConsult = (state.extendedSystems?.consultations?.requests ?? [])
    .filter(
      (request) =>
        request.topic === 'crop' &&
        request.specialistId === 'agronomist' &&
        request.suggestion !== undefined &&
        consultationIsFresh(request, state.clock) &&
        (request.fieldId === undefined || request.fieldId === fieldId),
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
    !secondOpinionClearedAt(cropConsult, state.clock) &&
    (conflictHold ||
      cropConsult.suggestion === 'seek_second_opinion' ||
      (cropConsult.confidence ?? 1) < 0.6)
  ) {
    return {
      code: 'BELOW_ACTION_THRESHOLD',
      data: {
        fieldId,
        consultId: cropConsult.id,
        enablingTool: 'manage_consultation action=resolve_second_opinion',
        reason:
          'the latest paid crop consult advises verification before spraying',
      },
    };
  }
  const resistance = sprayResistanceDecision(
    state,
    fieldId,
    productMode(productId),
  );
  if (resistance.blocked) {
    return {
      code: 'RESISTANCE_LIMIT',
      data: {
        fieldId,
        enablingTool: 'scout_field',
        enablingTools: ['scout_field', 'scout_field_visit'],
        resistance: resistance.resistance,
        ...(resistance.mode === undefined
          ? {}
          : { modeOfAction: resistance.mode }),
        reason: 'same-mode resistance too high for another spray pass',
      },
    };
  }
  return null;
}
