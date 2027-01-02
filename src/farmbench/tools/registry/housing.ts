/**
 * Housing tools: publish the herd-housing guide matrix and validate
 * capacity/fence gates on moves (create_housing, move_herd, fence_check,
 * rotate_pasture). Capacity overflow fails with HOUSING_FULL; moves through a
 * broken paddock fence fail with FENCE_DOWN.
 */

import { nextSequenceAfter } from '../../core/ids.ts';
import { acresToHectares } from '../../core/units.ts';
import { setPastureAcres } from '../../engine/forage.ts';
import {
  checkPaddockAccess,
  checkRotation,
  GRAZING_ERRORS,
  grazePaddock,
  PADDOCK_REST_DAYS_REQUIRED,
  paddockWaterShare,
} from '../../engine/grazing.ts';
import {
  checkHousingCapacity,
  creditGrazedIntake,
  establishPaddockResult,
  FENCE_DOWN,
  FENCE_REPAIR_COST_CENTS,
  getHousingGuide,
  HOUSING_FULL,
  HOUSING_GUIDE_MATRIX,
  type PaddockState as HousingPaddockState,
  type HousingState,
  herdHousingSeams,
  housingOccupancy,
  isFenceDown,
  isHousingKind,
  PASTURE_FORAGE_BASE_VALUE_CENTS_PER_KG,
  paddockFenceDown,
  paddockForageValueCentsPerKg,
  paddockStandQuality,
  pastureStandQuality,
  validateHousingState,
  validatePastureAssignment,
} from '../../engine/housing.ts';
import {
  auPerHeadForSpecies,
  PASTURE_FORAGE_CEILING_KG_HA,
} from '../../engine/housing-grazing.ts';
import {
  barnCapacityLossHead,
  FAILED_BARN_CAPACITY_LOSS_HEAD,
  failedInfrastructureCount,
  HOUSING_SQ_FT_PER_HEAD,
  repairInfrastructureAsset,
  structureProvidesService,
} from '../../engine/infrastructure-assets.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { dailyForageAllowanceKgPerHead } from '../../engine/livestock-nutrition.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { stockWaterHeated } from '../../engine/water-operations.ts';
import { weatherForStateRead } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

function waterHeatedOf(paddock: HousingPaddockState): boolean {
  return paddock.waterHeated === true;
}

/** Paddock heat, including the standing herd's own installed trough heater. */
function paddockWaterHeatedFor(
  state: FarmState,
  paddock: HousingPaddockState,
  herd: FarmState['livestock'][number] | undefined,
): boolean {
  return (
    waterHeatedOf(paddock) ||
    (herd !== undefined && stockWaterHeated(state, herd, state.clock.day))
  );
}

/**
 * Seeded minimum temperature for the paddock water-freeze gate. The weather is
 * state-derived; a caller-supplied `tMinC` is only echoed as ignored.
 */
function paddockTMinC(
  state: FarmState,
  context?: ToolInvocationContext,
): number {
  const seed =
    typeof context?.seed === 'string' ? context.seed : state.configId;
  return (
    weatherForStateRead({
      seed,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    })?.tMinC ?? 10
  );
}

/**
 * Catalog hay mark (cents/kg) that ceilings paddock forage value. The catalog
 * is the authority; the engine fallback only covers invocations without one.
 */
function catalogForageCentsPerKg(context?: ToolInvocationContext): number {
  return (
    context?.catalog?.products.products.find((product) => product.id === 'hay')
      ?.base_price.amount_cents ?? PASTURE_FORAGE_BASE_VALUE_CENTS_PER_KG
  );
}

/** Caller price-like arguments that establishment never honors. */
const PADDOCK_IGNORED_VALUE_ARGS = [
  'valueCents',
  'valueCentsPerKg',
  'forageValueCents',
  'forageValueCentsPerKg',
  'priceCents',
  'priceCentsPerKg',
  'foragePriceCents',
  'foragePriceCentsPerKg',
  'centsPerKg',
] as const;

/** Standing pasture available to seed a paddock, read only from engine state. */
interface PastureForageSource {
  readonly fields: readonly FarmState['fields'][number][];
  readonly acres: number;
  readonly standingKg: number;
  readonly standQuality: number;
}

/**
 * Pasture source for a paddock transfer: fields already assigned to pasture
 * with standing forage. A caller cannot seed a paddock from cropland, and a
 * named field without pasture contributes nothing.
 */
function pastureForageSource(
  state: FarmState,
  fieldId: string,
): PastureForageSource | null {
  const candidates = state.fields.filter(
    (field) =>
      (field.pastureAcres ?? 0) > 0 &&
      (field.forageKgHa ?? 0) > 0 &&
      (fieldId.length === 0 || field.id === fieldId),
  );
  const acres = candidates.reduce(
    (total, field) => total + (field.pastureAcres ?? 0),
    0,
  );
  if (acres <= 0) return null;
  const standingKg = candidates.reduce(
    (total, field) =>
      total +
      (field.forageKgHa ?? 0) * acresToHectares(field.pastureAcres ?? 0),
    0,
  );
  const standQuality =
    candidates.reduce(
      (total, field) =>
        total + pastureStandQuality(field) * (field.pastureAcres ?? 0),
      0,
    ) / acres;
  return { fields: candidates, acres, standingKg, standQuality };
}

/**
 * Conversion mark for grazed intake: the paddock's engine-derived forage
 * value, discounted by its persisted establishment basis and never above the
 * catalog mark.
 */
function grazedForageValueCentsPerKg(
  paddock: HousingPaddockState,
  context?: ToolInvocationContext,
): number {
  const derived = paddockForageValueCentsPerKg({
    catalogForageCentsPerKg: catalogForageCentsPerKg(context),
    standQuality: paddockStandQuality(paddock),
  });
  return Math.min(paddock.forageValueCentsPerKg ?? derived, derived);
}

/** True when the herd already had its one grazing bout today. */
function grazedTodayToday(
  herd: {
    readonly lastGrazeYearIndex?: number;
    readonly lastGrazeDay?: number;
  },
  state: FarmState,
): boolean {
  return (
    herd.lastGrazeYearIndex === state.clock.yearIndex &&
    herd.lastGrazeDay === state.clock.day
  );
}

function grazingPaddockFor(
  paddock: HousingPaddockState,
  waterHeated = waterHeatedOf(paddock),
) {
  return {
    id: paddock.id,
    acres: paddock.acres,
    forageKgHa: paddock.forageKgHa,
    forageCeilingKgHa:
      paddock.forageCeilingKgHa ?? Math.max(1, paddock.forageKgHa),
    forageCeilingMaxKgHa:
      paddock.forageCeilingMaxKgHa ?? Math.max(1, paddock.forageKgHa),
    restDays: paddock.restDays,
    residualCm: paddock.residualCm ?? 12,
    parasiteLoad: paddock.parasiteLoad ?? 0,
    fenceOk: paddock.fenceOk ?? true,
    waterHeated,
  };
}

/**
 * The vacated paddock's rest clock is owned by the nightly
 * `advancePaddocksNight` tick: vacating must not gift extra rest or decay days
 * on the day the herd leaves, or a daily rotation clears the 21-day gate early.
 */

/** Published matrix: free-range vs indoor economics. Read-only. */
function invokeHerdGuide(
  state: FarmState,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const guide = getHousingGuide();
  // Pre-purchase disclosure of the catalog manure facilities: design capacity
  // and CFO classification decide the MMP cost before buying a pen.
  const facilities = (context?.catalog?.animals.manure_facilities ?? []).map(
    (facility) => ({
      id: facility.id,
      speciesId: facility.species_id,
      stage: facility.stage,
      designHeadCapacity: facility.design_head_capacity,
      isCfo: facility.is_cfo,
      auFactor: facility.au_factor,
    }),
  );
  return {
    state,
    code: 'OK',
    data: {
      rows: guide.rows.map((row) => ({ ...row })),
      provenance: guide.provenance,
      facilities,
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
    // A caller-built pen owes its usable floor area to the barn: the link is
    // recorded so the barn cannot be sold out from under a housed herd, and so
    // a pen whose barn is gone refuses newcomers instead of keeping its cap.
    ...(barn === undefined || facility !== undefined
      ? {}
      : { structureId: barn.id }),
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
  // Housing capacity is a capital asset: creating a building costs its
  // published per-head build price, not free space.
  const capitalCents = Math.round(
    candidate.capacityHead *
      HOUSING_GUIDE_MATRIX[candidate.kind].capitalCentsPerHead,
  );
  if (!Number.isSafeInteger(capitalCents) || capitalCents < 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { housingId: id, reason: 'invalid housing capital cost' },
    };
  }
  if (state.finance.cashCents < capitalCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        housingId: id,
        kind: candidate.kind,
        capacityHead,
        capitalCents,
      },
    };
  }
  const ledger =
    capitalCents > 0
      ? postLedgerEntry(state.ledger, state.clock, `Housing capital: ${id}`, [
          {
            accountId: 'structures',
            direction: 'debit',
            amountCents: capitalCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: capitalCents },
        ])
      : state.ledger;
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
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
      capitalCents,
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
export function invokeMoveHerd(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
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
    if (paddockFenceDown(state, paddock)) {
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
  // `state.structures` and registered infrastructure barns are two seams;
  // `Math.max` applies the published 20-head loss without charging one barn
  // twice.
  const failedBarns = Math.max(
    failedInfrastructureCount(state, 'barn'),
    barnCapacityLossHead(state),
  );
  // A pen whose backing structure is gone has no usable space: the head cap was
  // granted by that structure's floor area, so selling it must not leave a
  // working pen behind.
  const backingStructureId = housing.structureId;
  if (
    backingStructureId !== undefined &&
    !state.structures.some((structure) => structure.id === backingStructureId)
  ) {
    return {
      state,
      code: HOUSING_FULL,
      data: {
        herdId,
        housingId,
        capacityHead: 0,
        nominalCapacityHead: housing.capacityHead,
        failedBarns: Math.max(1, failedBarns),
        assignedHead: currentAssigned,
        requestedHead: found.herd.head,
        reason: `backing structure ${backingStructureId} no longer exists`,
        enablingTool: 'build_structure',
      },
    };
  }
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
          predatorProofed: housing.predatorProofed === true,
          ...(paddockId.length > 0 ? { paddockId } : {}),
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
      ...(paddockId.length > 0 ? { paddockId } : {}),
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
  // A failed farm-wide fence/gate asset is the same physical fence book as the
  // paddock flag: name it and repair it here so both clear together.
  const farmFenceFailures = (
    state.extendedSystems?.infrastructure?.assets ?? []
  ).filter(
    (asset) =>
      asset.failed === true &&
      (asset.kind === 'fence' || asset.kind === 'gate') &&
      asset.fieldId === undefined,
  );
  const paddockFenceBroken = isFenceDown(paddock);
  const fenceDown = paddockFenceDown(state, paddock);
  if (fenceDown && !repair) {
    return {
      state,
      code: FENCE_DOWN,
      data: {
        paddockId,
        fenceOk: false,
        reason: paddockFenceBroken
          ? 'paddock fence is down'
          : 'perimeter fence asset is failed',
        ...(farmFenceFailures.length === 0
          ? {}
          : {
              failedAssetIds: farmFenceFailures.map((asset) => asset.id),
              failedKinds: [
                ...new Set(farmFenceFailures.map((asset) => asset.kind)),
              ],
              enablingTool: 'repair_infrastructure_asset',
            }),
      },
    };
  }
  if (fenceDown && repair) {
    const repairCostCents =
      (paddockFenceBroken ? FENCE_REPAIR_COST_CENTS : 0) +
      farmFenceFailures.reduce(
        (total, asset) => total + asset.repairCostCents,
        0,
      );
    if (state.finance.cashCents < repairCostCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          enablingTool: 'borrow_operating_line',
          paddockId,
          requiredCents: repairCostCents,
        },
      };
    }
    let next: FarmState = state;
    if (paddockFenceBroken) {
      const ledger = postLedgerEntry(
        next.ledger,
        next.clock,
        `Paddock fence repair: ${paddockId}`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: FENCE_REPAIR_COST_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: FENCE_REPAIR_COST_CENTS,
          },
        ],
      );
      next = {
        ...next,
        paddocks: (next.paddocks ?? []).map((entry, entryIndex) =>
          entryIndex === index ? { ...entry, fenceOk: true } : entry,
        ),
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    for (const asset of farmFenceFailures) {
      next = repairInfrastructureAsset(next, asset.id, next.clock);
    }
    return {
      state: next,
      code: 'OK',
      data: {
        paddockId,
        fenceOk: true,
        repaired: true,
        costCents: repairCostCents,
        repairedAssetIds: farmFenceFailures.map((asset) => asset.id),
      },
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
 * restDays 0 with a parasite bump while the vacated paddock waits for the
 * nightly rest clock (no instant rest gift).
 */
function invokeRotatePasture(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const herdId = stringArgAny(input, 'herdId', 'herd_id');
  const toPaddockId = stringArgAny(
    input,
    'toPaddockId',
    'to_paddock',
    'paddockId',
  );
  const requestedFromPaddockId = stringArgAny(
    input,
    'fromPaddockId',
    'from_paddock',
  );
  const housingId = stringArgAny(input, 'housingId', 'housing_id');
  const found = findHerd(state, herdId);
  if (found === null) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }
  // The herd's recorded location is authoritative: a caller cannot rest a
  // paddock the herd was never on by naming it as `fromPaddockId`.
  if (
    found.herd.paddockId !== undefined &&
    requestedFromPaddockId.length > 0 &&
    requestedFromPaddockId !== found.herd.paddockId
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        fromPaddockId: requestedFromPaddockId,
        currentPaddockId: found.herd.paddockId,
        reason: 'fromPaddockId does not match the herd location',
      },
    };
  }
  if (grazedTodayToday(found.herd, state)) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId,
        reason: 'herd already grazed today; one grazing bout per herd per day',
        enablingTool: 'end_phase',
      },
    };
  }
  const fromPaddockId = found.herd.paddockId ?? requestedFromPaddockId;
  const paddocks = state.paddocks ?? [];
  const toIndex = paddocks.findIndex((paddock) => paddock.id === toPaddockId);
  if (toIndex < 0 || toPaddockId.length === 0) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId: toPaddockId } };
  }
  const destination = paddocks[toIndex];
  if (destination === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId: toPaddockId } };
  }
  if (paddockFenceDown(state, destination)) {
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
  const destinationWaterHeated = paddockWaterHeatedFor(
    state,
    destination,
    found.herd,
  );
  const grazingDestination = grazingPaddockFor(
    destination,
    destinationWaterHeated,
  );
  const tMinC = paddockTMinC(state, context);
  const ignoredTMinC =
    typeof input['tMinC'] === 'number' && Number.isFinite(input['tMinC'])
      ? ['tMinC']
      : [];
  const rotation = checkRotation(grazingDestination, { tMinC });
  if (!rotation.ok) {
    return {
      state,
      code: rotation.code,
      data: {
        herdId,
        paddockId: toPaddockId,
        message: rotation.message,
        ...(rotation.code === GRAZING_ERRORS.WATER_FROZEN
          ? { enablingTool: 'heat_paddock_water' }
          : rotation.code === GRAZING_ERRORS.PASTURE_REST_REQUIRED
            ? {
                restDaysShort: Math.max(
                  0,
                  PADDOCK_REST_DAYS_REQUIRED - destination.restDays,
                ),
                enablingTool: 'end_phase',
              }
            : { enablingTool: 'check_rotation' }),
        ...(ignoredTMinC.length === 0 ? {} : { ignoredArgs: ignoredTMinC }),
      },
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
    { tMinC, waterHeated: destinationWaterHeated },
  );
  const credited = creditGrazedIntake(
    next,
    found.herd.id,
    graze.intakeKg,
    grazedForageValueCentsPerKg(destination, context),
  );
  const grazed: HousingPaddockState = {
    ...destination,
    restDays: graze.paddock.restDays,
    forageKgHa: Math.round(graze.paddock.forageKgHa * 1000) / 1000,
    forageCeilingKgHa:
      Math.round(graze.paddock.forageCeilingKgHa * 1000) / 1000,
    forageCeilingMaxKgHa:
      Math.round(graze.paddock.forageCeilingMaxKgHa * 1000) / 1000,
    residualCm: Math.round(graze.paddock.residualCm * 1000) / 1000,
    parasiteLoad: Math.round(graze.paddock.parasiteLoad * 1000) / 1000,
  };
  const nextPaddocks = (next.paddocks ?? []).map((paddock, paddockIndex) =>
    paddockIndex === toIndex ? grazed : paddock,
  );
  const relocatedLivestock = credited.livestock.map((herd, index) =>
    index === found.index
      ? {
          ...herd,
          paddockId: toPaddockId,
          lastGrazeYearIndex: state.clock.yearIndex,
          lastGrazeDay: state.clock.day,
        }
      : herd,
  );
  return {
    state: {
      ...credited,
      paddocks: nextPaddocks,
      livestock: relocatedLivestock,
    },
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
        waterHeated: destinationWaterHeated,
      }),
      ...(ignoredTMinC.length === 0 ? {} : { ignoredArgs: ignoredTMinC }),
    },
  };
}

function invokeCheckRotation(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const paddockId = stringArgAny(input, 'paddockId', 'paddock_id');
  const paddock = (state.paddocks ?? []).find(
    (candidate) => candidate.id === paddockId,
  );
  if (paddock === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId } };
  }
  const tMinC = paddockTMinC(state, context);
  const ignoredTMinC =
    typeof input['tMinC'] === 'number' && Number.isFinite(input['tMinC'])
      ? ['tMinC']
      : [];
  const standingHerd = state.livestock.find(
    (candidate) => candidate.paddockId === paddockId,
  );
  const waterHeated = paddockWaterHeatedFor(state, paddock, standingHerd);
  const rotation = checkRotation(grazingPaddockFor(paddock, waterHeated), {
    tMinC,
  });
  return rotation.ok
    ? {
        state,
        code: 'OK',
        data: {
          paddockId,
          canRotate: true,
          restDays: paddock.restDays,
          waterHeated,
          drinkableWaterShare: paddockWaterShare({
            tMinC,
            waterHeated,
          }),
          tMinC,
          ...(ignoredTMinC.length === 0 ? {} : { ignoredArgs: ignoredTMinC }),
        },
      }
    : {
        state,
        code: rotation.code,
        data: {
          paddockId,
          reason: rotation.code,
          message: rotation.message,
          ...(rotation.code === GRAZING_ERRORS.WATER_FROZEN
            ? { enablingTool: 'heat_paddock_water' }
            : rotation.code === GRAZING_ERRORS.PASTURE_REST_REQUIRED
              ? {
                  restDaysShort: Math.max(
                    0,
                    PADDOCK_REST_DAYS_REQUIRED - paddock.restDays,
                  ),
                  enablingTool: 'end_phase',
                }
              : { enablingTool: 'check_rotation' }),
          ...(ignoredTMinC.length === 0 ? {} : { ignoredArgs: ignoredTMinC }),
        },
      };
}

function invokeGrazePaddock(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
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
  if (grazedTodayToday(found.herd, state)) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        paddockId,
        herdId,
        reason: 'herd already grazed today; one grazing bout per herd per day',
        enablingTool: 'end_phase',
      },
    };
  }
  // A herd grazes only the paddock it stands on; move it there first with
  // rotate_pasture or move_herd so one herd cannot strip every paddock.
  if (found.herd.paddockId !== paddockId) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        paddockId,
        herdId,
        currentPaddockId: found.herd.paddockId ?? null,
        reason: 'herd is not in this paddock',
        enablingTool: 'rotate_pasture',
      },
    };
  }
  const tMinC = paddockTMinC(state, context);
  const ignoredTMinC =
    typeof input['tMinC'] === 'number' && Number.isFinite(input['tMinC'])
      ? ['tMinC']
      : [];
  // The herd already stands in this paddock, so only the fence/water access
  // legs gate a stay: the 21-day rest gate is for re-entering a waiting
  // paddock in rotate_pasture/check_rotation, not for a second day of grazing.
  const stayWaterHeated = paddockWaterHeatedFor(state, paddock, found.herd);
  const access = checkPaddockAccess(
    grazingPaddockFor(paddock, stayWaterHeated),
    { tMinC },
  );
  if (!access.ok) {
    return {
      state,
      code: access.code,
      data: {
        paddockId,
        reason: access.code,
        message: access.message,
        ...(access.code === GRAZING_ERRORS.WATER_FROZEN
          ? { enablingTool: 'heat_paddock_water' }
          : { enablingTool: 'fence_check' }),
        ...(ignoredTMinC.length === 0 ? {} : { ignoredArgs: ignoredTMinC }),
      },
    };
  }
  const requestedDays = numberArg(input, 'days', 1);
  const days = Math.max(
    1,
    Math.min(7, Number.isSafeInteger(requestedDays) ? requestedDays : 1),
  );
  const auPerHead = auPerHeadForSpecies(found.herd.speciesId);
  const graze = grazePaddock(
    grazingPaddockFor(paddock, stayWaterHeated),
    {
      head: found.herd.head,
      auPerHead,
      dailyForageKgPerAu:
        dailyForageAllowanceKgPerHead(found.herd.speciesId) / auPerHead,
      days: Number.isSafeInteger(days) && days > 0 ? days : 1,
    },
    { tMinC, waterHeated: stayWaterHeated },
  );
  const credited = creditGrazedIntake(
    state,
    herdId,
    graze.intakeKg,
    grazedForageValueCentsPerKg(paddock, context),
  );
  const stamped: FarmState = {
    ...credited,
    livestock: credited.livestock.map((herd, index) =>
      index === found.index
        ? {
            ...herd,
            lastGrazeYearIndex: state.clock.yearIndex,
            lastGrazeDay: state.clock.day,
          }
        : herd,
    ),
  };
  const paddocks = [...(stamped.paddocks ?? [])];
  paddocks[paddockIndex] = {
    ...paddock,
    restDays: graze.paddock.restDays,
    forageKgHa: Math.round(graze.paddock.forageKgHa * 1000) / 1000,
    forageCeilingKgHa:
      Math.round(graze.paddock.forageCeilingKgHa * 1000) / 1000,
    forageCeilingMaxKgHa:
      Math.round(graze.paddock.forageCeilingMaxKgHa * 1000) / 1000,
    residualCm: Math.round(graze.paddock.residualCm * 1000) / 1000,
    parasiteLoad: Math.round(graze.paddock.parasiteLoad * 1000) / 1000,
  };
  return {
    state: { ...stamped, paddocks },
    code: 'OK',
    data: {
      paddockId,
      herdId,
      intakeKg: graze.intakeKg,
      demandKg: graze.demandKg,
      overgrazed: graze.overgrazed,
      requestedDays,
      days,
      tMinC,
      ...(ignoredTMinC.length === 0 ? {} : { ignoredArgs: ignoredTMinC }),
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
  const paddock = (state.paddocks ?? [])[index];
  if (paddock !== undefined && waterHeatedOf(paddock)) {
    return {
      state,
      code: 'OK',
      data: { paddockId, costCents: 0, waterHeated: true, alreadyHeated: true },
    };
  }
  const costCents = 2_500;
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: costCents,
      },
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
  const paddocks = (state.paddocks ?? []).map((candidate, candidateIndex) =>
    candidateIndex === index ? { ...candidate, waterHeated: true } : candidate,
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
        ...(assignment.failedAssetIds === undefined
          ? {}
          : { failedAssetIds: assignment.failedAssetIds }),
        ...(assignment.failedKinds === undefined
          ? {}
          : { failedKinds: assignment.failedKinds }),
      },
    };
  }
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { fieldId } };
  }
  const forageKgHa = Math.min(
    PASTURE_FORAGE_CEILING_KG_HA,
    field.forageKgHa ?? (acres > 0 ? 1_200 : 0),
  );
  const withAcres = setPastureAcres(state, fieldId, acres);
  const fields = withAcres.fields.map((candidate) =>
    candidate.id === fieldId ? { ...candidate, forageKgHa } : candidate,
  );
  return {
    state: { ...withAcres, fields },
    code: 'OK',
    data: { fieldId, pastureAcres: acres, forageKgHa },
  };
}

/** Releases an empty paddock so the 64-paddock cap has a recovery path. */
function invokeRemovePaddock(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const paddockId = stringArgAny(input, 'paddockId', 'paddock_id');
  const paddocks = state.paddocks ?? [];
  if (paddockId.length === 0 || !paddocks.some((p) => p.id === paddockId)) {
    return { state, code: 'UNKNOWN_ID', data: { paddockId } };
  }
  const occupant = state.livestock.find((herd) => herd.paddockId === paddockId);
  if (occupant !== undefined) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        paddockId,
        herdId: occupant.id,
        reason: 'paddock is occupied; rotate the herd out first',
        enablingTool: 'rotate_pasture',
      },
    };
  }
  return {
    state: {
      ...state,
      paddocks: paddocks.filter((paddock) => paddock.id !== paddockId),
    },
    code: 'OK',
    data: { paddockId, released: true, paddocks: paddocks.length - 1 },
  };
}

// @lat: [[tool-catalog#Tool catalog#Field and animals#Facilities and animal care]]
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
        'Reference bulletin: free-range vs indoor/pasture vs confinement housing economics (disease, predation, feed, egg premium, cost, welfare), plus the catalog manure facilities with design head capacity and CFO classification. Provisional estimates flagged M13-10; no sensors.',
      invoke: (state, _args, context) => invokeHerdGuide(state, context),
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['kind'],
        properties: {
          action: { type: 'string' },
          kind: {
            type: 'string',
            enum: [
              'freerange',
              'pasture',
              'confinement',
              'freestall',
              'brooder',
              'pen',
            ],
          },
          housingId: { type: 'string' },
          id: { type: 'string' },
          capacityHead: { type: 'number' },
          capacity: { type: 'number' },
          condition: { type: 'number' },
          facilityId: { type: 'string' },
          areaAcres: { type: 'number' },
          area_acres: { type: 'number' },
          beddingKind: { type: 'string' },
          ventilation: { type: 'string' },
          predatorProofed: { type: 'boolean' },
          dry_run: { type: 'boolean' },
        },
      },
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          herdId: { type: 'string' },
          herd_id: { type: 'string' },
          housingId: { type: 'string' },
          housing_id: { type: 'string' },
          toHousingId: { type: 'string' },
          paddockId: { type: 'string' },
          paddock_id: { type: 'string' },
        },
      },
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          paddockId: { type: 'string' },
          paddock_id: { type: 'string' },
          repair: { type: 'boolean' },
          fix: { type: 'boolean' },
        },
      },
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
        'Rotate a herd onto a rested paddock (optional housing move). Gates destination fence, capacity, water and the 21-day rest (PASTURE_REST_REQUIRED); grazes down destination forage and vacates the old paddock (nightly rest owns its decay).',
      invoke: (state, args, context) =>
        invokeRotatePasture(state, args, context),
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          paddockId: { type: 'string' },
          paddock_id: { type: 'string' },
        },
      },
      invoke: (state, args, context) =>
        invokeCheckRotation(state, args, context),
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
        "Establish a paddock by transferring standing forage from the farm's assigned pasture fields (capped at 4,000 kg/ha); its value comes from the catalog forage mark and stand quality. Caller forageKgHa or price arguments are ignored. A new paddock starts rested (21 days) so rotation can enter it; move a herd in with rotate_pasture.",
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          paddockId: { type: 'string' },
          paddock_id: { type: 'string' },
          id: { type: 'string' },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          acres: { type: 'number' },
          residualCm: { type: 'number' },
          residual_cm: { type: 'number' },
          forageKgHa: { type: 'number' },
          forage_kg_ha: { type: 'number' },
        },
      },
      invoke: (state, args, context) => {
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
        const requestedForageKgHa = numberArg(input, 'forageKgHa', 0);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (
          fieldId.length > 0 &&
          !state.fields.some((field) => field.id === fieldId)
        ) {
          return { state, code: 'UNKNOWN_ID', data: { fieldId } };
        }
        const source = pastureForageSource(state, fieldId);
        if (fieldId.length > 0 && source === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              paddockId: id,
              fieldId,
              reason: 'field has no standing pasture forage',
              enablingTool: 'assign_pasture',
            },
          };
        }
        if (source !== null && acres > source.acres) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: { paddockId: id, acres, pastureAcres: source.acres },
          };
        }
        const sourceShare =
          source === null || !(acres > 0) ? 0 : acres / source.acres;
        const transferredKg =
          source === null ? 0 : source.standingKg * sourceShare;
        const paddockHa = acresToHectares(acres);
        const forageKgHa = Math.max(
          0,
          Math.min(
            PASTURE_FORAGE_CEILING_KG_HA,
            paddockHa > 0 ? transferredKg / paddockHa : 0,
          ),
        );
        const forageValueCentsPerKg =
          source === null
            ? 0
            : paddockForageValueCentsPerKg({
                catalogForageCentsPerKg: catalogForageCentsPerKg(context),
                standQuality: source.standQuality,
              });
        const sourceFieldIds = new Set(
          source?.fields.map((field) => field.id) ?? [],
        );
        const fields =
          source === null || sourceShare <= 0
            ? state.fields
            : state.fields.map((field) =>
                sourceFieldIds.has(field.id)
                  ? {
                      ...field,
                      forageKgHa:
                        Math.round(
                          (field.forageKgHa ?? 0) * (1 - sourceShare) * 1000,
                        ) / 1000,
                    }
                  : field,
              );
        const ignoredArgs = [
          ...(input['forageKgHa'] === undefined ? [] : ['forageKgHa']),
          ...PADDOCK_IGNORED_VALUE_ARGS.filter(
            (key) => input[key] !== undefined,
          ),
        ];
        const established = establishPaddockResult(
          { ...state, fields },
          {
            id,
            acres,
            forageKgHa,
            forageCeilingKgHa: forageKgHa,
            forageCeilingMaxKgHa: PASTURE_FORAGE_CEILING_KG_HA,
            forageValueCentsPerKg,
            restDays: PADDOCK_REST_DAYS_REQUIRED,
            ...(numberArg(input, 'residualCm', -1) >= 0
              ? { residualCm: numberArg(input, 'residualCm', 0) }
              : {}),
          },
        );
        if (!established.ok) {
          return {
            state,
            code: established.code,
            data: { paddockId: id, reason: established.reason },
          };
        }
        return {
          state: {
            ...established.state,
            programsState: {
              applications: established.state.programsState?.applications ?? [],
              funds: {
                ...(established.state.programsState?.funds ?? {}),
                paddock_seq: sequence,
              },
            },
          },
          code: 'OK',
          data: {
            paddockId: id,
            acres,
            requestedForageKgHa,
            forageKgHa,
            forageValueCentsPerKg,
            forageSourceFieldIds: source?.fields.map((field) => field.id) ?? [],
            transferredForageKg: Math.round(transferredKg * 100) / 100,
            restDays: PADDOCK_REST_DAYS_REQUIRED,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      },
    },
  },
  {
    order: 81.76,
    tool: {
      name: 'remove_paddock',
      domain: 'livestock',
      action: 'remove_paddock',
      phase: 'M/A/E',
      description:
        'Release an empty paddock so the 64-paddock cap has a recovery path; refuses PRECONDITION_FAILED while a herd is bound.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          paddockId: { type: 'string' },
          paddock_id: { type: 'string' },
        },
      },
      invoke: (state, args) => invokeRemovePaddock(state, args),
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
        'Graze the paddock the herd currently stands in for 1-7 days; gates on fence, water and rest, depletes forage and reports overgrazing.',
      invoke: (state, args, context) =>
        invokeGrazePaddock(state, args, context),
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
