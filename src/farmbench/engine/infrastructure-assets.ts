/** Ditch, culvert, lane and field-entrance asset inventory and failure lifecycle. */

import { uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { FLOWER_SALE_UNIT, isFlowerLot } from './flower-contract.ts';
import {
  applyInfrastructureServiceDerates,
  condition,
  DRAINAGE_ASSET_KINDS,
  drainageAssetServiceFactor,
  INFRASTRUCTURE_SERVICE_DERATES,
  type InfrastructureFieldGate,
  infrastructureAssetNavCents,
  infrastructureDueDay,
  infrastructureFailureCode,
  infrastructureFieldGate,
  infrastructureKindFactor,
  infrastructureOverdueDays,
  infrastructureRegistrationCostCents,
  infrastructureServiceFactor,
  STRUCTURE_FAILED_CONDITION_PCT,
} from './infrastructure-service.ts';

export type { InfrastructureFieldGate };
export {
  applyInfrastructureServiceDerates,
  DRAINAGE_ASSET_KINDS,
  drainageAssetServiceFactor,
  INFRASTRUCTURE_SERVICE_DERATES,
  infrastructureAssetNavCents,
  infrastructureDueDay,
  infrastructureFailureCode,
  infrastructureFieldGate,
  infrastructureKindFactor,
  infrastructureOverdueDays,
  infrastructureRegistrationCostCents,
  infrastructureServiceFactor,
  STRUCTURE_FAILED_CONDITION_PCT,
};

import {
  accountBalanceCents,
  FLOWER_COOLER_OPERATING_MEMO_PREFIX,
  postLedgerEntry,
} from './ledger.ts';
import {
  applyStructureConditionWrite,
  assetFullConditionValueCents,
  withRecomputedResale,
} from './machinery.ts';
import type { StructureState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { hailSwathIntensity } from './weather.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly infrastructure?: InfrastructureState;
    readonly successionTransfer?: SuccessionTransferState;
  }
  interface ExtendedFarmSystems {
    readonly succession?: SuccessionTransferState;
  }
}

declare module './state/land-state.ts' {
  interface MachineState {
    readonly floodSafe?: boolean;
    readonly floodProtectedThroughDay?: number;
    readonly floodProtectedYearIndex?: number;
    readonly lastFloodDamageYearIndex?: number;
    readonly lastFloodDamageEventId?: string;
  }
}

declare module './state/storage-state.ts' {
  interface StructureState {
    readonly coldStore?: boolean;
    readonly lastConstructMachineId?: string;
    readonly lastConstructWorkOrderId?: string;
    readonly constructYearIndex?: number;
    readonly constructDay?: number;
    readonly constructReady?: boolean;
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    /** Failed asset ids behind a kind-specific infrastructure notice. */
    readonly failedAssetIds?: readonly string[];
    /** Repair tool that resolves a failed-asset notice. */
    readonly enablingTool?: string;
  }
}

/** Default condition restored by a completed loader construct work order. */
export const CONSTRUCT_CONDITION_GAIN_PCT = 10;

/** Event ids whose severity is applied to exposed structures. */
export const STRUCTURE_DAMAGE_EVENT_IDS = [
  'fire',
  'hail',
  'derecho',
  'blizzard',
  'winter_storm',
] as const;

/** Maximum structure condition lost in one weather event. */
const MAX_STORM_STRUCTURE_DAMAGE_PCT = 40;

/** Maximum condition lost by an unprotected asset on an overdue flood night. */
const MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15;

export const COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5;
export const COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5;

/**
 * Provisional stocking density (sq_ft per head) used to bound caller-created
 * housing by the barn's published floor area (estimate/low).
 * Purpose: a caller must not stock more head than the barn can physically hold.
 * Owner: infrastructure/housing seam. Sync: `create_housing` is the only
 * writer; the sq_ft figure always comes from `state.structures`.
 */
export const HOUSING_SQ_FT_PER_HEAD = 20;

/**
 * Provisional lay-up footprint (sq_ft per implement) for a covered shed
 * (estimate/low). Purpose: lay-up must consume real shed capacity. Owner:
 * infrastructure/fixed-asset domain. Sync: read by `lay_up_machine`; the shed
 * floor area always comes from `state.structures`, never from the caller.
 */
export const SHED_SQ_FT_PER_IMPLEMENT = 200;

/**
 * Provisional sandbag cost charged when protection is requested without an
 * active or forecast flood (estimate/low). Purpose: protection must have a
 * published price rather than being a free permanent flag. Owner:
 * infrastructure/fixed-asset domain. Sync: the flood tool posts this exact
 * amount once per call; the ledger remains the only cash authority.
 */
export const SANDBAGGING_COST_CENTS = 25_000;

// @lat: [[land-water#Farm utilities]]
/** Asset kinds tracked by the infrastructure inventory. */
export const INFRASTRUCTURE_ASSET_KINDS = [
  'ditch',
  'culvert',
  'lane',
  'field_entrance',
  'fence',
  'gate',
  'barn',
  'silo',
  'grain_bin',
  'well',
  'pump',
  'generator',
  'flower_cooler',
] as const;
/** Named infrastructure asset kind variant used across infrastructure state. */
export type InfrastructureAssetKind =
  (typeof INFRASTRUCTURE_ASSET_KINDS)[number];

/** One durable field-access or water-control asset. */
export interface InfrastructureAssetState {
  readonly id: string;
  readonly kind: InfrastructureAssetKind;
  readonly fieldId?: string;
  readonly conditionPct: number;
  readonly dueDay: number;
  readonly repairCostCents: number;
  /** Registration year is the overdue baseline until the first inspection. */
  readonly registeredYearIndex?: number;
  readonly lastInspectedYearIndex?: number;
  readonly lastInspectedDay?: number;
  readonly failed?: boolean;
  readonly failedYearIndex?: number;
  readonly failedDay?: number;
  /** Idempotency stamp for a construct work order that restored this asset. */
  readonly lastConstructWorkOrderId?: string;
  readonly lastConstructMachineId?: string;
  /** Per-event weather stamps; one event cannot charge the same asset twice. */
  readonly lastStormDamageEventId?: string;
  readonly stormDamagePct?: number;
  readonly lastFloodDamageEventId?: string;
  readonly lastFloodDamageYearIndex?: number;
  readonly floodProtected?: boolean;
  readonly floodProtectedThroughDay?: number;
  readonly floodProtectedYearIndex?: number;
  readonly lastDueNoticeYearIndex?: number;
}

/** Bounded infrastructure inventory. */
export interface InfrastructureState {
  readonly assets: readonly InfrastructureAssetState[];
}

/** Maximum tracked infrastructure assets per farm. */
export const MAX_INFRASTRUCTURE_ASSETS = 100;

function withoutDueNoticeStamp(
  asset: InfrastructureAssetState,
): InfrastructureAssetState {
  if (asset.lastDueNoticeYearIndex === undefined) return asset;
  const { lastDueNoticeYearIndex: _stamp, ...rest } = asset;
  void _stamp;
  return rest;
}

/** Ownership transfer record for deeper succession. */
export interface SuccessionTransferState {
  readonly successorId: string;
  readonly planKind: 'retirement' | 'illness' | 'death';
  readonly transferredParcelIds: readonly string[];
  readonly transferredObligationIds?: readonly string[];
  readonly transferredLeaseIds?: readonly string[];
  readonly yearIndex: number;
  readonly day: number;
  readonly estateCostCents: number;
}

/**
 * Published build specification for a fixed farm structure. Purpose: building
 * a replacement barn or shed must price from a state-owned table, never from
 * a caller's economics. Owner: infrastructure/fixed-asset domain. Sync: ids and
 * floor area match `engine/scenario.ts#STRUCTURES`; provisional estimates are
 * marked `estimate/low` pending calibration (M2-14/M2-20).
 */
export interface StructureBuildSpec {
  readonly id: 'barn' | 'machine_shed';
  readonly sqFt: number;
  readonly costCents: number;
  readonly ownerHours: number;
  readonly fullResaleValueCents: number;
  readonly provenance: {
    readonly source: 'estimate';
    readonly confidence: 'low';
  };
}

/** Closed catalog of buildable fixed structures. */
export const STRUCTURE_BUILD_SPECS: Readonly<
  Record<string, StructureBuildSpec>
> = {
  barn: {
    id: 'barn',
    sqFt: 2_000,
    costCents: 2_000_000,
    ownerHours: 40,
    fullResaleValueCents: 2_500_000,
    provenance: { source: 'estimate', confidence: 'low' },
  },
  machine_shed: {
    id: 'machine_shed',
    sqFt: 3_000,
    costCents: 1_600_000,
    ownerHours: 32,
    fullResaleValueCents: 2_000_000,
    provenance: { source: 'estimate', confidence: 'low' },
  },
};

export const FLOWER_COOLER_CAPITAL_CENTS = 400_000;

export const FLOWER_COOLER_BUILD_SPEC = {
  id: 'flower_cooler',
  name: 'Flower cooler',
  assetId: 'flower_cooler_asset',
  capacityBunches: 2_400,
  costCents: FLOWER_COOLER_CAPITAL_CENTS,
  ownerHours: 24,
  fullResaleValueCents: 500_000,
  holdingTempC: 3.5,
  holdingRhPct: 92.5,
} as const;

export const COOLER_FULL_CODE = 'COOLER_FULL';
export const COOLING_REQUIRED_CODE = 'COOLING_REQUIRED';

export const FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY = 900;
export const FLOWER_COOLER_BASE_HANDLING_CENTS_PER_DAY = 200;

export function flowerCoolerStructures(
  state: FarmState,
): readonly StructureState[] {
  return state.structures.filter(
    (structure) =>
      structure.capacityUnit === FLOWER_SALE_UNIT &&
      Number.isFinite(structure.bunchCapacity) &&
      (structure.bunchCapacity ?? 0) > 0,
  );
}

export function flowerCoolerLoadBunches(
  state: FarmState,
  structureId: string,
): number {
  return state.inventory.reduce(
    (total, lot) =>
      total +
      (lot.storageStructureId === structureId &&
      lot.unit === FLOWER_SALE_UNIT &&
      isFlowerLot(lot)
        ? Math.max(0, lot.quantity)
        : 0),
    0,
  );
}

export type FlowerCoolingGate =
  | {
      readonly ok: true;
      readonly structureId: string;
      readonly capacityBunches: number;
      readonly holdingTempC: number;
      readonly holdingRhPct: number;
    }
  | {
      readonly ok: false;
      readonly code: typeof COOLING_REQUIRED_CODE;
      readonly data: {
        readonly reason: string;
        readonly enablingTool: string;
        readonly structureId?: string;
      };
    };

export function flowerCoolingGate(
  state: FarmState,
  structureId?: string,
): FlowerCoolingGate {
  const coolers = flowerCoolerStructures(state);
  const structure =
    structureId === undefined
      ? coolers[0]
      : coolers.find((candidate) => candidate.id === structureId);
  if (structure === undefined) {
    return {
      ok: false,
      code: COOLING_REQUIRED_CODE,
      data: {
        reason: 'no flower cooler is available',
        enablingTool: 'hold_flowers',
      },
    };
  }
  const assetId = structure.infrastructureAssetId ?? structure.id;
  const asset = (state.extendedSystems?.infrastructure?.assets ?? []).find(
    (candidate) => candidate.id === assetId,
  );
  if (
    asset?.failed === true ||
    structure.condition <= STRUCTURE_FAILED_CONDITION_PCT
  ) {
    return {
      ok: false,
      code: COOLING_REQUIRED_CODE,
      data: {
        reason: 'flower cooler is not serviceable',
        structureId: structure.id,
        enablingTool: 'hold_flowers',
      },
    };
  }
  return {
    ok: true,
    structureId: structure.id,
    capacityBunches: structure.bunchCapacity ?? structure.capacity,
    holdingTempC:
      structure.holdingTempC ?? FLOWER_COOLER_BUILD_SPEC.holdingTempC,
    holdingRhPct:
      structure.holdingRhPct ?? FLOWER_COOLER_BUILD_SPEC.holdingRhPct,
  };
}

export type FlowerCoolerCapacityGate =
  | {
      readonly ok: true;
      readonly structureId: string;
      readonly capacityBunches: number;
      readonly heldBunches: number;
      readonly remainingBunches: number;
      readonly acceptedBunches: number;
    }
  | {
      readonly ok: false;
      readonly code: typeof COOLER_FULL_CODE | typeof COOLING_REQUIRED_CODE;
      readonly data: {
        readonly reason: string;
        readonly enablingTool: string;
        readonly structureId?: string;
        readonly requestedBunches: number;
        readonly capacityBunches?: number;
        readonly heldBunches?: number;
        readonly remainingBunches?: number;
      };
    };

export function flowerCoolerCapacityGate(
  state: FarmState,
  requestedBunches: number,
  structureId?: string,
): FlowerCoolerCapacityGate {
  const cooling = flowerCoolingGate(state, structureId);
  if (!cooling.ok) {
    return {
      ok: false,
      code: cooling.code,
      data: { ...cooling.data, requestedBunches },
    };
  }
  const heldBunches = flowerCoolerLoadBunches(state, cooling.structureId);
  const remainingBunches = Math.max(0, cooling.capacityBunches - heldBunches);
  if (
    !Number.isSafeInteger(requestedBunches) ||
    requestedBunches <= 0 ||
    requestedBunches > remainingBunches
  ) {
    return {
      ok: false,
      code: COOLER_FULL_CODE,
      data: {
        reason: 'flower cooler has insufficient remaining bunch capacity',
        enablingTool: 'sell_product',
        structureId: cooling.structureId,
        requestedBunches,
        capacityBunches: cooling.capacityBunches,
        heldBunches,
        remainingBunches,
      },
    };
  }
  return {
    ok: true,
    structureId: cooling.structureId,
    capacityBunches: cooling.capacityBunches,
    heldBunches,
    remainingBunches,
    acceptedBunches: requestedBunches,
  };
}

export function buildFlowerCoolerStructure(
  state: FarmState,
  input: { readonly id?: string; readonly clock: SimClock },
): FarmState {
  const id = input.id ?? FLOWER_COOLER_BUILD_SPEC.id;
  const assetId = `${id}_asset`;
  if (
    state.structures.some((structure) => structure.id === id) ||
    (state.extendedSystems?.infrastructure?.assets ?? []).some(
      (asset) => asset.id === assetId,
    )
  ) {
    throw new RangeError(`duplicate structure ${id}`);
  }
  const ledger = postLedgerEntry(
    state.ledger,
    input.clock,
    `Build flower cooler ${id}`,
    [
      {
        accountId: 'structures',
        direction: 'debit',
        amountCents: FLOWER_COOLER_BUILD_SPEC.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: FLOWER_COOLER_BUILD_SPEC.costCents,
      },
    ],
  );
  const funded: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const withAsset = addInfrastructureAsset(funded, {
    id: assetId,
    kind: 'flower_cooler',
    conditionPct: 100,
    repairCostCents: Math.round(FLOWER_COOLER_BUILD_SPEC.costCents * 0.15),
  });
  return {
    ...withAsset,
    structures: [
      ...withAsset.structures,
      {
        id,
        name: FLOWER_COOLER_BUILD_SPEC.name,
        capacity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
        capacityUnit: FLOWER_SALE_UNIT,
        condition: 100,
        resaleValueCents: FLOWER_COOLER_BUILD_SPEC.fullResaleValueCents,
        fullResaleValueCents: FLOWER_COOLER_BUILD_SPEC.fullResaleValueCents,
        bunchCapacity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
        holdingTempC: FLOWER_COOLER_BUILD_SPEC.holdingTempC,
        holdingRhPct: FLOWER_COOLER_BUILD_SPEC.holdingRhPct,
        infrastructureAssetId: assetId,
      },
    ],
  };
}

export function flowerCoolerOperatingCostCents(structure: StructureState): {
  readonly energyCents: number;
  readonly handlingCents: number;
  readonly totalCents: number;
} {
  const temperatureC =
    structure.holdingTempC ?? FLOWER_COOLER_BUILD_SPEC.holdingTempC;
  const relativeHumidityPct =
    structure.holdingRhPct ?? FLOWER_COOLER_BUILD_SPEC.holdingRhPct;
  const temperatureLoad = Math.min(
    3,
    Math.max(0.5, 1 + (10 - temperatureC) * 0.1),
  );
  const humidityLoad = Math.min(
    2,
    Math.max(0.5, 1 + (relativeHumidityPct - 80) / 100),
  );
  const energyCents = Math.max(
    1,
    Math.round(FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY * temperatureLoad),
  );
  const handlingCents = Math.max(
    1,
    Math.round(FLOWER_COOLER_BASE_HANDLING_CENTS_PER_DAY * humidityLoad),
  );
  return {
    energyCents,
    handlingCents,
    totalCents: energyCents + handlingCents,
  };
}

function flowerCoolerOperatingOnceKey(
  structureId: string,
  clock: SimClock,
): string {
  return `flower-cooler-operating:${structureId}:${clock.yearIndex}:${clock.day}`;
}

export function postFlowerCoolerOperatingCost(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let ledger = state.ledger;
  for (const structure of flowerCoolerStructures(state)) {
    const onceKey = flowerCoolerOperatingOnceKey(structure.id, clock);
    if (ledger.postings.some((posting) => posting.onceKey === onceKey)) {
      continue;
    }
    const cost = flowerCoolerOperatingCostCents(structure);
    ledger = postLedgerEntry(
      ledger,
      clock,
      `${FLOWER_COOLER_OPERATING_MEMO_PREFIX}${structure.id} energy/handling ${clock.yearIndex}/${clock.day}`,
      [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: cost.energyCents,
        },
        {
          accountId: 'storage',
          direction: 'debit',
          amountCents: cost.handlingCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: cost.totalCents,
        },
      ],
      onceKey,
    );
  }
  if (ledger === state.ledger) return state;
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Adds one infrastructure asset to state. */
export function addInfrastructureAsset(
  state: FarmState,
  input: {
    readonly id: string;
    readonly kind: InfrastructureAssetKind;
    readonly fieldId?: string;
    readonly conditionPct: number;
    readonly dueDay?: number;
    readonly repairCostCents: number;
  },
): FarmState {
  if (!INFRASTRUCTURE_ASSET_KINDS.includes(input.kind)) {
    throw new RangeError(`unknown infrastructure kind ${String(input.kind)}`);
  }
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  if (assets.some((asset) => asset.id === input.id)) {
    throw new RangeError(`duplicate infrastructure asset ${input.id}`);
  }
  if (
    !Number.isSafeInteger(input.repairCostCents) ||
    input.repairCostCents < 0
  ) {
    throw new RangeError('repair cost must be non-negative whole cents');
  }
  const asset: InfrastructureAssetState = {
    id: input.id,
    kind: input.kind,
    conditionPct: condition(input.conditionPct),
    dueDay: input.dueDay ?? infrastructureDueDay(input.kind),
    repairCostCents: input.repairCostCents,
    registeredYearIndex: state.clock.yearIndex,
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
  };
  return applyInfrastructureServiceDerates({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: { assets: [...assets, asset] },
    },
  });
}

/** Appends one built fixed structure and posts its single capital entry. */
export function buildFixedStructure(
  state: FarmState,
  input: {
    readonly id: string;
    readonly name: string;
    readonly sqFt: number;
    readonly costCents: number;
    readonly fullResaleValueCents: number;
    readonly clock: SimClock;
  },
): FarmState {
  if (state.structures.some((structure) => structure.id === input.id)) {
    throw new RangeError(`duplicate structure ${input.id}`);
  }
  const ledger = postLedgerEntry(
    state.ledger,
    input.clock,
    `Build structure ${input.id}`,
    [
      {
        accountId: 'structures',
        direction: 'debit',
        amountCents: input.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: input.costCents,
      },
    ],
  );
  return {
    ...state,
    structures: [
      ...state.structures,
      {
        id: input.id,
        name: input.name,
        capacity: input.sqFt,
        capacityUnit: 'sq_ft',
        condition: 100,
        resaleValueCents: input.fullResaleValueCents,
        fullResaleValueCents: input.fullResaleValueCents,
      },
    ],
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Appends a bushel-capacity hopper bin and its linked `grain_bin` asset with a
 * single capital posting. Purpose: bin acquisition must create both the stored
 * structure and the failure-tracked asset in one paid, idempotence-safe write;
 * owner: infrastructure; sync: the structure's `infrastructureAssetId` is the
 * same link used by `failedStorageSpoilageFactor` and repairs.
 */
export function buildGrainBinStructure(
  state: FarmState,
  input: {
    readonly id: string;
    readonly name: string;
    readonly capacityBu: number;
    readonly costCents: number;
    readonly fullResaleValueCents: number;
    readonly assetId: string;
    readonly clock: SimClock;
  },
): FarmState {
  if (state.structures.some((structure) => structure.id === input.id)) {
    throw new RangeError(`duplicate structure ${input.id}`);
  }
  const ledger = postLedgerEntry(
    state.ledger,
    input.clock,
    `Build grain bin ${input.id}`,
    [
      {
        accountId: 'structures',
        direction: 'debit' as const,
        amountCents: input.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit' as const,
        amountCents: input.costCents,
      },
    ],
  );
  const funded: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const withAsset = addInfrastructureAsset(funded, {
    id: input.assetId,
    kind: 'grain_bin',
    conditionPct: 100,
    repairCostCents: Math.max(1, Math.round(input.costCents * 0.15)),
  });
  return {
    ...withAsset,
    structures: [
      ...withAsset.structures,
      {
        id: input.id,
        name: input.name,
        capacity: input.capacityBu,
        capacityUnit: 'bu',
        condition: 100,
        resaleValueCents: input.fullResaleValueCents,
        fullResaleValueCents: input.fullResaleValueCents,
        infrastructureAssetId: input.assetId,
      },
    ],
  };
}

/** Inspects one asset and rolls a condition/overdue driven failure. */
export function inspectInfrastructureAsset(
  state: FarmState,
  assetId: string,
  seed: string,
): {
  readonly state: FarmState;
  readonly asset: InfrastructureAssetState;
  readonly failed: boolean;
} {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const index = assets.findIndex((asset) => asset.id === assetId);
  const existing = assets[index];
  if (existing === undefined) throw new RangeError(`unknown asset ${assetId}`);
  const overdue = infrastructureOverdueDays(state, existing);
  const risk = Math.min(
    0.95,
    ((100 - existing.conditionPct) / 100) * 0.3 + overdue * 0.002,
  );
  const draw = uniform(
    seed,
    'machinery',
    state.clock.day,
    `infrastructure:${assetId}`,
    0,
  );
  const failed = draw < risk;
  const asset: InfrastructureAssetState = {
    ...withoutDueNoticeStamp(existing),
    lastInspectedYearIndex: state.clock.yearIndex,
    lastInspectedDay: state.clock.day,
    ...(failed
      ? {
          failed: true,
          failedYearIndex: state.clock.yearIndex,
          failedDay: state.clock.day,
        }
      : {}),
  };
  const updated = [...assets];
  updated[index] = asset;
  return {
    state: applyInfrastructureServiceDerates({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: { assets: updated },
      },
    }),
    asset,
    failed,
  };
}

/**
 * Clears the failed stamp of the asset linked to a restored storage structure.
 * Purpose: a full `repair_structure` must also restore the bin's failure state;
 * owner: infrastructure; sync: uses the same structure-to-asset link as
 * `failedStorageSpoilageFactor` and posts no second repair charge because the
 * structure repair already settled cash.
 */
export function clearLinkedStorageFailure(
  state: FarmState,
  structure: FarmState['structures'][number],
  clock: SimClock,
): FarmState {
  const assetId = structure.infrastructureAssetId ?? structure.id;
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const index = assets.findIndex((asset) => asset.id === assetId);
  const existing = assets[index];
  if (existing === undefined || existing.failed !== true) return state;
  const updated = [...assets];
  updated[index] = {
    ...withoutDueNoticeStamp(existing),
    failed: false,
    conditionPct: 100,
    lastInspectedYearIndex: clock.yearIndex,
    lastInspectedDay: clock.day,
  };
  return applyInfrastructureServiceDerates({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: { assets: updated },
    },
  });
}

/** Repairs one asset, restoring condition and clearing its failed flag. */
export function repairInfrastructureAsset(
  state: FarmState,
  assetId: string,
  clock: SimClock,
  workOrderId?: string,
  machineId?: string,
): FarmState {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const index = assets.findIndex((asset) => asset.id === assetId);
  const existing = assets[index];
  if (existing === undefined) throw new RangeError(`unknown asset ${assetId}`);
  if (existing.failed !== true && existing.conditionPct >= 100) return state;
  const asset: InfrastructureAssetState = {
    ...withoutDueNoticeStamp(existing),
    conditionPct: 100,
    failed: false,
    lastInspectedYearIndex: clock.yearIndex,
    lastInspectedDay: clock.day,
    ...(workOrderId === undefined
      ? {}
      : { lastConstructWorkOrderId: workOrderId }),
    ...(machineId === undefined ? {} : { lastConstructMachineId: machineId }),
  };
  const updated = [...assets];
  updated[index] = asset;
  const ledger =
    existing.repairCostCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Infrastructure repair ${assetId}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: existing.repairCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: existing.repairCostCents,
            },
          ],
        )
      : state.ledger;
  return applyInfrastructureServiceDerates({
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: { assets: updated },
    },
  });
}

/**
 * Applies one completed construct work order to an infrastructure asset.
 * Purpose: a non-structure asset has no `state.structures` row, so it needs a
 * construction write of its own; owner: infrastructure. Sync: the condition
 * gain is the published `CONSTRUCT_CONDITION_GAIN_PCT`, no cash is posted here
 * (the work order already settled its costs), and a work-order id can only ever
 * restore one asset once.
 */
export function applyInfrastructureConstruction(
  state: FarmState,
  input: {
    readonly assetId: string;
    readonly workOrderId: string;
    readonly machineId?: string;
    readonly clock: SimClock;
  },
): {
  readonly state: FarmState;
  readonly applied: boolean;
  readonly conditionGainApplied: number;
  readonly conditionPct: number;
} {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const index = assets.findIndex((asset) => asset.id === input.assetId);
  const existing = assets[index];
  if (
    existing === undefined ||
    existing.lastConstructWorkOrderId === input.workOrderId ||
    existing.conditionPct >= 100
  ) {
    return {
      state,
      applied: false,
      conditionGainApplied: 0,
      conditionPct: existing?.conditionPct ?? 0,
    };
  }
  const conditionPct = Math.min(
    100,
    existing.conditionPct + CONSTRUCT_CONDITION_GAIN_PCT,
  );
  const restored =
    conditionPct > STRUCTURE_FAILED_CONDITION_PCT ? false : existing.failed;
  const {
    failed: _failed,
    failedYearIndex: _year,
    failedDay: _day,
    ...rest
  } = existing;
  void _failed;
  void _year;
  void _day;
  const updated = [...assets];
  updated[index] = {
    ...rest,
    conditionPct,
    ...(restored === true
      ? {
          failed: true,
          failedYearIndex: input.clock.yearIndex,
          failedDay: input.clock.day,
        }
      : {}),
    lastConstructWorkOrderId: input.workOrderId,
    ...(input.machineId === undefined
      ? {}
      : { lastConstructMachineId: input.machineId }),
  };
  return {
    state: applyInfrastructureServiceDerates({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: { assets: updated },
      },
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-INFRASTRUCTURE-CONSTRUCTED-${input.clock.yearIndex}-${input.clock.day}-${input.workOrderId}`,
            state.notices,
          ),
          day: input.clock.day,
          yearIndex: input.clock.yearIndex,
          phase: input.clock.phase,
          code: 'INFRASTRUCTURE_CONSTRUCTED',
          message: `${input.workOrderId} restored ${input.assetId} to ${conditionPct}%`,
        },
      ],
    }),
    applied: true,
    conditionGainApplied: conditionPct - existing.conditionPct,
    conditionPct,
  };
}

/** True when a failed asset blocks field work on the given field. */
/** Number of failed assets of a kind; drives consumer-side penalties. */
export function failedInfrastructureCount(
  state: FarmState,
  kind: InfrastructureAssetKind,
): number {
  return (state.extendedSystems?.infrastructure?.assets ?? []).filter(
    (asset) => asset.failed === true && asset.kind === kind,
  ).length;
}

/** Capacity lost per failed barn, in head. */
export const FAILED_BARN_CAPACITY_LOSS_HEAD = 20;

/**
 * Counts barn/shed structures whose condition has fallen to the failure
 * threshold. Purpose: the opening barn is a `state.structures` entry, never an
 * infrastructure asset, so storm damage must remove its housing service too.
 * Owner: infrastructure/fixed-asset domain. Sync: `invokeMoveHerd` adds this to
 * the infrastructure-asset count with `Math.max` so one physical barn is never
 * charged twice across the two seams.
 */
export function barnCapacityLossHead(state: FarmState): number {
  return state.structures.filter(
    (structure) =>
      (structure.id === 'barn' || structure.id === 'machine_shed') &&
      structure.condition <= STRUCTURE_FAILED_CONDITION_PCT,
  ).length;
}

/** True when a fixed structure still provides its advertised service. */
export function structureProvidesService(structure: {
  readonly condition: number;
}): boolean {
  return structure.condition > STRUCTURE_FAILED_CONDITION_PCT;
}

/** Spoilage multiplier added per failed grain bin or silo. */
export const FAILED_BIN_SPOILAGE_STEP = 0.25;

export function flowerCoolerSpoilageFactor(structure: StructureState): number {
  return structure.condition <= STRUCTURE_FAILED_CONDITION_PCT
    ? Math.min(2, 1 + FAILED_BIN_SPOILAGE_STEP)
    : 1;
}

/**
 * Extra spoilage from failed storage assets, capped at 2x. Purpose: Night
 * shrink prices the bin a lot actually occupies; pass a structure id to scope
 * the penalty to that structure's linked `grain_bin`/`silo` asset. Owner:
 * infrastructure; Sync: the no-argument form keeps the legacy global count for
 * callers that price whole-farm exposure, and an unlinked structure prices 1.
 */
export function failedStorageSpoilageFactor(
  state: FarmState,
  structureId?: string,
): number {
  if (structureId !== undefined) {
    const structure = state.structures.find((item) => item.id === structureId);
    if (
      structure !== undefined &&
      structure.capacityUnit === FLOWER_SALE_UNIT &&
      (structure.bunchCapacity ?? 0) > 0
    ) {
      return flowerCoolerSpoilageFactor(structure);
    }
    const assetId = structure?.infrastructureAssetId ?? structureId;
    const asset = (state.extendedSystems?.infrastructure?.assets ?? []).find(
      (candidate) => candidate.id === assetId,
    );
    const failed =
      asset?.failed === true &&
      (asset.kind === 'grain_bin' ||
        asset.kind === 'silo' ||
        asset.kind === 'flower_cooler');
    return failed ? Math.min(2, 1 + FAILED_BIN_SPOILAGE_STEP) : 1;
  }
  const failed =
    failedInfrastructureCount(state, 'grain_bin') +
    failedInfrastructureCount(state, 'silo');
  return Math.min(2, 1 + failed * FAILED_BIN_SPOILAGE_STEP);
}

/** Failed asset kinds that block work on a field. */
export function failedInfrastructureKinds(
  state: FarmState,
  fieldId: string,
): readonly InfrastructureAssetKind[] {
  return (state.extendedSystems?.infrastructure?.assets ?? [])
    .filter(
      (asset) =>
        asset.failed === true &&
        (asset.fieldId === fieldId || asset.fieldId === undefined),
    )
    .map((asset) => asset.kind);
}

export function infrastructureBlocksField(
  state: FarmState,
  fieldId: string,
): boolean {
  return (state.extendedSystems?.infrastructure?.assets ?? []).some(
    (asset) =>
      asset.failed === true &&
      (asset.fieldId === fieldId || asset.fieldId === undefined),
  );
}

/**
 * Applies a calibrated weather/event severity to the structures exposed by an
 * event. Condition and resale value both fall, so damage is consequential in
 * NAV without a second pricing path; the storm record is readable downstream.
 */
export function applyStructureWeatherDamage(
  state: FarmState,
  input: {
    readonly eventId: string;
    readonly severity: number;
    readonly fieldId?: string;
    readonly structureIds?: readonly string[];
    /** Infrastructure asset ids exposed by the event; no id means no asset damage. */
    readonly assetIds?: readonly string[];
    readonly clock: SimClock;
    readonly seed?: string;
  },
): {
  readonly state: FarmState;
  readonly damagedIds: readonly string[];
  readonly writeDownCents: number;
  readonly damagedAssetIds: readonly string[];
} {
  const severity = Math.max(0, Math.min(1, input.severity));
  if (severity <= 0) {
    return { state, damagedIds: [], writeDownCents: 0, damagedAssetIds: [] };
  }
  const damagePct = Math.round(
    Math.min(
      MAX_STORM_STRUCTURE_DAMAGE_PCT,
      severity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
    ),
  );
  const targets = new Set(input.structureIds ?? []);
  const damagedIds: string[] = [];
  let writeDownCents = 0;
  const structures = state.structures.map((structure) => {
    if (targets.size > 0 && !targets.has(structure.id)) return structure;
    if (
      targets.size === 0 &&
      input.fieldId !== undefined &&
      !structure.id.includes(input.fieldId) &&
      !structure.name.includes(input.fieldId)
    ) {
      return structure;
    }
    const condition = Math.max(0, structure.condition - damagePct);
    const written = applyStructureConditionWrite(structure, condition);
    writeDownCents += Math.max(
      0,
      structure.resaleValueCents - written.resaleValueCents,
    );
    damagedIds.push(structure.id);
    return {
      ...written,
      stormDamagePct: damagePct,
      lastStormDamageDay: input.clock.day,
      cause: input.eventId,
      floodProtected: false,
    };
  });
  const assetTargets = new Set(input.assetIds ?? []);
  const assets = state.extendedSystems?.infrastructure?.assets;
  const damagedAssetIds: string[] = [];
  const stormedAssets = assets?.map((asset) => {
    if (input.assetIds === undefined) {
      if (
        input.fieldId === undefined ||
        (asset.fieldId !== undefined && asset.fieldId !== input.fieldId)
      ) {
        return asset;
      }
    } else if (!assetTargets.has(asset.id)) {
      return asset;
    }
    if (asset.lastStormDamageEventId === input.eventId) return asset;
    const localSeverity =
      input.eventId === 'hail' &&
      asset.fieldId !== undefined &&
      input.seed !== undefined
        ? severity *
          hailSwathIntensity({
            seed: input.seed,
            day: input.clock.day,
            fieldId: asset.fieldId,
          })
        : severity;
    const assetDamagePct = Math.round(
      Math.min(
        MAX_STORM_STRUCTURE_DAMAGE_PCT,
        localSeverity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
      ),
    );
    const conditionPct = Math.max(0, asset.conditionPct - assetDamagePct);
    if (conditionPct === asset.conditionPct) return asset;
    damagedAssetIds.push(asset.id);
    return {
      ...asset,
      conditionPct,
      stormDamagePct: assetDamagePct,
      lastStormDamageEventId: input.eventId,
    };
  });
  if (damagedIds.length === 0 && damagedAssetIds.length === 0) {
    return { state, damagedIds, writeDownCents, damagedAssetIds };
  }
  return {
    state: applyInfrastructureServiceDerates({
      ...state,
      structures,
      ...(stormedAssets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: { assets: stormedAssets },
            },
          }),
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-STRUCTURE-DAMAGE-${input.clock.yearIndex}-${input.clock.day}-${input.eventId}`,
            state.notices,
          ),
          day: input.clock.day,
          yearIndex: input.clock.yearIndex,
          phase: input.clock.phase,
          code: 'STRUCTURE_STORM_DAMAGE',
          message: `${input.eventId} damaged ${damagedIds.length} structure(s) and ${damagedAssetIds.length} infrastructure asset(s): ${writeDownCents}c write-down; use repair_structure or repair_infrastructure_asset`,
        },
      ],
    }),
    damagedIds,
    writeDownCents,
    damagedAssetIds,
  };
}

/**
 * Storm damage for uncovered fleet machines (headers included). Structures
 * have `applyStructureWeatherDamage`; an implement left outside a shed must
 * lose condition and NAV too, while a laid-up/protected one is spared. Resale
 * is recomputed through the machinery seam so NAV has one pricing path.
 */
export function applyMachineStormDamage(
  state: FarmState,
  input: {
    readonly eventId: string;
    readonly severity: number;
    readonly clock: SimClock;
    readonly seed?: string;
  },
): FarmState {
  const severity = Math.max(0, Math.min(1, input.severity));
  const damagePct = Math.round(
    Math.min(
      MAX_STORM_STRUCTURE_DAMAGE_PCT,
      severity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
    ),
  );
  if (severity <= 0 || damagePct <= 0) return state;
  const damagedIds: string[] = [];
  let writeDownCents = 0;
  const machines = state.machinery.machines.map((machine) => {
    if (machine.laidUp === true) return machine;
    const condition = Math.max(0, machine.condition - damagePct);
    if (condition === machine.condition) return machine;
    const updated = withRecomputedResale(machine, condition);
    writeDownCents += Math.max(
      0,
      machine.resaleValueCents - updated.resaleValueCents,
    );
    damagedIds.push(machine.machineId);
    return {
      ...updated,
      stormDamagePct: damagePct,
      lastStormDamageDay: input.clock.day,
      cause: input.eventId,
    };
  });
  if (damagedIds.length === 0) return state;
  return {
    ...state,
    machinery: { machines },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-MACHINE-DAMAGE-${input.clock.yearIndex}-${input.clock.day}-${input.eventId}`,
          state.notices,
        ),
        day: input.clock.day,
        yearIndex: input.clock.yearIndex,
        phase: input.clock.phase,
        code: 'MACHINE_STORM_DAMAGE',
        message: `${input.eventId} damaged ${damagedIds.length} machine(s): ${writeDownCents}c write-down; use repair_machine`,
      },
    ],
  };
}

/**
 * Single canonical write for a completed loader construction job. Purpose: a
 * construct work order must leave a durable fixed-asset effect, so this helper
 * restores condition and recomputes resale from the same stable basis weather
 * damage uses. Owner: the infrastructure domain; the machine/order stamp makes
 * the later `repair_structure` call machine-derived. Sync: gains are bounded
 * 0..100, resale never moves below its prior value, and one completion stamps
 * exactly one eligibility record for one structure.
 */
export function applyStructureConstruction(
  state: FarmState,
  input: {
    readonly structureId: string;
    readonly conditionGain: number;
    readonly machineId: string | null;
    readonly workOrderId: string;
    readonly clock: SimClock;
  },
): {
  readonly state: FarmState;
  readonly applied: boolean;
  readonly conditionGainApplied: number;
  readonly resaleUpliftCents: number;
} {
  const index = state.structures.findIndex(
    (structure) => structure.id === input.structureId,
  );
  const structure = state.structures[index];
  if (structure === undefined) {
    return {
      state,
      applied: false,
      conditionGainApplied: 0,
      resaleUpliftCents: 0,
    };
  }
  const gain = Math.max(0, Math.min(100, input.conditionGain));
  if (
    gain <= 0 ||
    structure.condition >= 100 ||
    structure.lastConstructWorkOrderId === input.workOrderId
  ) {
    return {
      state,
      applied: false,
      conditionGainApplied: 0,
      resaleUpliftCents: 0,
    };
  }
  const condition = Math.min(100, structure.condition + gain);
  const basis =
    structure.fullResaleValueCents ??
    (structure.condition > 0
      ? (structure.resaleValueCents * 100) / structure.condition
      : structure.resaleValueCents);
  const resaleValueCents = Math.max(
    structure.resaleValueCents,
    Math.round((basis * condition) / 100),
  );
  const structures = [...state.structures];
  structures[index] = {
    ...structure,
    condition,
    resaleValueCents,
    fullResaleValueCents: basis,
    ...(condition >= 100
      ? { stormDamagePct: 0 }
      : structure.stormDamagePct === undefined
        ? {}
        : { stormDamagePct: structure.stormDamagePct }),
    ...(input.machineId === null
      ? {}
      : { lastConstructMachineId: input.machineId }),
    lastConstructWorkOrderId: input.workOrderId,
    constructYearIndex: input.clock.yearIndex,
    constructDay: input.clock.day,
    constructReady: input.machineId !== null,
  };
  const uplift = resaleValueCents - structure.resaleValueCents;
  const assets = state.extendedSystems?.infrastructure?.assets;
  const clearedAssets = assets?.map((asset) => {
    if (
      asset.failed !== true ||
      (asset.id !== input.structureId && !asset.id.includes(input.structureId))
    ) {
      return asset;
    }
    const {
      failed: _failed,
      failedYearIndex: _year,
      failedDay: _day,
      ...rest
    } = asset;
    return {
      ...rest,
      conditionPct: Math.max(asset.conditionPct, condition),
      failed: false,
    };
  });
  return {
    state: {
      ...state,
      structures,
      ...(clearedAssets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: { assets: clearedAssets },
            },
          }),
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-STRUCTURE-CONSTRUCTED-${input.clock.yearIndex}-${input.clock.day}-${input.workOrderId}`,
            state.notices,
          ),
          day: input.clock.day,
          yearIndex: input.clock.yearIndex,
          phase: input.clock.phase,
          code: 'STRUCTURE_CONSTRUCTED',
          message: `${input.workOrderId} restored ${input.structureId} to ${condition}% (${uplift}c resale uplift)`,
        },
      ],
    },
    applied: true,
    conditionGainApplied: condition - structure.condition,
    resaleUpliftCents: uplift,
  };
}

/**
 * Marks known machines and structures protected against one flood window.
 * Purpose: protection is a bounded mitigation with a price and a horizon, not
 * a free permanent immunity. Owner: infrastructure/fixed-asset domain. Sync:
 * `applyFloodAssetExposure` clears the stamp after one exposure night; the
 * handler validates ids before calling so unknown assets are never stamped.
 */
export function protectAssetsFromFlood(
  state: FarmState,
  assetIds: readonly string[],
  throughDay = state.clock.day,
): {
  readonly state: FarmState;
  readonly protectedMachineIds: readonly string[];
  readonly protectedStructureIds: readonly string[];
  readonly protectedInfrastructureAssetIds: readonly string[];
} {
  const targets = new Set(assetIds);
  const protectedMachineIds: string[] = [];
  const protectedStructureIds: string[] = [];
  const protectedInfrastructureAssetIds: string[] = [];
  const machines = state.machinery.machines.map((machine) => {
    if (!targets.has(machine.machineId) || machine.floodSafe === true)
      return machine;
    protectedMachineIds.push(machine.machineId);
    return {
      ...machine,
      floodSafe: true,
      floodProtectedThroughDay: throughDay,
      floodProtectedYearIndex: state.clock.yearIndex,
    };
  });
  const structures = state.structures.map((structure) => {
    if (!targets.has(structure.id) || structure.floodProtected === true)
      return structure;
    protectedStructureIds.push(structure.id);
    return {
      ...structure,
      floodProtected: true,
      floodProtectedThroughDay: throughDay,
      floodProtectedYearIndex: state.clock.yearIndex,
    };
  });
  const assets = state.extendedSystems?.infrastructure?.assets;
  const protectedAssets = assets?.map((asset) => {
    if (!targets.has(asset.id) || asset.floodProtected === true) return asset;
    protectedInfrastructureAssetIds.push(asset.id);
    return {
      ...asset,
      floodProtected: true,
      floodProtectedThroughDay: throughDay,
      floodProtectedYearIndex: state.clock.yearIndex,
    };
  });
  return {
    state: {
      ...state,
      machinery: { machines },
      structures,
      ...(protectedAssets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: { assets: protectedAssets },
            },
          }),
    },
    protectedMachineIds,
    protectedStructureIds,
    protectedInfrastructureAssetIds,
  };
}

/**
 * Charges one flood event to still-exposed assets. Protection is consumed by
 * that night, and each event id can charge an asset at most once, so the
 * published 15% is a per-event budget rather than a per-night stack.
 */
export function applyFloodAssetExposure(
  state: FarmState,
  clock: SimClock,
  severity = 1,
  eventId = `flood:${clock.yearIndex}`,
): {
  readonly state: FarmState;
  readonly damagedIds: readonly string[];
  readonly coldStoreDamagedIds: readonly string[];
} {
  const coldStoreDamagedIds: string[] = [];
  const damagePct = Math.round(
    Math.min(
      MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
      Math.max(0, severity) * MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
    ),
  );
  if (damagePct <= 0) return { state, damagedIds: [], coldStoreDamagedIds };
  const damagedIds: string[] = [];
  const machines = state.machinery.machines.map((machine) => {
    const wasProtected = machine.floodSafe === true;
    let cleared = machine;
    if (wasProtected) {
      const {
        floodSafe: _safe,
        floodProtectedThroughDay: _through,
        floodProtectedYearIndex: _year,
        ...rest
      } = machine;
      void _safe;
      void _through;
      void _year;
      cleared = rest;
    }
    if (wasProtected || machine.lastFloodDamageEventId === eventId) {
      return cleared;
    }
    damagedIds.push(machine.machineId);
    const condition = Math.max(0, machine.condition - damagePct);
    const basis = assetFullConditionValueCents(machine);
    return {
      ...cleared,
      condition,
      resaleValueCents: Math.round((basis * condition) / 100),
      fullConditionValueCents: basis,
      lastFloodDamageYearIndex: clock.yearIndex,
      lastFloodDamageEventId: eventId,
    };
  });
  const structures = state.structures.map((structure) => {
    const wasProtected = structure.floodProtected === true;
    let cleared = structure;
    if (wasProtected) {
      const {
        floodProtected: _protected,
        floodProtectedThroughDay: _through,
        floodProtectedYearIndex: _year,
        ...rest
      } = structure;
      void _protected;
      void _through;
      void _year;
      cleared = rest;
    }
    const coldStore = structure.coldStore === true;
    const exposurePct = coldStore
      ? Math.max(1, Math.round(damagePct * COLD_STORE_FLOOD_DAMAGE_FACTOR))
      : damagePct;
    const protectedPct =
      wasProtected && coldStore
        ? Math.round(exposurePct * (1 - COLD_STORE_FLOOD_PROTECTION_FACTOR))
        : 0;
    if (wasProtected || structure.lastFloodDamageEventId === eventId) {
      if (protectedPct < 1 || structure.lastFloodDamageEventId === eventId) {
        return cleared;
      }
      damagedIds.push(structure.id);
      coldStoreDamagedIds.push(structure.id);
      return {
        ...applyStructureConditionWrite(
          cleared,
          Math.max(0, structure.condition - protectedPct),
        ),
        stormDamagePct: protectedPct,
        lastStormDamageDay: clock.day,
        cause: 'flood',
        lastFloodDamageYearIndex: clock.yearIndex,
        lastFloodDamageEventId: eventId,
      };
    }
    damagedIds.push(structure.id);
    if (coldStore) coldStoreDamagedIds.push(structure.id);
    const condition = Math.max(0, structure.condition - exposurePct);
    return {
      ...applyStructureConditionWrite(cleared, condition),
      stormDamagePct: exposurePct,
      lastStormDamageDay: clock.day,
      cause: 'flood',
      lastFloodDamageYearIndex: clock.yearIndex,
      lastFloodDamageEventId: eventId,
    };
  });
  const originalAssets = state.extendedSystems?.infrastructure?.assets;
  const assets = originalAssets?.map((asset) => {
    const wasProtected = asset.floodProtected === true;
    let cleared = asset;
    if (wasProtected) {
      const {
        floodProtected: _protected,
        floodProtectedThroughDay: _through,
        floodProtectedYearIndex: _year,
        ...rest
      } = asset;
      void _protected;
      void _through;
      void _year;
      cleared = rest;
    }
    if (wasProtected || asset.lastFloodDamageEventId === eventId) {
      return cleared;
    }
    damagedIds.push(asset.id);
    const conditionPct = Math.max(0, asset.conditionPct - damagePct);
    return {
      ...cleared,
      conditionPct,
      stormDamagePct: damagePct,
      lastStormDamageDay: clock.day,
      cause: 'flood',
      lastFloodDamageYearIndex: clock.yearIndex,
      lastFloodDamageEventId: eventId,
    };
  });
  const changed =
    damagedIds.length > 0 ||
    machines.some(
      (machine, index) => machine !== state.machinery.machines[index],
    ) ||
    structures.some(
      (structure, index) => structure !== state.structures[index],
    ) ||
    assets?.some((asset, index) => asset !== originalAssets?.[index]) === true;
  if (!changed) return { state, damagedIds, coldStoreDamagedIds };
  return {
    state: applyInfrastructureServiceDerates({
      ...state,
      machinery: { machines },
      structures,
      ...(assets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: { assets },
            },
          }),
      ...(damagedIds.length === 0
        ? {}
        : {
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-FLOOD-ASSET-EXPOSURE-${clock.yearIndex}-${clock.day}`,
                  state.notices,
                ),
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: 'FLOOD_ASSET_DAMAGE',
                message: `Flood exposed ${damagedIds.length} unprotected asset(s); use protect_flood_assets before the next night`,
              },
            ],
          }),
    }),
    damagedIds,
    coldStoreDamagedIds,
  };
}

/** Validates infrastructure and succession seams without changing them. */
export function assertInfrastructureState(state: FarmState): void {
  const assets = state.extendedSystems?.infrastructure?.assets;
  if (assets !== undefined) {
    if (!Array.isArray(assets) || assets.length > MAX_INFRASTRUCTURE_ASSETS) {
      throw new TypeError('infrastructure assets must be a bounded array');
    }
    const ids = new Set<string>();
    const fieldIds = new Set(state.fields.map((field) => field.id));
    for (const asset of assets) {
      if (asset.id.length === 0 || ids.has(asset.id)) {
        throw new TypeError(`infrastructure asset ${asset.id} is invalid`);
      }
      ids.add(asset.id);
      if (
        !(INFRASTRUCTURE_ASSET_KINDS as readonly string[]).includes(asset.kind)
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.kind} has unknown kind`,
        );
      }
      if (asset.fieldId !== undefined && !fieldIds.has(asset.fieldId)) {
        throw new TypeError(
          `infrastructure asset ${asset.id} references an unknown field`,
        );
      }
      condition(asset.conditionPct);
      if (
        !Number.isSafeInteger(asset.dueDay) ||
        asset.dueDay < 1 ||
        asset.dueDay > 365
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} due day is invalid`,
        );
      }
      if (
        !Number.isSafeInteger(asset.repairCostCents) ||
        asset.repairCostCents < 0
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} repair cost is invalid`,
        );
      }
      if (
        (asset.lastInspectedYearIndex === undefined) !==
        (asset.lastInspectedDay === undefined)
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} inspection date is incomplete`,
        );
      }
      if (
        asset.failed === true &&
        (asset.failedYearIndex === undefined || asset.failedDay === undefined)
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} failure date is missing`,
        );
      }
    }
  }
  const succession = state.succession;
  const seam = state.extendedSystems?.successionTransfer;
  if (succession === undefined && seam === undefined) return;
  if (succession !== undefined && seam !== undefined && succession !== seam) {
    throw new TypeError('succession seams disagree');
  }
  const transfer = succession ?? seam;
  if (transfer === undefined) return;
  if (transfer.successorId.length === 0) {
    throw new TypeError('succession successor must not be blank');
  }
  if (!['retirement', 'illness', 'death'].includes(transfer.planKind)) {
    throw new TypeError('succession plan kind is invalid');
  }
  if (
    !Number.isSafeInteger(transfer.yearIndex) ||
    transfer.yearIndex < 0 ||
    !Number.isSafeInteger(transfer.day) ||
    transfer.day < 1 ||
    transfer.day > 365
  ) {
    throw new TypeError('succession transfer date is invalid');
  }
  if (
    !Number.isSafeInteger(transfer.estateCostCents) ||
    transfer.estateCostCents < 0
  ) {
    throw new TypeError('succession estate cost is invalid');
  }
  const parcelIds = new Set(
    state.land.parcels.map((parcel) => parcel.parcelId),
  );
  for (const parcelId of transfer.transferredParcelIds) {
    if (!parcelIds.has(parcelId)) {
      throw new TypeError(`succession references unknown parcel ${parcelId}`);
    }
  }
}

/** Emits overdue/failure notices for infrastructure at Night. */
export function advanceInfrastructureNight(
  state: FarmState,
  clock: SimClock,
  seed?: string,
): FarmState {
  const assets = state.extendedSystems?.infrastructure?.assets;
  if (assets === undefined || assets.length === 0) return state;
  const inspected = [...assets];
  if (seed !== undefined && seed.length > 0) {
    for (const [index, asset] of assets.entries()) {
      if (asset.failed === true) continue;
      if (asset.lastInspectedYearIndex === clock.yearIndex) continue;
      if (clock.day < asset.dueDay) continue;
      const overdueDays = infrastructureOverdueDays(state, asset);
      const risk = Math.min(
        0.9,
        ((100 - asset.conditionPct) / 100) * 0.2 + overdueDays * 0.002,
      );
      const draw = uniform(
        seed,
        'machinery',
        clock.day,
        `infrastructure-night:${clock.yearIndex}:${asset.id}`,
        0,
      );
      if (draw < risk) {
        inspected[index] = {
          ...asset,
          failed: true,
          failedYearIndex: clock.yearIndex,
          failedDay: clock.day,
          conditionPct: Math.max(0, asset.conditionPct - 15),
        };
      }
    }
  }
  const dueCandidates = inspected.filter(
    (asset) =>
      asset.failed !== true &&
      asset.lastInspectedYearIndex !== clock.yearIndex &&
      clock.day >= asset.dueDay &&
      asset.lastDueNoticeYearIndex !== clock.yearIndex,
  );
  for (const asset of dueCandidates) {
    const index = inspected.findIndex((item) => item.id === asset.id);
    if (index >= 0) {
      inspected[index] = { ...asset, lastDueNoticeYearIndex: clock.yearIndex };
    }
  }
  const changed = inspected.some((asset, index) => asset !== assets[index]);
  const dueIds = new Set(dueCandidates.map((asset) => asset.id));
  const flagged = inspected.filter(
    (asset) => asset.failed === true || dueIds.has(asset.id),
  );
  if (flagged.length === 0) {
    if (!changed) return state;
    return applyInfrastructureServiceDerates({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: { assets: inspected },
      },
    });
  }
  return applyInfrastructureServiceDerates({
    ...state,
    ...(changed
      ? {
          extendedSystems: {
            ...state.extendedSystems,
            infrastructure: { assets: inspected },
          },
        }
      : {}),
    notices: [
      ...state.notices,
      ...flagged.map((asset, index) => ({
        id: uniqueNoticeId(
          `NOTICE-INFRA-${clock.yearIndex}-${clock.day}-${index}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code:
          asset.failed === true
            ? 'INFRASTRUCTURE_FAILED'
            : 'INFRASTRUCTURE_INSPECTION_DUE',
        message: `${asset.kind} ${asset.id} ${asset.failed === true ? 'failed; use repair_infrastructure_asset' : 'inspection due; use inspect_infrastructure_asset'}`,
        ...(asset.failed === true
          ? {
              failedAssetIds: [asset.id],
              enablingTool: 'repair_infrastructure_asset',
            }
          : { enablingTool: 'inspect_infrastructure_asset' }),
      })),
      ...flagged
        .filter((asset) => asset.failed === true)
        .map((asset, index) => ({
          id: uniqueNoticeId(
            `NOTICE-INFRA-KIND-${clock.yearIndex}-${clock.day}-${index}`,
            state.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: infrastructureFailureCode(asset.kind),
          message: `${asset.kind} ${asset.id} failed; use repair_infrastructure_asset`,
          failedAssetIds: [asset.id],
          enablingTool: 'repair_infrastructure_asset',
        })),
    ],
  });
}
