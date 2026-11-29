/**
 * Housing tools (Phase 2 §G): publish the herd-housing guide matrix and
 * validate capacity/fence gates on moves.
 *
 * Read-only: get_herd_guide. Mutating: create_housing, move_herd,
 * fence_check, rotate_pasture. Capacity overflow fails with HOUSING_FULL;
 * moves through a broken paddock fence fail with FENCE_DOWN.
 */

import { nextSequenceAfter } from '../../core/ids.ts';
import {
  checkRotation,
  grazePaddock,
  paddockWaterShare,
  restPaddock as restGrazingPaddock,
} from '../../engine/grazing.ts';
import {
  checkHousingCapacity,
  creditGrazedIntake,
  establishPaddock,
  FENCE_DOWN,
  getHousingGuide,
  HOUSING_FULL,
  type PaddockState as HousingPaddockState,
  type HousingState,
  herdHousingSeams,
  housingOccupancy,
  isFenceDown,
  isHousingKind,
  validateHousingState,
  validatePastureAssignment,
} from '../../engine/housing.ts';
import { auPerHeadForSpecies } from '../../engine/housing-grazing.ts';
import {
  barnCapacityLossHead,
  FAILED_BARN_CAPACITY_LOSS_HEAD,
  failedInfrastructureCount,
  HOUSING_SQ_FT_PER_HEAD,
  structureProvidesService,
} from '../../engine/infrastructure-assets.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { dailyForageAllowanceKgPerHead } from '../../engine/livestock-nutrition.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

type WaterPaddock = HousingPaddockState & { readonly waterHeated?: boolean };

function waterHeatedOf(paddock: HousingPaddockState): boolean {
  return (paddock as WaterPaddock).waterHeated === true;
}

function grazingPaddockFor(paddock: HousingPaddockState) {
  return {
    id: paddock.id,
    acres: paddock.acres,
    forageKgHa: paddock.forageKgHa,
    forageCeilingKgHa: Math.max(1, paddock.forageKgHa),
    forageCeilingMaxKgHa: Math.max(1, paddock.forageKgHa),
    restDays: paddock.restDays,
    residualCm: paddock.residualCm ?? 12,
    parasiteLoad: paddock.parasiteLoad ?? 0,
    fenceOk: paddock.fenceOk ?? true,
    waterHeated: waterHeatedOf(paddock),
  };
}

/**
 * Rests a housing-shaped paddock through grazing's richer restPaddock (7
 * rest days on the move clock): exponential parasite decay, regrowth toward
 * the ceiling, and ceiling recovery past the required rest. Housing state
 * carries no ceiling, so the ceiling anchors at current forage (a rest
 * preserves standing cover rather than growing beyond it); the crop-year day
 * comes from the move clock and defaults to mid-season when out of range.
 */
function restHousingPaddock(
  paddock: HousingPaddockState,
  clockDay: number,
): HousingPaddockState {
  const cropYearDay =
    Number.isSafeInteger(clockDay) && clockDay >= 1 && clockDay <= 365
      ? clockDay
      : 150;
  const rested = restGrazingPaddock(
    {
      id: paddock.id,
      acres: paddock.acres,
      forageKgHa: paddock.forageKgHa,
      forageCeilingKgHa: Math.max(1, paddock.forageKgHa),
      forageCeilingMaxKgHa: Math.max(1, paddock.forageKgHa),
      restDays: paddock.restDays,
      residualCm: paddock.residualCm ?? 12,
      parasiteLoad: paddock.parasiteLoad ?? 0,
      fenceOk: paddock.fenceOk ?? true,
      waterHeated: false,
    },
    { days: 7, cropYearDay },
  ).paddock;
  return {
    ...paddock,
    restDays: rested.restDays,
    forageKgHa: Math.round(rested.forageKgHa * 1000) / 1000,
    residualCm: Math.round(rested.residualCm * 1000) / 1000,
    parasiteLoad: Math.round(rested.parasiteLoad * 1000) / 1000,
  };
}

/** Published matrix: free-range vs indoor economics. Read-only. */
function invokeHerdGuide(state: FarmState): ToolInvocationResult {
  const guide = getHousingGuide();
  return {
    state,
    code: 'OK',
    data: {
      rows: guide.rows.map((row) => ({ ...row })),
      provenance: guide.provenance,
      note: 'Provisional estimates flagged for M13-10 external review. No HM-46 sensor suite: published multipliers + labor/cost checks only.',
    },
  };
}

/** Creates a named housing entry after validating kind/capacity/condition. */
function invokeCreateHousing(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const sequence = nextSequenceAfter(
    'HSG',
    state.housings ?? [],
    state.programsState?.funds?.['housing_seq'],
  );
  const id =
    stringArg(input, 'housingId') ||
    stringArg(input, 'id') ||
    `HSG-${sequence}`;
  const kindValue = stringArg(input, 'kind');
  if (!isHousingKind(kindValue)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        kind: kindValue,
        allowed: [
          'freerange',
          'pasture',
          'confinement',
          'freestall',
          'brooder',
          'pen',
        ],
      },
    };
  }
  const facilityId = stringArg(input, 'facilityId');
  const facility =
    facilityId.length > 0
      ? context?.catalog?.animals.manure_facilities.find(
          (candidate) => candidate.id === facilityId,
        )
      : undefined;
  if (facilityId.length > 0 && facility === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { facilityId } };
  }
  // A catalog facility owns its design capacity: a caller capacityHead is
  // ignored so a 600-head CFO barn cannot be stocked as 700 head.
  const requestedCapacityHead =
    facility?.design_head_capacity ??
    numberArg(input, 'capacityHead', numberArg(input, 'capacity', Number.NaN));
  // A caller cannot stock more head than the barn's published floor area
  // holds. Catalog facility designs own their capacity; only caller-supplied
  // housing is capped, and a failed barn offers no usable indoor space.
  const barn = state.structures.find(
    (structure) =>
      structure.id === 'barn' && structure.capacityUnit === 'sq_ft',
  );
  let capacityHead = requestedCapacityHead;
  if (barn !== undefined && facility === undefined) {
    const sqFtCapacity = Math.max(
      0,
      Math.floor(barn.capacity / HOUSING_SQ_FT_PER_HEAD),
    );
    if (!structureProvidesService(barn)) {
      return {
        state,
        code: HOUSING_FULL,
        data: {
          housingId: id,
          capacityHead: 0,
          nominalCapacityHead: requestedCapacityHead,
          failedBarns: 1,
          enablingTool: 'repair_structure',
        },
      };
    }
    capacityHead = Math.min(requestedCapacityHead, sqFtCapacity);
  }
  const condition = numberArg(input, 'condition', 80);
  const existing = (state.housings ?? []).some((housing) => housing.id === id);
  if (existing) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { housingId: id, reason: 'duplicate housing id' },
    };
  }
  const candidate: HousingState = {
    id,
    kind: kindValue,
    capacityHead,
    condition,
    ...(facility === undefined
      ? {}
      : {
          facilityId: facility.id,
          isCfo: facility.is_cfo,
          auFactor: facility.au_factor,
        }),
    ...(input['areaAcres'] === undefined && input['area_acres'] === undefined
      ? {}
      : {
          areaAcres: numberArg(
            input,
            'areaAcres',
            numberArg(input, 'area_acres', 0),
          ),
        }),
    ...(stringArg(input, 'beddingKind').length > 0
      ? { beddingKind: stringArg(input, 'beddingKind') }
      : {}),
    ...(stringArg(input, 'ventilation').length > 0
      ? { ventilation: stringArg(input, 'ventilation') }
      : {}),
    ...(typeof input['predatorProofed'] === 'boolean'
      ? { predatorProofed: input['predatorProofed'] }
      : {}),
  };
  try {
    validateHousingState(candidate);
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        housingId: id,
        reason: error instanceof Error ? error.message : 'invalid housing',
      },
    };
  }
  return {
    state: {
      ...state,
      housings: [...(state.housings ?? []), candidate],
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          housing_seq: sequence,
        },
      },
    },
    code: 'OK',
    data: {
      housingId: id,
      kind: candidate.kind,
      capacityHead,
      condition,
      facilityId: facility?.id ?? null,
    },
  };
}

/** Resolves a herd or returns null when the id is unknown. */
function findHerd(state: FarmState, herdId: string) {
  if (herdId.length === 0) return null;
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  if (index < 0) return null;
  const herd = state.livestock[index];
  if (herd === undefined) return null;
  return { herd, index };
}

/**
 * Moves a whole herd into a housing entry. Capacity overflow returns
 * HOUSING_FULL; a move naming a broken-fence paddock returns FENCE_DOWN.
 */
function invokeMoveHerd(state: FarmState, args: unknown): ToolInvocationResult {
  const input = asRecord(args);
  const herdId = stringArgAny(input, 'herdId', 'herd_id');
  const housingId = stringArgAny(
    input,
    'housingId',
    'housing_id',
    'toHousingId',
  );
  const found = findHerd(state, herdId);
  if (found === null) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }
  const housing = (state.housings ?? []).find(
    (housing) => housing.id === housingId,
  );
  if (housing === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { housingId } };
  }
  const paddockId = stringArgAny(input, 'paddockId', 'paddock_id');
  if (paddockId.length > 0) {
    const paddock = (state.paddocks ?? []).find(
      (paddock) => paddock.id === paddockId,
    );
    if (paddock === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { paddockId } };
    }
    if (isFenceDown(paddock)) {
      return {
        state,
        code: FENCE_DOWN,
        data: { herdId, housingId, paddockId, reason: 'paddock fence is down' },
      };
    }
  }
  const occupancy = housingOccupancy(state.housings ?? [], state.livestock);
  const currentAssigned =
    found.herd.housingId === housing.id
      ? Math.max(0, (occupancy.get(housing.id) ?? 0) - found.herd.head)
      : (occupancy.get(housing.id) ?? 0);
  // Failed barns reduce usable capacity; the gate still reports HOUSING_FULL
  // with the reduced figure so the agent can see why the move was refused.
  // The opening barn lives in `state.structures`; registered infrastructure
  // barns are a second seam. `Math.max` applies the published 20-head loss to
  // either seam without charging one physical barn twice.
  const failedBarns = Math.max(
    failedInfrastructureCount(state, 'barn'),
    barnCapacityLossHead(state),
  );
  const usableHousing: HousingState = {
    ...housing,
    capacityHead: Math.max(
      0,
      housing.capacityHead - failedBarns * FAILED_BARN_CAPACITY_LOSS_HEAD,
    ),
  };
  const gate = checkHousingCapacity(
    usableHousing,
    currentAssigned,
    found.herd.head,
  );
  if (!gate.ok) {
    return {
      state,
      code:
        gate.code === 'VALIDATION_ERROR' ? 'VALIDATION_ERROR' : HOUSING_FULL,
      data: {
        herdId,
        housingId,
        capacityHead: usableHousing.capacityHead,
        nominalCapacityHead: housing.capacityHead,
        failedBarns,
        assignedHead: currentAssigned,
        requestedHead: found.herd.head,
      },
    };
  }
  const seams = herdHousingSeams(
    housing.kind,
    (input['heated'] as boolean | undefined) === true ||
      (input['waterHeated'] as boolean | undefined) === true,
  );
  const livestock = state.livestock.map((herd, index) =>
    index === found.index
      ? {
          ...herd,
          housingId: housing.id,
          housing: seams.housing,
          shelterKind: seams.shelterKind,
        }
      : herd,
  );
  return {
    state: { ...state, livestock },
    code: 'OK',
    data: {
      herdId,
      housingId: housing.id,
      head: found.herd.head,
      housing: seams.housing,
      shelterKind: seams.shelterKind,
    },
  };
}

/** Inspects (and optionally repairs) a paddock fence. */
function invokeFenceCheck(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const paddockId = stringArgAny(input, 'paddockId', 'paddock_id');
  const index = (state.paddocks ?? []).findIndex(
    (paddock) => paddock.id === paddockId,
  );
  if (index < 0 || paddockId.length === 0) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId } };
  }
  const paddock = (state.paddocks ?? [])[index];
  if (paddock === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId } };
  }
  const repair = input['repair'] === true || input['fix'] === true;
  if (isFenceDown(paddock) && !repair) {
    return {
      state,
      code: FENCE_DOWN,
      data: { paddockId, fenceOk: false, reason: 'paddock fence is down' },
    };
  }
  if (isFenceDown(paddock) && repair) {
    const paddocks = (state.paddocks ?? []).map((paddock, paddockIndex) =>
      paddockIndex === index ? { ...paddock, fenceOk: true } : paddock,
    );
    return {
      state: { ...state, paddocks },
      code: 'OK',
      data: { paddockId, fenceOk: true, repaired: true },
    };
  }
  return {
    state,
    code: 'OK',
    data: { paddockId, fenceOk: true, repaired: false },
  };
}

/**
 * Rotates a herd onto a rested paddock: destination fence + housing capacity
 * are gated (FENCE_DOWN / HOUSING_FULL); the grazed paddock restarts at
 * restDays 0 with a parasite bump while the vacated paddock rests.
 */
function invokeRotatePasture(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const herdId = stringArgAny(input, 'herdId', 'herd_id');
  const toPaddockId = stringArgAny(
    input,
    'toPaddockId',
    'to_paddock',
    'paddockId',
  );
  const fromPaddockId = stringArgAny(input, 'fromPaddockId', 'from_paddock');
  const housingId = stringArgAny(input, 'housingId', 'housing_id');
  const found = findHerd(state, herdId);
  if (found === null) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }
  const paddocks = state.paddocks ?? [];
  const toIndex = paddocks.findIndex((paddock) => paddock.id === toPaddockId);
  if (toIndex < 0 || toPaddockId.length === 0) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId: toPaddockId } };
  }
  const destination = paddocks[toIndex];
  if (destination === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId: toPaddockId } };
  }
  if (isFenceDown(destination)) {
    return {
      state,
      code: FENCE_DOWN,
      data: {
        herdId,
        paddockId: toPaddockId,
        reason: 'destination fence is down',
      },
    };
  }
  let next: FarmState = state;
  if (housingId.length > 0) {
    const moved = invokeMoveHerd(state, { herdId, housingId });
    if (moved.code !== 'OK') return moved;
    next = moved.state;
  }
  const grazingDestination = grazingPaddockFor(destination);
  const tMinC =
    typeof input['tMinC'] === 'number' && Number.isFinite(input['tMinC'])
      ? input['tMinC']
      : 10;
  const rotation = checkRotation(grazingDestination, { tMinC });
  if (!rotation.ok) {
    return {
      state,
      code: rotation.code,
      data: { herdId, paddockId: toPaddockId, message: rotation.message },
    };
  }
  const auPerHead = auPerHeadForSpecies(found.herd.speciesId);
  const graze = grazePaddock(
    grazingDestination,
    {
      head: found.herd.head,
      auPerHead,
      dailyForageKgPerAu:
        dailyForageAllowanceKgPerHead(found.herd.speciesId) / auPerHead,
      days: 1,
    },
    { tMinC, waterHeated: waterHeatedOf(destination) },
  );
  const credited = creditGrazedIntake(next, found.herd.id, graze.intakeKg);
  const grazed: HousingPaddockState = {
    ...destination,
    restDays: graze.paddock.restDays,
    forageKgHa: Math.round(graze.paddock.forageKgHa * 1000) / 1000,
    residualCm: Math.round(graze.paddock.residualCm * 1000) / 1000,
    parasiteLoad: Math.round(graze.paddock.parasiteLoad * 1000) / 1000,
  };
  const nextPaddocks = (next.paddocks ?? [])
    .map((paddock, paddockIndex) =>
      paddockIndex === toIndex ? grazed : paddock,
    )
    // The vacated paddock rests through grazing's richer restPaddock
    // (ceiling/parasite/recovery + regrowth), adapted from the
    // housing-shaped paddock. The destination bout above stays a restart.
    .map((paddock) =>
      fromPaddockId.length > 0 &&
      fromPaddockId !== toPaddockId &&
      paddock.id === fromPaddockId
        ? restHousingPaddock(paddock, state.clock.day)
        : paddock,
    );
  return {
    state: { ...credited, paddocks: nextPaddocks },
    code: 'OK',
    data: {
      herdId,
      toPaddockId,
      ...(fromPaddockId.length > 0 ? { fromPaddockId } : {}),
      ...(housingId.length > 0 ? { housingId } : {}),
      restDays: grazed.restDays,
      parasiteLoad: grazed.parasiteLoad,
      forageKgHa: grazed.forageKgHa,
      intakeKg: graze.intakeKg,
      overgrazed: graze.overgrazed,
      drinkableWaterShare: paddockWaterShare({
        tMinC,
        waterHeated: waterHeatedOf(destination),
      }),
    },
  };
}

function invokeCheckRotation(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const paddockId = stringArgAny(input, 'paddockId', 'paddock_id');
  const paddock = (state.paddocks ?? []).find(
    (candidate) => candidate.id === paddockId,
  );
  if (paddock === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId } };
  }
  const tMinC = numberArg(input, 'tMinC', 10);
  const rotation = checkRotation(grazingPaddockFor(paddock), { tMinC });
  return rotation.ok
    ? {
        state,
        code: 'OK',
        data: {
          paddockId,
          canRotate: true,
          restDays: paddock.restDays,
          waterHeated: waterHeatedOf(paddock),
          drinkableWaterShare: paddockWaterShare({
            tMinC,
            waterHeated: waterHeatedOf(paddock),
          }),
        },
      }
    : {
        state,
        code:
          rotation.code === 'FENCE_DOWN' ? 'FENCE_DOWN' : 'VALIDATION_ERROR',
        data: { paddockId, reason: rotation.code, message: rotation.message },
      };
}

function invokeGrazePaddock(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const paddockId = stringArgAny(input, 'paddockId', 'paddock_id');
  const herdId = stringArgAny(input, 'herdId', 'herd_id');
  const paddockIndex = (state.paddocks ?? []).findIndex(
    (candidate) => candidate.id === paddockId,
  );
  const paddock = state.paddocks?.[paddockIndex];
  const found = findHerd(state, herdId);
  if (paddock === undefined || found === null) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId, herdId } };
  }
  const tMinC = numberArg(input, 'tMinC', 10);
  const rotation = checkRotation(grazingPaddockFor(paddock), { tMinC });
  if (!rotation.ok) {
    return {
      state,
      code: rotation.code === 'FENCE_DOWN' ? 'FENCE_DOWN' : 'VALIDATION_ERROR',
      data: { paddockId, reason: rotation.code, message: rotation.message },
    };
  }
  const days = numberArg(input, 'days', 1);
  const auPerHead = auPerHeadForSpecies(found.herd.speciesId);
  const graze = grazePaddock(
    grazingPaddockFor(paddock),
    {
      head: found.herd.head,
      auPerHead,
      dailyForageKgPerAu:
        dailyForageAllowanceKgPerHead(found.herd.speciesId) / auPerHead,
      days: Number.isSafeInteger(days) && days > 0 ? days : 1,
    },
    { tMinC, waterHeated: waterHeatedOf(paddock) },
  );
  const credited = creditGrazedIntake(state, herdId, graze.intakeKg);
  const paddocks = [...(credited.paddocks ?? [])];
  paddocks[paddockIndex] = {
    ...paddock,
    restDays: graze.paddock.restDays,
    forageKgHa: Math.round(graze.paddock.forageKgHa * 1000) / 1000,
    residualCm: Math.round(graze.paddock.residualCm * 1000) / 1000,
    parasiteLoad: Math.round(graze.paddock.parasiteLoad * 1000) / 1000,
  };
  return {
    state: { ...credited, paddocks },
    code: 'OK',
    data: {
      paddockId,
      herdId,
      intakeKg: graze.intakeKg,
      demandKg: graze.demandKg,
      overgrazed: graze.overgrazed,
    },
  };
}

/** Priced paddock-water heater: makes the rotation heater escape reachable. */
function invokeHeatPaddockWater(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const paddockId = stringArgAny(input, 'paddockId', 'paddock_id');
  const index = (state.paddocks ?? []).findIndex(
    (paddock) => paddock.id === paddockId,
  );
  if (index < 0 || paddockId.length === 0) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId } };
  }
  const costCents = 2_500;
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: costCents },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Paddock trough heater: ${paddockId}`,
    [
      { accountId: 'utilities', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const paddocks = (state.paddocks ?? []).map((paddock, candidateIndex) =>
    candidateIndex === index
      ? ({ ...paddock, waterHeated: true } as HousingPaddockState)
      : paddock,
  );
  return {
    state: {
      ...state,
      paddocks,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: { paddockId, costCents, waterHeated: true },
  };
}

/** Assigns real pasture acres to a field so grazing/regrowth paths can run. */
function invokeAssignPasture(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const acres = numberArg(
    input,
    'acres',
    numberArg(input, 'pastureAcres', numberArg(input, 'pasture_acres', 0)),
  );
  const assignment = validatePastureAssignment(state, fieldId, acres);
  if (!assignment.ok) {
    return {
      state,
      code: assignment.code,
      data: {
        fieldId,
        acres,
        ...(assignment.enablingTool === undefined
          ? {}
          : { enablingTool: assignment.enablingTool }),
      },
    };
  }
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { fieldId } };
  }
  const forageKgHa = field.forageKgHa ?? (acres > 0 ? 1_200 : 0);
  const fields = state.fields.map((candidate) =>
    candidate.id === fieldId
      ? { ...candidate, pastureAcres: acres, forageKgHa }
      : candidate,
  );
  return {
    state: { ...state, fields },
    code: 'OK',
    data: { fieldId, pastureAcres: acres, forageKgHa },
  };
}

// @lat: [[tool-catalog#Tool catalog#Field and animals]]
/** Shared housing tool entries constant used across housing calculations. */
export const housingToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 7.6,
    tool: {
      name: 'get_herd_guide',
      domain: 'observe',
      action: 'get_herd_guide',
      phase: '*',
      description:
        'Reference bulletin: free-range vs indoor/pasture vs confinement housing economics (disease, predation, feed, egg premium, cost, welfare). Provisional estimates flagged M13-10; no sensors.',
      invoke: (state) => invokeHerdGuide(state),
    },
  },
  {
    order: 81.3,
    tool: {
      name: 'create_housing',
      domain: 'livestock',
      action: 'create',
      phase: 'M/A/E',
      description:
        'Create a named housing entry (freerange/pasture/confinement/freestall/brooder/pen) with capacity, condition and optional acres/bedding/ventilation.',
      invoke: (state, args, context) =>
        invokeCreateHousing(state, args, context),
    },
  },
  {
    order: 81.4,
    tool: {
      name: 'move_herd',
      domain: 'livestock',
      action: 'move',
      phase: 'M/A/E',
      description:
        'Move a whole herd into a housing entry. Fails HOUSING_FULL over capacity, FENCE_DOWN through a broken paddock fence.',
      invoke: (state, args) => invokeMoveHerd(state, args),
    },
  },
  {
    order: 81.5,
    tool: {
      name: 'fence_check',
      domain: 'livestock',
      action: 'fence_check',
      phase: 'M/A/E',
      description:
        'Inspect a paddock fence (FENCE_DOWN when broken); pass repair:true to mend it.',
      invoke: (state, args) => invokeFenceCheck(state, args),
    },
  },
  {
    order: 81.6,
    tool: {
      name: 'rotate_pasture',
      domain: 'livestock',
      action: 'rotate',
      phase: 'M/A/E',
      description:
        'Rotate a herd onto a rested paddock (optional housing move). Gates destination fence, capacity, water and the 21-day rest (PASTURE_REST_REQUIRED); grazes down destination forage and rests the vacated paddock.',
      invoke: (state, args) => invokeRotatePasture(state, args),
    },
  },
  {
    order: 81.7,
    tool: {
      name: 'check_rotation',
      domain: 'livestock',
      action: 'check_rotation',
      phase: 'M/A/E',
      description:
        'Read the 21-day rest, fence and water-freeze gates for a paddock before rotating a herd onto it.',
      invoke: (state, args) => invokeCheckRotation(state, args),
    },
  },
  {
    order: 81.75,
    tool: {
      name: 'establish_paddock',
      domain: 'livestock',
      action: 'establish_paddock',
      phase: 'M/A/E',
      description:
        'Establish a validated paddock (positive acres and forage, non-negative rest) so rotation and grazing tools resolve from a fresh run.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const paddocks = state.paddocks ?? [];
        const sequence = nextSequenceAfter(
          `PADDOCK-${state.clock.yearIndex}`,
          paddocks,
          state.programsState?.funds?.['paddock_seq'],
        );
        const id =
          stringArgAny(input, 'paddockId', 'id') ||
          `PADDOCK-${state.clock.yearIndex}-${sequence}`;
        const acres = numberArg(input, 'acres', 0);
        const forageKgHa = numberArg(input, 'forageKgHa', 1_200);
        try {
          const next = establishPaddock(state, {
            id,
            acres,
            forageKgHa,
            restDays: 0,
            ...(numberArg(input, 'residualCm', -1) >= 0
              ? { residualCm: numberArg(input, 'residualCm', 0) }
              : {}),
          });
          return {
            state: {
              ...next,
              programsState: {
                applications: next.programsState?.applications ?? [],
                funds: {
                  ...(next.programsState?.funds ?? {}),
                  paddock_seq: sequence,
                },
              },
            },
            code: 'OK',
            data: { paddockId: id },
          };
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              paddockId: id,
              reason: error instanceof Error ? error.message : String(error),
            },
          };
        }
      },
    },
  },
  {
    order: 81.8,
    tool: {
      name: 'graze_paddock',
      domain: 'livestock',
      action: 'graze_paddock',
      phase: 'M/A/E',
      description:
        'Graze a paddock with one herd for one or more days; gates on fence, water and rest, depletes forage and reports overgrazing.',
      invoke: (state, args) => invokeGrazePaddock(state, args),
    },
  },
  {
    order: 81.9,
    tool: {
      name: 'heat_paddock_water',
      domain: 'livestock',
      action: 'heat_paddock_water',
      phase: 'M/A/E',
      description:
        'Pay for a paddock trough heater so hard-frozen water stays drinkable and the rotation water-freeze gate passes.',
      invoke: (state, args) => invokeHeatPaddockWater(state, args),
    },
  },
  {
    order: 82,
    tool: {
      name: 'assign_pasture',
      domain: 'livestock',
      action: 'assign_pasture',
      phase: 'M/A/E',
      description:
        'Assign pasture acres to a field (and seed standing forage) so nightly regrowth, grazing debit and stocking pressure actually run.',
      invoke: (state, args) => invokeAssignPasture(state, args),
    },
  },
];
