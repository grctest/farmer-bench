/** Hive-move briefing, stand-plan enforcement and stand upkeep (split from registry-livestock-bees for file-size limits). */

import { uniqueNoticeId } from '../../core/ids.ts';
import { DEFAULT_BUYER_CHANNEL_LB } from '../../engine/apiary-quality.ts';
import {
  acceptedPollinationContractForColony,
  CALIBRATED_APIARY,
  isColonyReservedForPollination,
  resolveHoneyOversupply,
} from '../../engine/bees.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  type ApiarySeamState,
  HIVE_SITE_KINDS,
  type HiveSiteKind,
} from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

const SITE_KINDS = new Set<string>(HIVE_SITE_KINDS);

/** Bounded id. */
function boundedId(value: string): boolean {
  return value.trim().length > 0 && value.length <= 64;
}

// @lat: [[tool-plumbing#Tool plumbing#Apiary upkeep]]
/** Parses optional hive-move briefing fields shared by place/reposition. */
export function parseHiveBriefing(
  input: Record<string, unknown>,
  state: FarmState,
): { seam?: ApiarySeamState; error?: ToolInvocationResult } {
  const fieldId = stringArg(input, 'fieldId');
  const siteKind = stringArg(input, 'siteKind');
  const standPlanId = stringArg(input, 'standPlanId');
  const standId = stringArg(input, 'standId');
  const waterCheck =
    input['waterCheckPassed'] === true || input['water_check_passed'] === true
      ? true
      : input['waterCheckPassed'] === false ||
          input['water_check_passed'] === false
        ? false
        : undefined;
  if (fieldId !== '' && !state.fields.some((field) => field.id === fieldId)) {
    return {
      error: { state, code: 'VALIDATION_ERROR', data: { fieldId } },
    };
  }
  if (siteKind !== '' && !SITE_KINDS.has(siteKind)) {
    return {
      error: {
        state,
        code: 'VALIDATION_ERROR',
        data: { siteKind, allowed: [...SITE_KINDS] },
      },
    };
  }
  for (const id of [standPlanId, standId]) {
    if (id !== '' && !boundedId(id)) {
      return {
        error: {
          state,
          code: 'VALIDATION_ERROR',
          data: { reason: 'stand identifiers must be 1-64 characters' },
        },
      };
    }
  }
  if (
    fieldId === '' &&
    siteKind === '' &&
    standPlanId === '' &&
    standId === '' &&
    waterCheck === undefined
  ) {
    return {};
  }
  const siteKindValue =
    siteKind === '' ? undefined : (siteKind as HiveSiteKind);
  const seam: ApiarySeamState = {
    colonyId: '',
    ...(fieldId === '' ? {} : { fieldId }),
    ...(siteKindValue === undefined ? {} : { siteKind: siteKindValue }),
    ...(standPlanId === '' ? {} : { standPlanId }),
    ...(standId === '' ? {} : { standId }),
    ...(waterCheck === undefined ? {} : { waterCheckPassed: waterCheck }),
  };
  return { seam };
}

/** Upserts one colony's apiary seam (bounded, colony must exist). */
export function upsertApiarySeam(
  state: FarmState,
  colonyId: string,
  patch: ApiarySeamState,
): FarmState {
  const seams = [...(state.apiarySeams ?? [])];
  const at = seams.findIndex((seam) => seam.colonyId === colonyId);
  if (at < 0) {
    return {
      ...state,
      apiarySeams: [...seams, { ...patch, colonyId }].slice(-40),
    };
  }
  const prior = seams[at];
  if (prior === undefined) return state;
  seams[at] = { ...prior, ...patch, colonyId };
  return { ...state, apiarySeams: seams.slice(-40) };
}

/**
 * Hive-move briefing enforcement: colonies committed to paid pollination
 * need a stand plan on file; stock-route siting is flagged, not blocked.
 */
export function requireStandPlan(
  state: FarmState,
  colonyId: string,
  seamPatch: ApiarySeamState | undefined,
): ToolInvocationResult | null {
  if (!isColonyReservedForPollination(state.apiaryContracts, colonyId)) {
    return null;
  }
  const existing = state.apiarySeams?.find(
    (seam) => seam.colonyId === colonyId,
  );
  const movePlan = (state.hiveMovePlans ?? []).find(
    (plan) =>
      plan.colonyId === colonyId &&
      (plan.contractId !== undefined ||
        (plan.forageTarget !== undefined && plan.forageTarget.length > 0)),
  );
  // A contracted colony's field binding is immutable for the life of the
  // contract: moving it to another field would silently detach the contract's
  // bloom-overlap and hive-credit evidence. The caller must cancel first.
  const requestedFieldId =
    seamPatch?.fieldId ??
    (movePlan?.forageTarget !== undefined &&
    state.fields.some((field) => field.id === movePlan.forageTarget)
      ? movePlan.forageTarget
      : undefined);
  if (requestedFieldId !== undefined) {
    const acceptedContract = acceptedPollinationContractForColony(
      state.apiaryContracts,
      colonyId,
    );
    const contractedFieldId = acceptedContract?.fieldId;
    if (
      contractedFieldId === undefined ||
      contractedFieldId !== requestedFieldId
    ) {
      return {
        state,
        code: 'CONTRACT_REVIEW_REQUIRED',
        data: {
          colonyId,
          contractId: acceptedContract?.id,
          requestedFieldId,
          ...(contractedFieldId === undefined ? {} : { contractedFieldId }),
          reason:
            contractedFieldId === undefined
              ? 'this colony is rented out under a field-less pollination contract; cancel it before binding the colony to a field'
              : 'this colony is reserved for a pollination contract on another field; field binding cannot change mid-contract',
          enablingTool: 'manage_bees action=cancel_contract',
        },
      };
    }
  }
  const plannedStandPlanId =
    seamPatch?.standPlanId ?? existing?.standPlanId ?? movePlan?.id;
  if (plannedStandPlanId !== undefined) return null;
  return {
    state,
    code: 'STAND_PLAN_REQUIRED',
    data: {
      colonyId,
      enablingTool: 'manage_bees',
      argument: 'standPlanId',
      reason:
        'paid pollination needs a briefed move: use manage_bees action:plan_move, then pass standPlanId (the plan id) to place',
    },
  };
}

/**
 * Briefs a hive move: distance, night timing, forage target and pollination
 * contract terms. The move consumes the plan; moves without one stress the
 * colony in the place/reposition path.
 */
export function planHiveMove(
  state: FarmState,
  args: unknown,
): ToolInvocationResult | null {
  const input = asRecord(args);
  if (stringArg(input, 'action') !== 'plan_move') return null;
  const colonyId = stringArg(input, 'colonyId');
  const colony = state.apiary.find((entry) => entry.colony.id === colonyId);
  if (colony === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { colonyId } };
  }
  const distanceKm = numberArg(input, 'distanceKm', 1);
  if (!Number.isFinite(distanceKm) || distanceKm < 0 || distanceKm > 500) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { distanceKm, range: [0, 500] },
    };
  }
  const nightMove =
    input['nightMove'] === undefined && input['night_move'] === undefined
      ? true
      : input['nightMove'] === true || input['night_move'] === true;
  const forageTarget =
    stringArg(input, 'forageTarget') ||
    stringArg(input, 'forage_target') ||
    stringArg(input, 'fieldId');
  if (
    forageTarget.length > 0 &&
    !state.fields.some((field) => field.id === forageTarget)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { forageTarget },
    };
  }
  const contractId =
    stringArg(input, 'contractId') || stringArg(input, 'contract_id');
  if (contractId.length > 0) {
    const contract = (state.apiaryContracts ?? []).find(
      (candidate) => candidate.id === contractId,
    );
    if (
      contract === undefined ||
      contract.status !== 'accepted' ||
      !contract.colonyIds.includes(colonyId)
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          contractId,
          reason: 'contract must be accepted and name the colony',
        },
      };
    }
  }
  const existing = state.hiveMovePlans ?? [];
  if (existing.length >= 32) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { maxHiveMovePlans: 32 },
    };
  }
  const planPrefix = `HMP-${state.clock.yearIndex}-${state.clock.day}-`;
  const planHighWater = existing.reduce((highest, candidate) => {
    if (!candidate.id.startsWith(planPrefix)) return highest;
    const sequence = Number(candidate.id.slice(planPrefix.length));
    return Number.isSafeInteger(sequence)
      ? Math.max(highest, sequence)
      : highest;
  }, 0);
  const plan = {
    id: `${planPrefix}${planHighWater + 1}`,
    colonyId,
    distanceKm: Math.round(distanceKm * 100) / 100,
    nightMove,
    ...(forageTarget.length === 0 ? {} : { forageTarget }),
    ...(contractId.length === 0 ? {} : { contractId }),
    plannedYearIndex: state.clock.yearIndex,
    plannedDay: state.clock.day,
  };
  const withPlan: FarmState = {
    ...state,
    hiveMovePlans: [...existing, plan],
  };
  const withSeam = upsertApiarySeam(withPlan, colonyId, {
    colonyId,
    standPlanId: plan.id,
    ...(forageTarget.length === 0 ? {} : { fieldId: forageTarget }),
  });
  return {
    state: withSeam,
    code: 'OK',
    data: { ...plan, standPlanId: plan.id },
  };
}

/**
 * Appends one HIVE_MOVE_STRESS notice when an unplanned (or daylight
 * night-plan) move stressed the colony. Clean briefed moves add nothing.
 */
export function withHiveMoveStressNotice(
  notices: FarmState['notices'],
  clock: FarmState['clock'],
  colonyId: string,
  stress: { readonly healthLoss: number; readonly note: string },
): FarmState['notices'] {
  if (stress.healthLoss === 0) return notices;
  return [
    ...notices,
    {
      id: uniqueNoticeId(
        `NOTICE-HIVE-MOVE-${colonyId}-${clock.yearIndex}-${clock.day}`,
        notices,
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'HIVE_MOVE_STRESS',
      message: `${colonyId}: ${stress.note}`,
    },
  ];
}

const LB_PER_KG = 2.2046226218487757;

/**
 * Carryover economics for unsold honey read from persisted state: the weekly
 * buyer channel clears up to its cap at the calibrated local price; booked
 * storage capacity on the apiary seams carries the rest at a weekly cost;
 * honey with nowhere to go discounts. Unsold pounds are the honey still on
 * the colonies and weeks carried are the persisted storage days.
 */
export function honeyStorageEconomics(state: FarmState): {
  readonly unsoldLb: number;
  readonly oversupply: ReturnType<typeof resolveHoneyOversupply>;
} {
  const unsoldLb = Math.floor(
    state.apiary.reduce((total, entry) => total + entry.colony.honeyKg, 0) *
      LB_PER_KG,
  );
  const storageBookedLb = Math.floor(
    (state.apiarySeams ?? []).reduce(
      (total, seam) => total + (seam.storageCapacityKg ?? 0),
      0,
    ) * LB_PER_KG,
  );
  const weeksCarried = Math.max(
    0,
    Math.floor(
      state.apiary.reduce(
        (latest, entry) => Math.max(latest, entry.storageDays ?? 0),
        0,
      ) / 7,
    ),
  );
  const oversupply = resolveHoneyOversupply({
    harvestedLb: unsoldLb,
    channelCapLb: DEFAULT_BUYER_CHANNEL_LB,
    priceCentsPerLb: CALIBRATED_APIARY.localPriceCentsPerLb,
    storageBookedLb,
    weeksCarried,
  });
  return { unsoldLb, oversupply };
}

/** Stand upkeep, windbreaks and booked extraction/storage capacity. */
export function manageApiaryUpkeep(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult | null {
  void context;
  const input = asRecord(args);
  if (stringArg(input, 'action') !== 'stand_upkeep') return null;
  const colonyId = stringArg(input, 'colonyId');
  const colonyIndex = state.apiary.findIndex(
    (entry) => entry.colony.id === colonyId,
  );
  const colony = state.apiary[colonyIndex];
  if (colony === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { colonyId } };
  }
  const extraExtractionKg = numberArg(
    input,
    'extraExtractionKg',
    numberArg(input, 'extra_extraction_kg', 0),
  );
  const extraStorageKg = numberArg(
    input,
    'extraStorageKg',
    numberArg(input, 'extra_storage_kg', 0),
  );
  if (
    !Number.isFinite(extraExtractionKg) ||
    extraExtractionKg < 0 ||
    !Number.isFinite(extraStorageKg) ||
    extraStorageKg < 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { extraExtractionKg, extraStorageKg },
    };
  }
  const feeCents =
    2500 + Math.round(extraExtractionKg * 20) + Math.round(extraStorageKg * 20);
  if (state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: feeCents,
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Stand upkeep colony ${colonyId}`,
    [
      { accountId: 'repairs', direction: 'debit', amountCents: feeCents },
      { accountId: 'cash', direction: 'credit', amountCents: feeCents },
    ],
  );
  const existing = state.apiarySeams?.find(
    (seam) => seam.colonyId === colonyId,
  );
  const standId =
    stringArg(input, 'standId') || existing?.standId || `STAND-${colonyId}`;
  const withSeam = upsertApiarySeam(state, colonyId, {
    colonyId,
    ...(existing?.fieldId === undefined ? {} : { fieldId: existing.fieldId }),
    ...(existing?.siteKind === undefined
      ? {}
      : { siteKind: existing.siteKind }),
    ...(existing?.standPlanId === undefined
      ? {}
      : { standPlanId: existing.standPlanId }),
    standId: standId.slice(0, 64),
    waterCheckPassed: true,
    extractionCapacityKg: Math.max(
      0,
      (existing?.extractionCapacityKg ?? 200) + extraExtractionKg,
    ),
    storageCapacityKg: Math.max(
      0,
      (existing?.storageCapacityKg ?? 500) + extraStorageKg,
    ),
    ...(existing?.buyerChannelId === undefined
      ? {}
      : { buyerChannelId: existing.buyerChannelId }),
  });
  const apiary = withSeam.apiary.map((entry) =>
    entry.colony.id === colonyId
      ? {
          ...entry,
          colony: {
            ...entry.colony,
            healthPct: Math.min(100, entry.colony.healthPct + 1),
          },
        }
      : entry,
  );
  return {
    state: {
      ...withSeam,
      apiary,
      ledger,
      finance: {
        ...withSeam.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: {
      colonyId,
      standId,
      waterCheckPassed: true,
      extractionCapacityKg: withSeam.apiarySeams?.find(
        (seam) => seam.colonyId === colonyId,
      )?.extractionCapacityKg,
      storageCapacityKg: withSeam.apiarySeams?.find(
        (seam) => seam.colonyId === colonyId,
      )?.storageCapacityKg,
      feeCents,
    },
  };
}
