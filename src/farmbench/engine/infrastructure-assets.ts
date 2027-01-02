/** Ditch, culvert, lane and field-entrance asset inventory and failure lifecycle. */

import { absoluteRunDay } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import {
  binEntryAllowed,
  commercialDryingFeeCents,
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  planDryerBatch,
} from './drying.ts';
import {
  FLOWER_SALE_UNIT,
  type FlowerCuttingState,
  flowerCutWindowAllows,
  isFlowerLot,
} from './flower-contract.ts';
import { NO_COOLER_RH_PCT, NO_COOLER_TEMPERATURE_C } from './flower-quality.ts';
import { lotBinTemperatureC } from './food-safety.ts';
import { WET_BALING_SEVERE_MOISTURE_PCT } from './forage-constants.ts';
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
import {
  applyPowerAvailabilityBucket,
  powerAvailable,
  powerRecoveryToolForState,
} from './power-system.ts';
import { recordPurchaseBasis } from './tax.ts';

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
  structureResaleValueAtCondition,
  withRecomputedResale,
} from './machinery.ts';
import { recordSafetyIncident } from './safety.ts';
import type { StructureState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import {
  advanceStoragePestsNight,
  siloHeatingRiskLots,
} from './storage-logistics.ts';
import {
  HAIL_BACKGROUND_INTENSITY_SHARE,
  hailDamageForField,
  hailSwathIntensity,
} from './weather.ts';

/**
 * Finalises an infrastructure mutation: recomputes field service derates and
 * refreshes the opt-in power-availability bucket from the new generator state.
 * Purpose: the dispatcher validates `assertPowerAvailabilityParity` after every
 * tool call, so a generator inspect/repair/storm/flood change must refresh the
 * bucket in the same state replacement. Owner: infrastructure; sync: mirrors
 * the `applyPowerAvailabilityBucket` call every power mutation already makes.
 */
function finalizeInfrastructureMutation(state: FarmState): FarmState {
  return applyPowerAvailabilityBucket(applyInfrastructureServiceDerates(state));
}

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
    readonly lastStormDamageEventId?: string;
  }
}

declare module './state/storage-state.ts' {
  interface StructureState {
    /**
     * Cost basis booked by the build that created the structure. Purpose: a
     * sale can never credit more than the capital actually spent, so a
     * build→sell flip mints no cash. Absent on legacy openings; canonical JSON
     * omits it so their hashes stay unchanged.
     */
    readonly costBasisCents?: number;
    readonly coldStore?: boolean;
    readonly lastConstructMachineId?: string;
    readonly lastConstructWorkOrderId?: string;
    readonly constructYearIndex?: number;
    /** Construct condition points already applied this crop year (bounded). */
    readonly constructGainYearPct?: number;
    readonly constructDay?: number;
    readonly constructReady?: boolean;
    /** One-event storm / hail hardening stamp; halves storm damage. */
    readonly stormProtected?: boolean;
    readonly stormProtectedYearIndex?: number;
    readonly stormProtectedDay?: number;
    readonly lastStormDamageEventId?: string;
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    /** Failed asset ids behind a kind-specific infrastructure notice. */
    readonly failedAssetIds?: readonly string[];
    /** Infrastructure asset ids damaged by a storm notice. */
    readonly damagedAssetIds?: readonly string[];
    /** Repair tool that resolves a failed-asset notice. */
    readonly enablingTool?: string;
  }
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Equipment cross-cutting behavior]]
/**
 * Legacy per-order ceiling on construct condition gain. Purpose: keeps the
 * published `conditionGain` vocabulary stable for direct engine callers, while
 * the live completion path prices gain from worked acres via
 * `STRUCTURE_CONSTRUCT_GAIN_PCT_PER_ACRE`. Owner: infrastructure; sync:
 * `structureConstructConditionGainPct` clamps one completed job to it.
 */
export const CONSTRUCT_CONDITION_GAIN_PCT = 10;

/**
 * Condition points restored per worked acre by one completed construct job.
 * Purpose: the restore is priced from the work actually done, not a flat
 * label; a 40-acre field pass restores 10 points and a 1-acre job restores
 * 0.25. Owner: infrastructure; sync: `structureConstructConditionGainPct`.
 */
export const STRUCTURE_CONSTRUCT_GAIN_PCT_PER_ACRE = 0.25;

/**
 * Ceiling on construct condition gain per structure per crop year. Purpose: a
 * failed barn must be restorable through repeated construct work orders inside
 * one crop year instead of being throttled to a single 10-point gain, while a
 * caller cannot loop one order into unbounded restoration. Owner:
 * infrastructure; sync: `applyStructureConstruction` tracks the year total.
 */
export const STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT = 40;

/**
 * Condition points one completed construct job restores for the worked acres.
 * Purpose: prices the structure-condition gain from the acres actually worked
 * (never a flat constant), clamped to one order's published ceiling. Owner:
 * infrastructure; sync: `applyStructureConstruction` and completed construct
 * orders use the same rate.
 */
export function structureConstructConditionGainPct(acres: number): number {
  const worked = Number.isFinite(acres) ? Math.max(0, acres) : 0;
  const priced =
    Math.round(worked * STRUCTURE_CONSTRUCT_GAIN_PCT_PER_ACRE * 10_000) /
    10_000;
  return Math.min(CONSTRUCT_CONDITION_GAIN_PCT, priced);
}

/**
 * Monthly condition wear on a healthy infrastructure asset. Purpose: the
 * diagnostic roll must be able to fail an unattended asset, so physical decay
 * is a real state change rather than a weather-only event. Owner:
 * infrastructure; sync: same 30-day cadence as `structuresWearNight`.
 */
export const INFRASTRUCTURE_MONTHLY_WEAR_PCT = 0.5;

/** Event ids whose severity is applied to exposed structures. */
export const STRUCTURE_DAMAGE_EVENT_IDS = [
  'hail',
  'derecho',
  'blizzard',
  'winter_storm',
] as const;

/** Damage factor applied to a structure marked `stormProtected`. */
export const STORM_PROTECTED_DAMAGE_FACTOR = 0.5;

/** Maximum structure condition lost in one weather event. */
export const MAX_STORM_STRUCTURE_DAMAGE_PCT = 40;

/** Maximum condition lost when compound overlap amplifies a storm to 2x. */
export const MAX_COMPOUND_STORM_DAMAGE_PCT = MAX_STORM_STRUCTURE_DAMAGE_PCT * 2;

/** Maximum condition lost by an unprotected asset on an overdue flood night. */
export const MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15;

/** Extra flood-exposure budget attributable to persisted drainage runoff. */
export const FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10;

export const COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5;
export const COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5;

/**
 * Share of stored cold-chain contents spoiled by an unprotected flood night.
 * Purpose: floodwater entering a cold store destroys stock, not just the shed
 * condition. Owner: infrastructure/flood exposure. Sync: protected cold stores
 * keep the same `COLD_STORE_FLOOD_PROTECTION_FACTOR` deduction applied above.
 */
export const COLD_STORE_CONTENTS_FLOOD_LOSS_PCT = 50;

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

/**
 * Per-asset emergency protection charge while a flood window is open. Purpose:
 * active-window sandbagging is a priced emergency action, not a free fleet-wide
 * flag. Owner: infrastructure/fixed-asset domain. Sync: the flood tool posts
 * this per protected asset; the ledger remains the only cash authority.
 */
export const FLOOD_PROTECTION_COST_PER_ASSET_CENTS = 1_500;

/** Maximum assets one `protect_flood_assets` call may protect. */
export const MAX_FLOOD_PROTECTION_ASSETS_PER_CALL = 6;

// @lat: [[flowers#Ornamental flower enterprise#Cooler capacity and enterprise budget]]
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

// @lat: [[land-water#Land, leases, and water#Drainage]]
/** One durable field-access or water-control asset. */
export interface InfrastructureAssetState {
  readonly id: string;
  readonly kind: InfrastructureAssetKind;
  readonly fieldId?: string;
  readonly conditionPct: number;
  readonly dueDay: number;
  readonly repairCostCents: number;
  /**
   * Capital actually paid at registration. Purpose: the NAV generator and the
   * build generator must price the same basis; a capacity-scaled hopper bin is
   * not the flat per-kind registration estimate. Absent on legacy assets, so
   * canonical JSON omits it and their hashes stay unchanged.
   */
  readonly registrationCostCents?: number;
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
  /** Crop year of the last construct condition gain; caps one gain per year. */
  readonly constructYearIndex?: number;
  /** Dust-sweep stamp: a priced cleanup resets the bin/silo dust credit clock. */
  readonly lastDustSweepYearIndex?: number;
  readonly lastDustSweepDay?: number;
  /** Per-event weather stamps; one event cannot charge the same asset twice. */
  readonly lastStormDamageEventId?: string;
  readonly stormDamagePct?: number;
  readonly lastFloodDamageEventId?: string;
  readonly lastFloodDamageYearIndex?: number;
  readonly floodProtected?: boolean;
  readonly floodProtectedThroughDay?: number;
  readonly floodProtectedYearIndex?: number;
  readonly lastDueNoticeYearIndex?: number;
  /** Year a failure notice was last emitted for this asset; suppresses repeats. */
  readonly lastFailureNoticeYearIndex?: number;
  /** Idempotency stamp for the monthly physical-wear step. */
  readonly lastWearYearIndex?: number;
  readonly lastWearDay?: number;
}

/** Bounded infrastructure inventory. */
export interface InfrastructureState {
  readonly assets: readonly InfrastructureAssetState[];
  /** Persisted runoff/contamination stamps from failed drainage (not just debits). */
  readonly runoffStamps?: readonly DrainageRunoffStamp[];
}

/**
 * Persisted runoff/contamination stamp written when drainage fails.
 * Purpose: a failed ditch/culvert or tile blowout leaves water/soil stamps that
 * persist and spread to named adjacent fields instead of a one-night debit.
 * Owner: infrastructure; Sync: magnitudes are provisional `estimate/low`
 * pending calibration; the writer caps retained stamps and never mutates soil.
 */
export interface DrainageRunoffStamp {
  readonly id: string;
  readonly fieldId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly waterMm: number;
  readonly soilLossKgHa: number;
  readonly source: 'failed_drainage' | 'tile_blowout';
  /** Adjacent fields the ponded water spread to; empty when unknown. */
  readonly spreadToFieldIds: readonly string[];
}

/** Maximum retained drainage-runoff stamps per farm (FIFO). */
export const MAX_DRAINAGE_RUNOFF_STAMPS = 60;

/** Provisional persisted water depth per failed-drainage stamp (estimate/low). */
export const DRAINAGE_RUNOFF_STAMP_WATER_MM = 10;

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
/**
 * Off-farm propagation scope for flood/escape spread: farm-owned state only, stopping
 * at the farm boundary. A future off-farm carrier must replace this constant.
 */
export const OFF_FARM_SPREAD_SCOPE = 'farm_only' as const;

/**
 * Off-farm spread policy documentation hook. Document-only: behaviour is
 * intentionally farm-bounded, so this hook publishes the fact rather than
 * mutating neighbour, water-body, or shared-crew state.
 */
export function offFarmSpreadPolicy(): {
  readonly scope: typeof OFF_FARM_SPREAD_SCOPE;
  readonly covered: readonly [
    'fields',
    'herds',
    'structures',
    'power_loads',
    'adjacent_fields',
  ];
  readonly scopedOut: readonly ['neighbours', 'water_bodies', 'shared_crew'];
  readonly reason: string;
} {
  return {
    scope: OFF_FARM_SPREAD_SCOPE,
    covered: [
      'fields',
      'herds',
      'structures',
      'power_loads',
      'adjacent_fields',
    ],
    scopedOut: ['neighbours', 'water_bodies', 'shared_crew'],
    reason:
      'no mutable off-farm soil/water/asset lots exist; neighbour state is reputation/standing and crew capacity is a separate hook',
  };
}

/** Provisional persisted soil loss per failed-drainage stamp (estimate/low). */
export const DRAINAGE_RUNOFF_STAMP_SOIL_KG_HA = 150;

// @lat: [[land-water#Land, leases, and water#Farm utilities#Infrastructure inventory and power]]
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

/**
 * Clears both notice stamps on a restored asset. Purpose: a repair ends the
 * failed episode, so a later failure in the same year must notify again
 * instead of inheriting the previous episode's suppression stamp.
 */
function withoutNoticeStamps(
  asset: InfrastructureAssetState,
): InfrastructureAssetState {
  if (
    asset.lastDueNoticeYearIndex === undefined &&
    asset.lastFailureNoticeYearIndex === undefined
  ) {
    return asset;
  }
  const {
    lastDueNoticeYearIndex: _due,
    lastFailureNoticeYearIndex: _failure,
    ...rest
  } = asset;
  void _due;
  void _failure;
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

// @lat: [[tool-plumbing#Tool plumbing#Structure sale and build tools#build_structure build path]]
/** Closed catalog of buildable fixed structures. */
export const STRUCTURE_BUILD_SPECS: Readonly<
  Record<string, StructureBuildSpec>
> = {
  barn: {
    id: 'barn',
    sqFt: 2_000,
    costCents: 2_000_000,
    ownerHours: 40,
    // Full-condition value is the opening barn's own basis: 2 500 000c at
    // condition 70 implies 3 571 429c at condition 100, so a rebuilt and an
    // opening barn at the same condition carry the same resale and NAV basis.
    fullResaleValueCents: 3_571_429,
    provenance: { source: 'estimate', confidence: 'low' },
  },
  machine_shed: {
    id: 'machine_shed',
    sqFt: 3_000,
    costCents: 1_600_000,
    ownerHours: 32,
    fullResaleValueCents: 2_857_143,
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

// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Frost, cooler, and lot settlement]]
export const COOLER_FULL_CODE = 'COOLER_FULL';
export const COOLING_REQUIRED_CODE = 'COOLING_REQUIRED';

export const FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY = 900;
export const FLOWER_COOLER_BASE_HANDLING_CENTS_PER_DAY = 200;

// @lat: [[precision-agronomy#Precision agronomy#Reachability and shared authorities]]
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
  if (structureId === undefined) {
    // No explicit cooler: any serviceable cooler satisfies the gate, so a
    // second cooler keeps the enterprise live when the first fails. Prefer
    // the serviceable cooler with the most remaining bunch capacity so a
    // full first cooler does not hide the room in a second one.
    let firstFailure: FlowerCoolingGate | undefined;
    let best: FlowerCoolingGate | undefined;
    let bestRemaining = -1;
    for (const cooler of coolers) {
      const gate = flowerCoolingGate(state, cooler.id);
      if (!gate.ok) {
        firstFailure = firstFailure ?? gate;
        continue;
      }
      const held = flowerCoolerLoadBunches(state, cooler.id);
      const remaining = Math.max(0, gate.capacityBunches - held);
      if (remaining > bestRemaining) {
        bestRemaining = remaining;
        best = gate;
      }
    }
    return (
      best ??
      firstFailure ?? {
        ok: false,
        code: COOLING_REQUIRED_CODE,
        data: {
          reason: 'no flower cooler is available',
          enablingTool: 'build_structure',
        },
      }
    );
  }
  const structure = coolers.find((candidate) => candidate.id === structureId);
  if (structure === undefined) {
    return {
      ok: false,
      code: COOLING_REQUIRED_CODE,
      data: {
        reason: 'no flower cooler is available',
        enablingTool: 'build_structure',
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
        enablingTool: 'repair_structure',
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

export type FlowerHoldingTier =
  | {
      readonly ok: true;
      readonly mode: 'cooler';
      readonly structureId: string;
      readonly capacityBunches: number;
      readonly holdingTempC: number;
      readonly holdingRhPct: number;
    }
  | {
      readonly ok: true;
      readonly mode: 'no_cooler';
      readonly holdingTempC: number;
      readonly holdingRhPct: number;
    };

/**
 * Resolves how a flower harvest or ambient lot will be held. A serviceable
 * cooler wins; otherwise the published no-cooler tier is a real path instead
 * of a hard prerequisite.
 */
export function flowerHoldingTier(state: FarmState): FlowerHoldingTier {
  const cooling = flowerCoolingGate(state);
  if (cooling.ok) {
    return {
      ok: true,
      mode: 'cooler',
      structureId: cooling.structureId,
      capacityBunches: cooling.capacityBunches,
      holdingTempC: cooling.holdingTempC,
      holdingRhPct: cooling.holdingRhPct,
    };
  }
  return {
    ok: true,
    mode: 'no_cooler',
    holdingTempC: NO_COOLER_TEMPERATURE_C,
    holdingRhPct: NO_COOLER_RH_PCT,
  };
}

/**
 * Next enabling tool for a repeat-cut flower stand's cut plan. Purpose: the
 * field readout must not always say `harvest_field` when the stand is not
 * flowering, outside a catalog window, out of cuts, or lacks a serviceable
 * cooler; each of those names the action that unblocks the next cut.
 */
export function flowerCutNextEnablingTool(
  state: FarmState,
  stand: {
    readonly stage: string;
    readonly flowerCutting?: FlowerCuttingState;
  },
  day: number,
  yearIndex: number,
): string {
  const cutting = stand.flowerCutting;
  if (cutting === undefined) return 'harvest_field';
  if (stand.stage !== 'flowering') return 'advance_one_day';
  const cutsThisYear =
    yearIndex > cutting.cycleStartYearIndex ? 0 : cutting.cutsThisYear;
  if (cutsThisYear >= cutting.expectedCutsPerYear) return 'advance_one_day';
  if (!flowerCutWindowAllows(day, cutting.windows)) return 'advance_one_day';
  const cooling = flowerCoolingGate(state);
  if (!cooling.ok) return cooling.data.enablingTool;
  return 'harvest_field';
}

/**
 * Stamps one harvest-time holding tier onto a flower lot's storage quality.
 * Cooler setpoints are deliberately not written until `hold_flowers` links the
 * lot; an ambient lot is stamped with the persisted `no_cooler` mode.
 */
export function flowerHarvestStorageQuality(
  storageQuality: NonNullable<
    import('./state/storage-state.ts').InventoryStorageQualityState
  >,
  tier: FlowerHoldingTier,
): NonNullable<
  import('./state/storage-state.ts').InventoryStorageQualityState
> {
  return tier.mode === 'no_cooler'
    ? { ...storageQuality, holdingMode: 'no_cooler' }
    : storageQuality;
}

/**
 * Cooling gate for one flower lot: a cooler lot must be persisted inside a
 * serviceable bunch-capacity cooler; a lot explicitly stamped `no_cooler` is
 * accepted at the ambient tier. An unheld lot with no tier remains refused.
 */
export function flowerLotCoolingGate(
  state: FarmState,
  lot: {
    readonly storageStructureId?: string | null;
    readonly storageQuality?: {
      readonly holdingMode?: 'cooler' | 'no_cooler';
    } | null;
  },
): FlowerHoldingTier | Extract<FlowerCoolingGate, { readonly ok: false }> {
  const structureId = lot.storageStructureId;
  const isCooler =
    structureId !== undefined &&
    structureId !== null &&
    flowerCoolerStructures(state).some(
      (structure) => structure.id === structureId,
    );
  if (isCooler && structureId !== undefined && structureId !== null) {
    const cooling = flowerCoolingGate(state, structureId);
    if (cooling.ok) return { ...cooling, mode: 'cooler' };
    return cooling;
  }
  if (lot.storageQuality?.holdingMode === 'no_cooler') {
    return {
      ok: true,
      mode: 'no_cooler',
      holdingTempC: NO_COOLER_TEMPERATURE_C,
      holdingRhPct: NO_COOLER_RH_PCT,
    };
  }
  return {
    ok: false,
    code: COOLING_REQUIRED_CODE,
    data: {
      reason: 'flower lot is not held in a serviceable cooler',
      enablingTool: 'manage_storage action=hold_flowers',
    },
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
        // sell_direct is the outlet that actually settles a cooler-held bunch
        // lot (and frees capacity); sell_product refuses raw crop lots.
        enablingTool: 'sell_direct',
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

/**
 * True when a flower lot's stamped holding cooler is no longer serviceable, so it
 * cannot settle at its pre-failure premium grade; no stamped cooler means unheld.
 */
export function flowerLotHoldingFailed(
  state: FarmState,
  lot: { readonly storageStructureId?: string | null },
): boolean {
  const structureId = lot.storageStructureId;
  if (structureId === undefined || structureId === null) return false;
  const structure = state.structures.find((item) => item.id === structureId);
  if (structure === undefined) return true;
  const bunchCapacity = structure.bunchCapacity ?? structure.capacity;
  if (
    structure.capacityUnit !== FLOWER_SALE_UNIT ||
    !Number.isFinite(bunchCapacity) ||
    bunchCapacity <= 0
  ) {
    return true;
  }
  if (structure.condition <= STRUCTURE_FAILED_CONDITION_PCT) return true;
  const assetId = structure.infrastructureAssetId ?? structure.id;
  const asset = (state.extendedSystems?.infrastructure?.assets ?? []).find(
    (candidate) => candidate.id === assetId,
  );
  return asset?.failed === true;
}

/**
 * One sale-basis authority for built structures. Purpose: a build→sell flip
 * must never mint cash above the capital actually booked at build, so the
 * full-condition resale basis is capped at the recorded cost basis and rounded
 * exactly once at the write. Owner: infrastructure; sync: the three build
 * paths stamp this basis and `structureSaleBasisCents` reads it back.
 */
export function structureRecordedSaleBasisCents(
  costCents: number,
  resaleValueCents: number,
): number {
  if (!Number.isFinite(costCents) || !Number.isFinite(resaleValueCents)) {
    return 0;
  }
  return Math.round(Math.max(0, Math.min(costCents, resaleValueCents)));
}

/** Reads back the cost basis stamped at build; whole cents by construction. */
export function structureRecordedCostBasisCents(
  structure: StructureState,
): number {
  const basis =
    structure.costBasisCents ??
    structure.fullResaleValueCents ??
    structure.resaleValueCents;
  return typeof basis === 'number' && Number.isFinite(basis) && basis > 0
    ? basis
    : 0;
}

/**
 * Ceiling for a structure sale quote: the condition-100 resale basis can never
 * exceed the cost basis recorded at build. Legacy structures without a stamped
 * cost basis fall back to their own resale basis, so the quote is still bounded.
 */
export function structureSaleBasisCents(structure: StructureState): number {
  const resaleBasis =
    structure.fullResaleValueCents ?? structure.resaleValueCents;
  const costBasis = structureRecordedCostBasisCents(structure);
  if (typeof resaleBasis !== 'number' || !Number.isFinite(resaleBasis)) {
    return costBasis;
  }
  return Math.min(costBasis, Math.max(0, resaleBasis));
}

/**
 * Engine-derived gross quote for a structure at its current condition. The
 * condition-scaled resale is capped at the cost basis recorded at build, so a
 * build→sell flip cannot mint cash above the capital it took to create the
 * asset. Shared by `sell_structure` and the observation asset-sales row so the
 * predicted ticket matches the settled ticket.
 */
export function structureSaleGrossCents(structure: StructureState): number {
  return Math.min(
    structureResaleValueAtCondition(structure),
    structureSaleBasisCents(structure),
  );
}

// @lat: [[flowers#Ornamental flower enterprise#Cooler capacity and enterprise budget]]
/** The one cooler structure shape; the builder spreads it instead of a copy. */
export function flowerCoolerStructureTemplate(
  id: string = FLOWER_COOLER_BUILD_SPEC.id,
): StructureState {
  return {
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
    coldStore: true,
    infrastructureAssetId: `${id}_asset`,
  };
}

/**
 * True while a flood-protection stamp is still inside its published horizon.
 * A stamped protection expires: the day/year pair is an absolute horizon, so a
 * stale stamp must not keep an asset immune forever.
 */
export function floodProtectionActive(input: {
  readonly protectedFlag: boolean;
  readonly throughDay?: number;
  readonly stampedYearIndex?: number;
  readonly yearIndex: number;
  readonly day: number;
}): boolean {
  if (!input.protectedFlag) return false;
  if (input.throughDay === undefined || input.stampedYearIndex === undefined) {
    return false;
  }
  return (
    input.yearIndex * 365 + input.day <=
    input.stampedYearIndex * 365 + input.throughDay
  );
}

export function buildFlowerCoolerStructure(
  state: FarmState,
  input: {
    readonly id?: string;
    readonly clock: SimClock;
    readonly fieldId?: string;
  },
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
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
    conditionPct: 100,
    repairCostCents: Math.round(FLOWER_COOLER_BUILD_SPEC.costCents * 0.15),
    registrationCostCents: FLOWER_COOLER_BUILD_SPEC.costCents,
  });
  const basis = structureRecordedSaleBasisCents(
    FLOWER_COOLER_BUILD_SPEC.costCents,
    FLOWER_COOLER_BUILD_SPEC.fullResaleValueCents,
  );
  const structure: StructureState = {
    ...flowerCoolerStructureTemplate(id),
    // The recorded basis can never exceed booked cost, so a build→sale flip
    // cannot mint cash.
    resaleValueCents: basis,
    fullResaleValueCents: basis,
    costBasisCents: basis,
  };
  return recordPurchaseBasis(
    {
      ...withAsset,
      structures: [...withAsset.structures, structure],
    },
    id,
    FLOWER_COOLER_BUILD_SPEC.costCents,
  );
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

/** Published ornamental holding band for a flower cooler setpoint. */
export const FLOWER_COOLER_HOLDING_TEMP_BAND_C = { min: 1, max: 8 } as const;
export const FLOWER_COOLER_HOLDING_RH_BAND_PCT = { min: 85, max: 98 } as const;

export interface FlowerCoolerSetpointResult {
  readonly state: FarmState;
  readonly structureId: string;
  readonly holdingTempC: number;
  readonly holdingRhPct: number;
  readonly cost: {
    readonly energyCents: number;
    readonly handlingCents: number;
    readonly totalCents: number;
  };
  readonly changed: boolean;
}

/**
 * Writes the persisted holding temperature/RH for one flower cooler. Purpose:
 * the night decay curve (from linked setpoints) and the daily operating cost
 * must be correctable by the agent instead of engine-fixed. Owner:
 * infrastructure; Sync: `manage_storage action=set_cooler_setpoint` calls this
 * and rejects out-of-band values before any mutation.
 */
export function setFlowerCoolerSetpoint(
  state: FarmState,
  input: {
    readonly structureId: string;
    readonly holdingTempC?: number;
    readonly holdingRhPct?: number;
    readonly clock: SimClock;
  },
): FlowerCoolerSetpointResult {
  const structure = flowerCoolerStructures(state).find(
    (candidate) => candidate.id === input.structureId,
  );
  if (structure === undefined) {
    throw new RangeError(`unknown flower cooler ${input.structureId}`);
  }
  const currentTempC =
    structure.holdingTempC ?? FLOWER_COOLER_BUILD_SPEC.holdingTempC;
  const currentRhPct =
    structure.holdingRhPct ?? FLOWER_COOLER_BUILD_SPEC.holdingRhPct;
  const holdingTempC = input.holdingTempC ?? currentTempC;
  const holdingRhPct = input.holdingRhPct ?? currentRhPct;
  if (
    !Number.isFinite(holdingTempC) ||
    holdingTempC < FLOWER_COOLER_HOLDING_TEMP_BAND_C.min ||
    holdingTempC > FLOWER_COOLER_HOLDING_TEMP_BAND_C.max
  ) {
    throw new RangeError(
      `holdingTempC must be within ${FLOWER_COOLER_HOLDING_TEMP_BAND_C.min}..${FLOWER_COOLER_HOLDING_TEMP_BAND_C.max} C`,
    );
  }
  if (
    !Number.isFinite(holdingRhPct) ||
    holdingRhPct < FLOWER_COOLER_HOLDING_RH_BAND_PCT.min ||
    holdingRhPct > FLOWER_COOLER_HOLDING_RH_BAND_PCT.max
  ) {
    throw new RangeError(
      `holdingRhPct must be within ${FLOWER_COOLER_HOLDING_RH_BAND_PCT.min}..${FLOWER_COOLER_HOLDING_RH_BAND_PCT.max} %`,
    );
  }
  const updated: StructureState = {
    ...structure,
    holdingTempC,
    holdingRhPct,
  };
  const changed =
    holdingTempC !== structure.holdingTempC ||
    holdingRhPct !== structure.holdingRhPct;
  return {
    state: changed
      ? {
          ...state,
          structures: state.structures.map((candidate) =>
            candidate.id === structure.id ? updated : candidate,
          ),
        }
      : state,
    structureId: structure.id,
    holdingTempC,
    holdingRhPct,
    cost: flowerCoolerOperatingCostCents(updated),
    changed,
  };
}

function flowerCoolerOperatingOnceKey(
  structureId: string,
  clock: SimClock,
): string {
  return `flower-cooler-operating:${structureId}:${clock.yearIndex}:${clock.day}`;
}

function flowerCoolersInService(state: FarmState): readonly StructureState[] {
  // An idle or unserviceable cooler draws no energy: only a cool store that is
  // actually holding bunches and can provide its service is billed.
  return flowerCoolerStructures(state).filter(
    (structure) =>
      flowerCoolerLoadBunches(state, structure.id) > 0 &&
      flowerCoolingGate(state, structure.id).ok,
  );
}

export function postFlowerCoolerOperatingCost(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const billed = flowerCoolersInService(state);
  // The cooler draws from the shared power budget: during an outage without a
  // generator that can carry it, the cost is skipped and a priced notice names
  // the recovery tool instead of billing silently.
  if (!powerAvailable(state)) {
    let notices = state.notices;
    for (const structure of billed) {
      const noticeId = `NOTICE-FLOWER-COOLER-POWER-${structure.id}-${clock.yearIndex}-${clock.day}`;
      if (notices.some((notice) => notice.id === noticeId)) continue;
      const cost = flowerCoolerOperatingCostCents(structure);
      notices = [
        ...notices,
        {
          id: uniqueNoticeId(noticeId, notices),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FLOWER_COOLER_POWER_UNAVAILABLE',
          message: `Flower cooler ${structure.id} held off: shared power budget unavailable (${cost.totalCents} cents of energy/handling deferred)`,
          enablingTool: powerRecoveryToolForState(state),
        },
      ];
    }
    return notices === state.notices ? state : { ...state, notices };
  }
  let ledger = state.ledger;
  for (const structure of billed) {
    const onceKey = flowerCoolerOperatingOnceKey(structure.id, clock);
    if (ledger.postings.some((posting) => posting.onceKey === onceKey)) {
      continue;
    }
    const cost = flowerCoolerOperatingCostCents(structure);
    const assetId = structure.infrastructureAssetId ?? structure.id;
    const asset = (state.extendedSystems?.infrastructure?.assets ?? []).find(
      (candidate) => candidate.id === assetId,
    );
    const enterpriseId = asset?.fieldId ?? structure.id;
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
      undefined,
      enterpriseId,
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
    readonly registrationCostCents?: number;
  },
): FarmState {
  if (!INFRASTRUCTURE_ASSET_KINDS.includes(input.kind)) {
    throw new RangeError(`unknown infrastructure kind ${String(input.kind)}`);
  }
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  if (assets.some((asset) => asset.id === input.id)) {
    throw new RangeError(`duplicate infrastructure asset ${input.id}`);
  }
  if (assets.length >= MAX_INFRASTRUCTURE_ASSETS) {
    throw new RangeError(
      `infrastructure asset limit ${MAX_INFRASTRUCTURE_ASSETS} reached`,
    );
  }
  if (
    input.fieldId !== undefined &&
    !state.fields.some((field) => field.id === input.fieldId)
  ) {
    throw new RangeError(`unknown field ${input.fieldId}`);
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
    ...(input.registrationCostCents === undefined
      ? {}
      : { registrationCostCents: Math.round(input.registrationCostCents) }),
    registeredYearIndex: state.clock.yearIndex,
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
  };
  return finalizeInfrastructureMutation({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: [...assets, asset],
      },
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
  const basis = structureRecordedSaleBasisCents(
    input.costCents,
    input.fullResaleValueCents,
  );
  const fullBasis = Math.max(
    0,
    Math.round(
      Number.isFinite(input.fullResaleValueCents)
        ? input.fullResaleValueCents
        : 0,
    ),
  );
  const structure: StructureState = {
    id: input.id,
    name: input.name,
    capacity: input.sqFt,
    capacityUnit: 'sq_ft',
    condition: 100,
    // Market resale carries the full-condition basis so a rebuilt barn is
    // worth what an opening barn at the same condition is worth; the recorded
    // cost basis caps what a sale may pay, so a build→sell flip mints nothing.
    resaleValueCents: fullBasis,
    fullResaleValueCents: fullBasis,
    costBasisCents: basis,
  };
  return recordPurchaseBasis(
    {
      ...state,
      structures: [...state.structures, structure],
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    input.id,
    input.costCents,
  );
}

/**
 * Appends a bushel-capacity grain structure (hopper bin or silo) and its linked
 * `grain_bin`/`silo` asset with a single capital posting. Purpose: bin
 * acquisition must create both the stored structure and the failure-tracked
 * asset in one paid, idempotence-safe write; owner: infrastructure; sync: the
 * structure's `infrastructureAssetId` is the same link used by
 * `failedStorageSpoilageFactor` and repairs.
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
    readonly assetKind?: 'grain_bin' | 'silo';
  },
): FarmState {
  const assetKind = input.assetKind ?? 'grain_bin';
  if (state.structures.some((structure) => structure.id === input.id)) {
    throw new RangeError(`duplicate structure ${input.id}`);
  }
  const ledger = postLedgerEntry(
    state.ledger,
    input.clock,
    `Build ${assetKind === 'silo' ? 'grain silo' : 'grain bin'} ${input.id}`,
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
    kind: assetKind,
    conditionPct: 100,
    repairCostCents: Math.max(1, Math.round(input.costCents * 0.15)),
    registrationCostCents: input.costCents,
  });
  const basis = structureRecordedSaleBasisCents(
    input.costCents,
    input.fullResaleValueCents,
  );
  const structure: StructureState = {
    id: input.id,
    name: input.name,
    capacity: input.capacityBu,
    capacityUnit: 'bu',
    condition: 100,
    resaleValueCents: basis,
    fullResaleValueCents: basis,
    costBasisCents: basis,
    infrastructureAssetId: input.assetId,
  };
  return recordPurchaseBasis(
    {
      ...withAsset,
      structures: [...withAsset.structures, structure],
    },
    input.id,
    input.costCents,
  );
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
  /** True only when this draw detected the defect (the 15pt charge is new). */
  readonly newlyFailed: boolean;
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
    `infrastructure:${state.clock.yearIndex}:${assetId}`,
    0,
  );
  const failed = draw < risk;
  // An inspection-detected defect carries the same one-time condition penalty
  // as a Night-detected failure. Re-inspecting an already failed asset never
  // charges it a second time; the Night loop skips failed assets for the same
  // reason.
  const newlyFailed = failed && existing.failed !== true;
  const asset: InfrastructureAssetState = {
    ...withoutDueNoticeStamp(existing),
    lastInspectedYearIndex: state.clock.yearIndex,
    lastInspectedDay: state.clock.day,
    ...(newlyFailed
      ? {
          failed: true,
          failedYearIndex: state.clock.yearIndex,
          failedDay: state.clock.day,
          conditionPct: Math.max(0, existing.conditionPct - 15),
        }
      : {}),
  };
  const updated = [...assets];
  updated[index] = asset;
  return {
    state: finalizeInfrastructureMutation({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: updated,
        },
      },
    }),
    asset,
    // State-derived: a re-inspected failed asset is still failed, so the tool
    // must not report OK with `failed: false` while the asset stays blocked.
    failed: asset.failed === true,
    newlyFailed,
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
    ...withoutNoticeStamps(existing),
    failed: false,
    conditionPct: 100,
    lastInspectedYearIndex: clock.yearIndex,
    lastInspectedDay: clock.day,
  };
  return finalizeInfrastructureMutation({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: updated,
      },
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
    ...withoutNoticeStamps(existing),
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
  return finalizeInfrastructureMutation({
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: updated,
      },
    },
  });
}

/**
 * Applies one completed construct work order to a non-structure infrastructure asset;
 * the condition gain is `CONSTRUCT_CONDITION_GAIN_PCT` and no cash posts here.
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
    existing.constructYearIndex === input.clock.yearIndex ||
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
  } = withoutNoticeStamps(existing);
  void _failed;
  void _year;
  void _day;
  const updated = [...assets];
  updated[index] = {
    ...rest,
    conditionPct,
    constructYearIndex: input.clock.yearIndex,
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
    state: finalizeInfrastructureMutation({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: updated,
        },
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
 * Counts failed barn structures that still carry livestock housing, combined with
 * `Math.max` against infrastructure assets so one barn is never charged twice.
 */
export function barnCapacityLossHead(state: FarmState): number {
  const failedStructures = state.structures.filter(
    (structure) =>
      structure.id === 'barn' &&
      structure.condition <= STRUCTURE_FAILED_CONDITION_PCT,
  ).length;
  const failedAssets = (
    state.extendedSystems?.infrastructure?.assets ?? []
  ).filter((asset) => asset.kind === 'barn' && asset.failed === true).length;
  return Math.max(failedStructures, failedAssets);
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
      const structureFactor = flowerCoolerSpoilageFactor(structure);
      const assetId = structure.infrastructureAssetId ?? structure.id;
      const asset = (state.extendedSystems?.infrastructure?.assets ?? []).find(
        (candidate) => candidate.id === assetId,
      );
      return asset?.failed === true
        ? Math.max(structureFactor, Math.min(2, 1 + FAILED_BIN_SPOILAGE_STEP))
        : structureFactor;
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

/** Failed asset kinds scoped to a field, for service-specific gates. */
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

/** True when a failed drainage or field-scoped gate asset blocks crop work. */
export function infrastructureBlocksField(
  state: FarmState,
  fieldId: string,
): boolean {
  return (state.extendedSystems?.infrastructure?.assets ?? []).some(
    (asset) =>
      asset.failed === true &&
      ((DRAINAGE_ASSET_KINDS.some((kind) => kind === asset.kind) &&
        (asset.fieldId === fieldId || asset.fieldId === undefined)) ||
        (asset.kind === 'gate' && asset.fieldId === fieldId)),
  );
}

/**
 * Bounded cumulative weather-damage stamp. Purpose: repeated storms must not
 * overwrite each other's recorded severity, so the displayed damage is the sum
 * of the events since the last repair, capped at a full write-down. Owner:
 * infrastructure/fixed-asset domain. Sync: `repair_structure` scales this stamp
 * down with the restored condition and clears it at 100%.
 */
function accumulatedStormDamagePct(
  previous: number | undefined,
  addedPct: number,
  lostConditionPct: number,
): number {
  return Math.round(
    Math.min(Math.max(0, lostConditionPct), (previous ?? 0) + addedPct),
  );
}

/**
 * Promotes an asset to failed once weather/flood damage crosses the published
 * failure threshold. Purpose: the service gate, order gates and failure
 * notices all read `failed`, so a condition-zero asset must not stay "healthy".
 * Owner: infrastructure. Sync: an existing failure stamp is never rewritten;
 * a repair clears it through `repairInfrastructureAsset`.
 */
function failedAssetStamp(
  asset: InfrastructureAssetState,
  conditionPct: number,
  clock: SimClock,
): Partial<InfrastructureAssetState> {
  if (asset.failed === true || conditionPct > STRUCTURE_FAILED_CONDITION_PCT) {
    return {};
  }
  return {
    failed: true,
    failedYearIndex: clock.yearIndex,
    failedDay: clock.day,
  };
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Single-authority valuation adjustments]]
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
    /** Unique event record id for replay guards (defaults to eventId). */
    readonly eventKey?: string;
  },
): {
  readonly state: FarmState;
  readonly damagedIds: readonly string[];
  readonly writeDownCents: number;
  readonly damagedAssetIds: readonly string[];
  /** NAV written down by damaged infrastructure assets (structure loss excluded). */
  readonly assetWriteDownCents: number;
} {
  const severity = Math.max(0, Math.min(2, input.severity));
  if (severity <= 0) {
    return {
      state,
      damagedIds: [],
      writeDownCents: 0,
      damagedAssetIds: [],
      assetWriteDownCents: 0,
    };
  }
  const eventKey = input.eventKey ?? input.eventId;
  const hailLocalSeverity = (fieldId: string | undefined): number => {
    if (input.eventId !== 'hail') return severity;
    // Direct engine calls without a seed cannot localize the swath; the
    // events system always threads its seed, so gameplay hail stays local.
    if (input.seed === undefined) return severity;
    if (fieldId === undefined) {
      return severity * HAIL_BACKGROUND_INTENSITY_SHARE;
    }
    const swathIntensity = hailSwathIntensity({
      seed: input.seed,
      day: input.clock.day,
      fieldId,
    });
    const riskMultiplier = state.fields.find((field) => field.id === fieldId)
      ?.microclimate?.hailRiskMultiplier;
    const localized = hailDamageForField({
      regionalIntensity: 1,
      swathIntensity,
      ...(riskMultiplier === undefined
        ? {}
        : { hailRiskMultiplier: riskMultiplier }),
    });
    return severity * localized;
  };
  const stormFactor = (structure: StructureState): number =>
    structure.stormProtected === true ? STORM_PROTECTED_DAMAGE_FACTOR : 1;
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
    if (structure.lastStormDamageEventId === eventKey) return structure;
    const structureFieldId =
      (state.extendedSystems?.diversified?.energySites ?? []).find(
        (site) => site.id === structure.id,
      )?.fieldId ??
      state.fields.find(
        (field) =>
          structure.id.includes(field.id) || structure.name.includes(field.id),
      )?.id ??
      input.fieldId;
    const localSeverity =
      hailLocalSeverity(structureFieldId) * stormFactor(structure);
    const structureDamagePct = Math.round(
      Math.min(
        MAX_COMPOUND_STORM_DAMAGE_PCT,
        localSeverity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
      ),
    );
    if (structureDamagePct <= 0) return structure;
    const condition = Math.max(0, structure.condition - structureDamagePct);
    const written = applyStructureConditionWrite(structure, condition);
    writeDownCents += Math.max(
      0,
      structure.resaleValueCents - written.resaleValueCents,
    );
    damagedIds.push(structure.id);
    return {
      ...written,
      stormDamagePct: accumulatedStormDamagePct(
        structure.stormDamagePct,
        structureDamagePct,
        100 - condition,
      ),
      lastStormDamageDay: input.clock.day,
      lastStormDamageEventId: eventKey,
      cause: input.eventId,
    };
  });
  const assetTargets = new Set(input.assetIds ?? []);
  const assets = state.extendedSystems?.infrastructure?.assets;
  const damagedAssetIds: string[] = [];
  let assetWriteDownCents = 0;
  const stormedAssets = assets?.map((asset) => {
    if (input.assetIds === undefined) {
      if (
        input.fieldId === undefined ||
        (asset.fieldId !== undefined && asset.fieldId !== input.fieldId)
      ) {
        return asset;
      }
    } else if (
      !assetTargets.has(asset.id) ||
      (input.fieldId !== undefined &&
        asset.fieldId !== undefined &&
        asset.fieldId !== input.fieldId)
    ) {
      return asset;
    }
    if (asset.lastStormDamageEventId === eventKey) return asset;
    const localSeverity = hailLocalSeverity(asset.fieldId);
    const assetDamagePct = Math.round(
      Math.min(
        MAX_COMPOUND_STORM_DAMAGE_PCT,
        localSeverity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
      ),
    );
    if (assetDamagePct <= 0) return asset;
    const conditionPct = Math.max(0, asset.conditionPct - assetDamagePct);
    if (conditionPct === asset.conditionPct) return asset;
    damagedAssetIds.push(asset.id);
    const damaged: InfrastructureAssetState = {
      ...asset,
      conditionPct,
      stormDamagePct: accumulatedStormDamagePct(
        asset.stormDamagePct,
        assetDamagePct,
        100 - conditionPct,
      ),
      lastStormDamageEventId: eventKey,
      ...failedAssetStamp(asset, conditionPct, input.clock),
    };
    assetWriteDownCents += Math.max(
      0,
      infrastructureAssetNavCents(asset) - infrastructureAssetNavCents(damaged),
    );
    return damaged;
  });
  // Persisted dryer fixed asset: storm exposure must reach it (GD-05). A
  // flood-protected dryer is skipped, and the event key keeps a replay from
  // double-charging the same storm. Damage reduces condition and takes the
  // dryer out of service at zero, so DRYER_BROKEN becomes reachable in play.
  const localDryer = state.dryer;
  let stormedDryer = localDryer;
  const dryerFloodProtected =
    localDryer?.floodProtectedThroughDay !== undefined &&
    localDryer.floodProtectedThroughDay >= input.clock.day &&
    (localDryer.floodProtectedYearIndex === undefined ||
      localDryer.floodProtectedYearIndex >= input.clock.yearIndex);
  if (
    localDryer !== undefined &&
    localDryer.lastStormDamageEventId !== eventKey &&
    !dryerFloodProtected
  ) {
    const damagePct = Math.round(
      Math.min(
        MAX_COMPOUND_STORM_DAMAGE_PCT,
        severity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
      ),
    );
    const priorCondition = localDryer.conditionPct ?? 100;
    const conditionPct = Math.max(0, priorCondition - damagePct);
    if (damagePct > 0 && conditionPct < priorCondition) {
      damagedIds.push(localDryer.id);
      stormedDryer = {
        ...localDryer,
        conditionPct,
        stormDamagePct: accumulatedStormDamagePct(
          localDryer.stormDamagePct,
          damagePct,
          100 - conditionPct,
        ),
        lastStormDamageDay: input.clock.day,
        lastStormDamageEventId: eventKey,
        cause: input.eventId,
        ...(conditionPct <= 0 ? { outOfService: true } : {}),
      };
    }
  }
  if (damagedIds.length === 0 && damagedAssetIds.length === 0) {
    return {
      state,
      damagedIds,
      writeDownCents,
      damagedAssetIds,
      assetWriteDownCents,
    };
  }
  return {
    state: finalizeInfrastructureMutation({
      ...state,
      structures,
      ...(stormedDryer === undefined ? {} : { dryer: stormedDryer }),
      ...(stormedAssets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: {
                ...state.extendedSystems?.infrastructure,
                assets: stormedAssets,
              },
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
          code:
            damagedIds.length > 0
              ? 'STRUCTURE_STORM_DAMAGE'
              : 'INFRASTRUCTURE_STORM_DAMAGE',
          enablingTool:
            damagedIds.length > 0
              ? 'repair_structure'
              : 'repair_infrastructure_asset',
          ...(damagedAssetIds.length === 0
            ? {}
            : { damagedAssetIds: [...damagedAssetIds] }),
          message:
            `${input.eventId} damaged ${damagedIds.length} structure(s) and ${damagedAssetIds.length} infrastructure asset(s): ` +
            `${writeDownCents}c structure write-down + ${assetWriteDownCents}c infrastructure asset write-down` +
            (damagedAssetIds.length === 0
              ? ''
              : `; damaged asset ids: ${damagedAssetIds
                  .slice(0, 8)
                  .join(
                    ', ',
                  )}${damagedAssetIds.length > 8 ? ` (+${damagedAssetIds.length - 8} more)` : ''}`) +
            '; use repair_structure (storm damage is directly repairable) or repair_infrastructure_asset',
        },
      ],
    }),
    damagedIds,
    writeDownCents,
    damagedAssetIds,
    assetWriteDownCents,
  };
}

/**
 * True while a laid-up machine is actually sheltered: lay-up is cover from a standing
 * shed, so a failed or sold shed resumes storm exposure.
 */
function machineStormSheltered(
  state: FarmState,
  machine: FarmState['machinery']['machines'][number],
  yearIndex: number,
): boolean {
  if (machine.laidUp !== true) return false;
  const shedId = machine.layUpStructureId;
  // A bare `laidUp` stamp with no shed reference is not cover: shelter is a
  // service of a real, standing structure, so legacy/hand-edited stamps stay
  // exposed instead of being spared storm loss for free.
  if (shedId === undefined) return false;
  const coverCurrent =
    machine.layUpYearIndex === undefined ||
    machine.layUpYearIndex === yearIndex ||
    (machine.layUpThroughYearIndex !== undefined &&
      machine.layUpThroughYearIndex >= yearIndex);
  if (!coverCurrent) return false;
  const shed = state.structures.find((structure) => structure.id === shedId);
  return shed !== undefined && shed.condition > STRUCTURE_FAILED_CONDITION_PCT;
}

/**
 * Storm damage for uncovered fleet machines (headers included). Structures
 * have `applyStructureWeatherDamage`; an implement left outside a shed must
 * lose condition and NAV too, while a laid-up/protected one is spared. Resale
 * is recomputed through the machinery seam so NAV has one pricing path.
 */
export function applyMachineStormDamageWithReport(
  state: FarmState,
  input: {
    readonly eventId: string;
    readonly severity: number;
    readonly clock: SimClock;
    readonly seed?: string;
    readonly eventKey?: string;
  },
): {
  readonly state: FarmState;
  readonly damagedIds: readonly string[];
  readonly writeDownCents: number;
} {
  const severity = Math.max(0, Math.min(2, input.severity));
  const eventKey = input.eventKey ?? input.eventId;
  const damagePct = Math.round(
    Math.min(
      MAX_COMPOUND_STORM_DAMAGE_PCT,
      severity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
    ),
  );
  if (severity <= 0 || damagePct <= 0) {
    return { state, damagedIds: [], writeDownCents: 0 };
  }
  const damagedIds: string[] = [];
  let writeDownCents = 0;
  const machines = state.machinery.machines.map((machine) => {
    if (machineStormSheltered(state, machine, input.clock.yearIndex)) {
      return machine;
    }
    if (machine.lastStormDamageEventId === eventKey) return machine;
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
      lastStormDamageEventId: eventKey,
      cause: input.eventId,
    };
  });
  if (damagedIds.length === 0) {
    return { state, damagedIds: [], writeDownCents: 0 };
  }
  return {
    state: {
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
    },
    damagedIds,
    writeDownCents,
  };
}

/**
 * Backwards-compatible storm-damage entry point returning the next state.
 * The event system uses `applyMachineStormDamageWithReport` so the damaged
 * machine ids and write-down are recorded on the event record.
 */
export function applyMachineStormDamage(
  state: FarmState,
  input: {
    readonly eventId: string;
    readonly severity: number;
    readonly clock: SimClock;
    readonly seed?: string;
    readonly eventKey?: string;
  },
): FarmState {
  return applyMachineStormDamageWithReport(state, input).state;
}

/**
 * Single canonical write for a completed loader construction job: restores condition
 * and recomputes resale on the same basis weather damage uses.
 */
export function applyStructureConstruction(
  state: FarmState,
  input: {
    readonly structureId: string;
    readonly conditionGain: number;
    /**
     * Worked acres of the completed order. When supplied the gain is priced
     * from the published per-acre rate instead of the legacy flat label, so a
     * one-acre job cannot restore a whole structure.
     */
    readonly acres?: number;
    readonly machineId: string | null;
    readonly workOrderId: string;
    readonly clock: SimClock;
  },
): {
  readonly state: FarmState;
  readonly applied: boolean;
  readonly conditionGainApplied: number;
  readonly resaleUpliftCents: number;
  readonly constructionCostCents: number;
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
      constructionCostCents: 0,
    };
  }
  const gain =
    input.acres === undefined
      ? Math.max(0, Math.min(100, input.conditionGain))
      : structureConstructConditionGainPct(input.acres);
  // Multiple construct orders may run in one crop year; the per-year total is
  // bounded so restoration is not throttled to +10/yr and cannot loop forever.
  const yearGainUsed =
    structure.constructYearIndex === input.clock.yearIndex
      ? (structure.constructGainYearPct ?? 0)
      : 0;
  const allowedGain = Math.min(
    gain,
    Math.max(0, STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT - yearGainUsed),
  );
  if (
    allowedGain <= 0 ||
    structure.condition >= 100 ||
    structure.lastConstructWorkOrderId === input.workOrderId
  ) {
    return {
      state,
      applied: false,
      conditionGainApplied: 0,
      resaleUpliftCents: 0,
      constructionCostCents: 0,
    };
  }
  const condition = Math.min(100, structure.condition + allowedGain);
  const gainApplied = condition - structure.condition;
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
    constructGainYearPct: yearGainUsed + gainApplied,
    constructDay: input.clock.day,
    constructReady: input.machineId !== null,
  };
  const uplift = resaleValueCents - structure.resaleValueCents;
  // Construction is paid work, not a free NAV mint: charge the restored
  // condition share from the same full-condition basis that prices the asset,
  // so a completed job can never green more NAV than it costs.
  const constructionCostCents = Math.max(
    0,
    Math.round((basis * gainApplied) / 100),
  );
  const ledger =
    constructionCostCents > 0
      ? postLedgerEntry(
          state.ledger,
          input.clock,
          `Structure construction ${input.structureId}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: constructionCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: constructionCostCents,
            },
          ],
        )
      : state.ledger;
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
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures,
      ...(clearedAssets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: {
                ...state.extendedSystems?.infrastructure,
                assets: clearedAssets,
              },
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
    conditionGainApplied: gainApplied,
    resaleUpliftCents: uplift,
    constructionCostCents,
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
  throughYearIndex = state.clock.yearIndex,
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
      floodProtectedYearIndex: throughYearIndex,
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
      floodProtectedYearIndex: throughYearIndex,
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
      floodProtectedYearIndex: throughYearIndex,
    };
  });
  const dryer = state.dryer;
  const protectedDryer =
    dryer !== undefined &&
    targets.has(dryer.id) &&
    dryer.floodProtectedThroughDay === undefined
      ? {
          ...dryer,
          floodProtectedThroughDay: throughDay,
          floodProtectedYearIndex: throughYearIndex,
        }
      : dryer;
  return {
    state: {
      ...state,
      machinery: { machines },
      structures,
      ...(protectedDryer === undefined ? {} : { dryer: protectedDryer }),
      ...(protectedAssets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: {
                ...state.extendedSystems?.infrastructure,
                assets: protectedAssets,
              },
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
  readonly spoiledLotIds: readonly string[];
  readonly coldStoreContentsLossCents: number;
} {
  const coldStoreDamagedIds: string[] = [];
  const spoiledLotIds: string[] = [];
  let coldStoreContentsLossCents = 0;
  const coldStoreContentsLossPct = new Map<string, number>();
  const damagePct = Math.round(
    Math.min(
      MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
      Math.max(0, severity) * MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
    ),
  );
  if (damagePct <= 0) {
    return {
      state,
      damagedIds: [],
      coldStoreDamagedIds,
      spoiledLotIds,
      coldStoreContentsLossCents,
    };
  }
  const exposurePctFor = (fieldId: string | undefined): number =>
    Math.min(
      MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
      damagePct + floodRunoffExposureBonusPct(state, fieldId),
    );
  const damagedIds: string[] = [];
  const machines = state.machinery.machines.map((machine) => {
    const wasProtected = floodProtectionActive({
      protectedFlag: machine.floodSafe === true,
      ...(machine.floodProtectedThroughDay === undefined
        ? {}
        : { throughDay: machine.floodProtectedThroughDay }),
      ...(machine.floodProtectedYearIndex === undefined
        ? {}
        : { stampedYearIndex: machine.floodProtectedYearIndex }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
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
    const machineFieldId = [...state.workOrders]
      .reverse()
      .find((order) => order.machineId === machine.machineId)?.fieldId;
    const condition = Math.max(
      0,
      machine.condition - exposurePctFor(machineFieldId),
    );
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
    const wasProtected = floodProtectionActive({
      protectedFlag: structure.floodProtected === true,
      ...(structure.floodProtectedThroughDay === undefined
        ? {}
        : { throughDay: structure.floodProtectedThroughDay }),
      ...(structure.floodProtectedYearIndex === undefined
        ? {}
        : { stampedYearIndex: structure.floodProtectedYearIndex }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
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
    const structureFieldId = state.fields.find(
      (field) =>
        structure.id.includes(field.id) || structure.name.includes(field.id),
    )?.id;
    const localDamagePct = exposurePctFor(structureFieldId);
    const exposurePct = coldStore
      ? Math.max(1, Math.round(localDamagePct * COLD_STORE_FLOOD_DAMAGE_FACTOR))
      : localDamagePct;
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
      coldStoreContentsLossPct.set(
        structure.id,
        Math.round(
          COLD_STORE_CONTENTS_FLOOD_LOSS_PCT *
            (1 - COLD_STORE_FLOOD_PROTECTION_FACTOR),
        ),
      );
      return {
        ...applyStructureConditionWrite(
          cleared,
          Math.max(0, structure.condition - protectedPct),
        ),
        stormDamagePct: accumulatedStormDamagePct(
          structure.stormDamagePct,
          protectedPct,
          100 - Math.max(0, structure.condition - protectedPct),
        ),
        lastStormDamageDay: clock.day,
        cause: 'flood',
        lastFloodDamageYearIndex: clock.yearIndex,
        lastFloodDamageEventId: eventId,
      };
    }
    damagedIds.push(structure.id);
    if (coldStore) {
      coldStoreDamagedIds.push(structure.id);
      coldStoreContentsLossPct.set(
        structure.id,
        COLD_STORE_CONTENTS_FLOOD_LOSS_PCT,
      );
    }
    const condition = Math.max(0, structure.condition - exposurePct);
    return {
      ...applyStructureConditionWrite(cleared, condition),
      stormDamagePct: accumulatedStormDamagePct(
        structure.stormDamagePct,
        exposurePct,
        100 - condition,
      ),
      lastStormDamageDay: clock.day,
      cause: 'flood',
      lastFloodDamageYearIndex: clock.yearIndex,
      lastFloodDamageEventId: eventId,
    };
  });
  const originalAssets = state.extendedSystems?.infrastructure?.assets;
  const assets = originalAssets?.map((asset) => {
    const wasProtected = floodProtectionActive({
      protectedFlag: asset.floodProtected === true,
      ...(asset.floodProtectedThroughDay === undefined
        ? {}
        : { throughDay: asset.floodProtectedThroughDay }),
      ...(asset.floodProtectedYearIndex === undefined
        ? {}
        : { stampedYearIndex: asset.floodProtectedYearIndex }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    let cleared = asset;
    if (asset.floodProtected === true) {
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
    const localDamagePct = exposurePctFor(asset.fieldId);
    const conditionPct = Math.max(0, asset.conditionPct - localDamagePct);
    return {
      ...cleared,
      conditionPct,
      stormDamagePct: accumulatedStormDamagePct(
        asset.stormDamagePct,
        localDamagePct,
        100 - conditionPct,
      ),
      lastStormDamageDay: clock.day,
      cause: 'flood',
      lastFloodDamageYearIndex: clock.yearIndex,
      lastFloodDamageEventId: eventId,
      ...failedAssetStamp(asset, conditionPct, clock),
    };
  });
  const coldStoreLoss = applyColdStoreContentsFloodLoss(
    state.inventory,
    coldStoreContentsLossPct,
  );
  spoiledLotIds.push(...coldStoreLoss.spoiledLotIds);
  coldStoreContentsLossCents += coldStoreLoss.lossCents;
  const inventory = coldStoreLoss.inventory;
  const changed =
    damagedIds.length > 0 ||
    inventory !== state.inventory ||
    machines.some(
      (machine, index) => machine !== state.machinery.machines[index],
    ) ||
    structures.some(
      (structure, index) => structure !== state.structures[index],
    ) ||
    assets?.some((asset, index) => asset !== originalAssets?.[index]) === true;
  if (!changed) {
    return {
      state,
      damagedIds,
      coldStoreDamagedIds,
      spoiledLotIds,
      coldStoreContentsLossCents,
    };
  }
  const coldStoreNote =
    coldStoreDamagedIds.length === 0 && coldStoreContentsLossCents === 0
      ? ''
      : `; cold stores damaged: ${coldStoreDamagedIds.join(', ') || 'none'} (${spoiledLotIds.length} stored lot(s) spoiled, ${coldStoreContentsLossCents}c)`;
  const floodDryer = state.dryer;
  let nextDryer = floodDryer;
  if (floodDryer !== undefined) {
    const wasProtected = floodProtectionActive({
      protectedFlag: false,
      ...(floodDryer.floodProtectedThroughDay === undefined
        ? {}
        : { throughDay: floodDryer.floodProtectedThroughDay }),
      ...(floodDryer.floodProtectedYearIndex === undefined
        ? {}
        : { stampedYearIndex: floodDryer.floodProtectedYearIndex }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    if (wasProtected) {
      const {
        floodProtectedThroughDay: _through,
        floodProtectedYearIndex: _year,
        ...rest
      } = floodDryer;
      void _through;
      void _year;
      nextDryer = rest;
    } else if (floodDryer.lastStormDamageEventId !== eventId) {
      const priorCondition = floodDryer.conditionPct ?? 100;
      const conditionPct = Math.max(0, priorCondition - damagePct);
      if (conditionPct < priorCondition) {
        damagedIds.push(floodDryer.id);
        nextDryer = {
          ...floodDryer,
          conditionPct,
          stormDamagePct: accumulatedStormDamagePct(
            floodDryer.stormDamagePct,
            damagePct,
            100 - conditionPct,
          ),
          lastStormDamageDay: clock.day,
          lastStormDamageEventId: eventId,
          cause: 'flood',
          ...(conditionPct <= 0 ? { outOfService: true } : {}),
        };
      }
    }
  }
  return {
    state: finalizeInfrastructureMutation({
      ...state,
      inventory,
      machinery: { machines },
      structures,
      ...(nextDryer === undefined ? {} : { dryer: nextDryer }),
      ...(assets === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: {
                ...state.extendedSystems?.infrastructure,
                assets,
              },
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
                message: `Flood exposed ${damagedIds.length} unprotected asset(s)${coldStoreNote}; use protect_flood_assets before the next night`,
              },
            ],
          }),
    }),
    damagedIds,
    coldStoreDamagedIds,
    spoiledLotIds,
    coldStoreContentsLossCents,
  };
}

/**
 * Spoil a bounded share of inventory held inside flood-damaged cold stores.
 * Purpose: floodwater entering a cold store writes down stored contents, not
 * only the building. Owner: infrastructure/flood exposure. Sync: only lots
 * stamped to a damaged cold-store structure are touched.
 */
function applyColdStoreContentsFloodLoss(
  inventory: FarmState['inventory'],
  lossPctByStructureId: ReadonlyMap<string, number>,
): {
  readonly inventory: FarmState['inventory'];
  readonly spoiledLotIds: readonly string[];
  readonly lossCents: number;
} {
  if (lossPctByStructureId.size === 0) {
    return { inventory, spoiledLotIds: [], lossCents: 0 };
  }
  const spoiledLotIds: string[] = [];
  let lossCents = 0;
  let changed = false;
  const mapped = inventory.map((lot) => {
    const structureId = lot.storageStructureId;
    if (structureId === undefined || structureId === null) return lot;
    const lossPct = lossPctByStructureId.get(structureId) ?? 0;
    if (lossPct <= 0) return lot;
    const keep = (100 - lossPct) / 100;
    const quantity = Math.max(0, Math.round(lot.quantity * keep * 100) / 100);
    const valueCents = Math.max(0, Math.round(lot.valueCents * keep));
    const written = lot.valueCents - valueCents;
    if (quantity === lot.quantity && valueCents === lot.valueCents) return lot;
    changed = true;
    spoiledLotIds.push(lot.id);
    lossCents += written;
    return { ...lot, quantity, valueCents };
  });
  if (!changed) return { inventory, spoiledLotIds, lossCents };
  return {
    inventory: mapped,
    spoiledLotIds,
    lossCents,
  };
}

/** Dust-load index at/above which a bin/silo entry carries an advisory warning. */
export const STORAGE_DUST_ADVISORY_THRESHOLD = 40;

/**
 * Dust-load index at/above which bin/silo entry is refused until cleanup.
 * Purpose: mirrors the confined-space loss threshold in `bin-entry.ts` so the
 * refusal gate and the dust/fire loss gate can never disagree. Owner:
 * infrastructure; Sync: keep aligned with `BIN_DUST_FIRE_LOSS_THRESHOLD`.
 */
export const STORAGE_DUST_REFUSAL_THRESHOLD = 60;

/** Bounded priced cleanup that resets the bin/silo dust-sweep clock. */
export const STORAGE_DUST_CLEANUP_COST_CENTS = 7_500;

/** Dust-load points forgiven while a priced sweep stamp is fresh. */
export const STORAGE_DUST_SWEEP_CREDIT_PCT = 25;

/** Nights a dust sweep stays fresh before loads read full again. */
export const STORAGE_DUST_SWEEP_WINDOW_DAYS = 7;

/** Maximum structure-condition points lost in one bounded dust explosion. */
export const STORAGE_EXPLOSION_MAX_CONDITION_LOSS_PCT = 25;

/** Maximum share of a stored lot destroyed in one bounded dust explosion. */
export const STORAGE_EXPLOSION_MAX_LOT_LOSS_SHARE = 0.1;

/** Cap on the nightly dust-explosion draw for one structure. */
export const STORAGE_EXPLOSION_NIGHTLY_CHANCE_CAP = 0.05;

/**
 * Bounded flat third-party/cleanup liability posted per dust explosion.
 * Provisional `estimate/low`: a real liability schedule is uncalibrated, so
 * the seam posts one published flat amount instead of a caller figure.
 */
export const STORAGE_EXPLOSION_LIABILITY_CENTS = 25_000;

/** Observable notice codes for the storage-combustion seam. */
export const STORAGE_DUST_WARNING_CODE = 'STORAGE_DUST_WARNING';
export const STORAGE_EXPLOSION_CODE = 'STORAGE_EXPLOSION';
export const STORAGE_ENTRY_REFUSED_CODE = 'STORAGE_ENTRY_REFUSED';
export const STORAGE_HEATING_CONTAGION_CODE = 'STORAGE_HEATING_CONTAGION';
export const BALE_COMBUSTION_WARNING_CODE = 'BALE_COMBUSTION_WARNING';
export const BALE_FIRE_SPREAD_CODE = 'BALE_FIRE_SPREAD';
export const DRAINAGE_RUNOFF_PERSISTED_CODE = 'DRAINAGE_RUNOFF_PERSISTED';

/** Condition points lost from a barn/shed structure in one bale-fire spread. */
export const BALE_FIRE_SPREAD_CONDITION_LOSS_PCT = 5;

/** Bounded flat liability posted per bale-fire spread to a structure. */
export const BALE_FIRE_SPREAD_LIABILITY_CENTS = 10_000;

/** Cap on the nightly bale-fire spread draw for one structure. */
export const BALE_FIRE_NIGHTLY_CHANCE_CAP = 0.05;

/**
 * Pure dust-load index 0..100 for the lots in one bin/silo.
 * Purpose: moisture, wet holding and oilseed handling raise the suspended
 * dust/fines load that feeds a dust explosion; the index is state-derived,
 * never caller-supplied. Owner: infrastructure; Sync: thresholds above mirror
 * the bin-entry advisory/loss gates.
 */
export function storageDustLoadPct(
  lots: readonly {
    readonly moisturePct?: number | null;
    readonly wetHoldingHours?: number;
    readonly storageQuality?: { readonly handlingClass?: string } | undefined;
  }[],
): number {
  let load = 0;
  for (const lot of lots) {
    const moisture =
      typeof lot.moisturePct === 'number' && Number.isFinite(lot.moisturePct)
        ? lot.moisturePct
        : 14;
    load = Math.max(
      load,
      Math.max(0, Math.min(70, (moisture - 14) * 6)) +
        (lot.wetHoldingHours !== undefined && lot.wetHoldingHours > 24
          ? 15
          : 0) +
        (lot.storageQuality?.handlingClass === 'oilseed' ? 10 : 0),
    );
  }
  return Math.max(0, Math.min(100, Math.round(load)));
}

/** Lots physically held in a structure. */
function lotsInStructure(
  state: FarmState,
  structureId: string,
): FarmState['inventory'] {
  return state.inventory.filter(
    (lot) => lot.storageStructureId === structureId,
  );
}

/** Nights since a dust-sweep stamp; Infinity when never swept. */
function nightsSinceDustSweep(state: FarmState, structureId: string): number {
  const structure = state.structures.find((item) => item.id === structureId);
  const assetId = structure?.infrastructureAssetId ?? structureId;
  const asset = (state.extendedSystems?.infrastructure?.assets ?? []).find(
    (candidate) => candidate.id === assetId,
  );
  if (
    asset?.lastDustSweepYearIndex === undefined ||
    asset?.lastDustSweepDay === undefined
  ) {
    return Number.POSITIVE_INFINITY;
  }
  return (
    state.clock.yearIndex * 365 +
    state.clock.day -
    (asset.lastDustSweepYearIndex * 365 + asset.lastDustSweepDay)
  );
}

/**
 * Dust-load state for one bin/silo with the priced-sweep credit applied.
 * Purpose: the single observable behind refusal, warning and explosion draws;
 * a fresh priced sweep forgives a bounded credit, otherwise loads read full.
 */
export function storageDustStatus(
  state: FarmState,
  structureId: string,
): {
  readonly structureId: string;
  readonly dustLoadPct: number;
  readonly advisory: boolean;
  readonly refusal: boolean;
  readonly lotCount: number;
  readonly enablingTool: 'manage_storage';
} {
  const lots = lotsInStructure(state, structureId);
  const sweepFresh =
    nightsSinceDustSweep(state, structureId) <= STORAGE_DUST_SWEEP_WINDOW_DAYS;
  const dustLoadPct = Math.max(
    0,
    storageDustLoadPct(lots) - (sweepFresh ? STORAGE_DUST_SWEEP_CREDIT_PCT : 0),
  );
  return {
    structureId,
    dustLoadPct,
    advisory: dustLoadPct >= STORAGE_DUST_ADVISORY_THRESHOLD,
    refusal: dustLoadPct >= STORAGE_DUST_REFUSAL_THRESHOLD,
    lotCount: lots.length,
    enablingTool: 'manage_storage',
  };
}

/** Caller-independent confined-space inputs consumed by entry authorization. */
export interface StorageEntrySafety {
  readonly oxygenPct: number;
  readonly crustedGrain: boolean;
  readonly harnessUsed: boolean;
  readonly standbyObserver: boolean;
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Storage logistics and market settlement]]
/**
 * Bin/silo entry authorization binding `binEntryAllowed` to storage state: both the
 * confined-space gate and a serviceable dust load must pass, or entry is refused.
 */
export function authorizeStorageEntry(
  state: FarmState,
  structureId: string,
  safety: StorageEntrySafety,
  clock: SimClock,
):
  | {
      readonly allowed: true;
      readonly state: FarmState;
      readonly dustLoadPct: number;
    }
  | {
      readonly allowed: false;
      readonly state: FarmState;
      readonly code: typeof STORAGE_ENTRY_REFUSED_CODE;
      readonly reasons: readonly string[];
      readonly dustLoadPct: number;
    } {
  const gate = binEntryAllowed(
    safety.oxygenPct,
    safety.crustedGrain,
    safety.harnessUsed,
    safety.standbyObserver,
  );
  const dust = storageDustStatus(state, structureId);
  const reasons = [
    ...gate.reasons,
    ...(dust.refusal
      ? [
          `dust load ${dust.dustLoadPct} at/above refusal ${STORAGE_DUST_REFUSAL_THRESHOLD}; clean before entry`,
        ]
      : []),
  ];
  if (gate.allowed && !dust.refusal) {
    if (dust.advisory) {
      return {
        allowed: true,
        state: {
          ...state,
          notices: [
            ...state.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-${STORAGE_DUST_WARNING_CODE}-${clock.yearIndex}-${clock.day}-${structureId}`,
                state.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: STORAGE_DUST_WARNING_CODE,
              message: `Dust load ${dust.dustLoadPct} in ${structureId}: ventilate and schedule a cleanup before the next entry; use manage_storage clean_bin`,
              enablingTool: 'manage_storage',
            },
          ],
        },
        dustLoadPct: dust.dustLoadPct,
      };
    }
    return { allowed: true, state, dustLoadPct: dust.dustLoadPct };
  }
  return {
    allowed: false,
    state: {
      ...state,
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-${STORAGE_ENTRY_REFUSED_CODE}-${clock.yearIndex}-${clock.day}-${structureId}`,
            state.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: STORAGE_ENTRY_REFUSED_CODE,
          message: `Entry to ${structureId} refused (${reasons.join('; ')}); use manage_storage clean_bin or repair_infrastructure_asset`,
          enablingTool: 'manage_storage',
        },
      ],
    },
    code: STORAGE_ENTRY_REFUSED_CODE,
    reasons,
    dustLoadPct: dust.dustLoadPct,
  };
}

/**
 * Priced dust cleanup for a bin/silo: posts the bounded fee and stamps the sweep
 * clock credited for one week, the non-repair path back to service.
 */
export function cleanStorageStructure(
  state: FarmState,
  structureId: string,
  clock: SimClock,
): {
  readonly state: FarmState;
  readonly cleaned: boolean;
  readonly costCents: number;
} {
  const structure = state.structures.find((item) => item.id === structureId);
  const assetId = structure?.infrastructureAssetId ?? structureId;
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const index = assets.findIndex((asset) => asset.id === assetId);
  if (index < 0) return { state, cleaned: false, costCents: 0 };
  if (state.finance.cashCents < STORAGE_DUST_CLEANUP_COST_CENTS) {
    return { state, cleaned: false, costCents: 0 };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Storage dust cleanup ${structureId}`,
    [
      {
        accountId: 'storage',
        direction: 'debit',
        amountCents: STORAGE_DUST_CLEANUP_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: STORAGE_DUST_CLEANUP_COST_CENTS,
      },
    ],
  );
  const updated = [...assets];
  const existing = updated[index];
  if (existing === undefined) return { state, cleaned: false, costCents: 0 };
  updated[index] = {
    ...existing,
    lastDustSweepYearIndex: clock.yearIndex,
    lastDustSweepDay: clock.day,
  };
  return {
    state: finalizeInfrastructureMutation({
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: updated,
        },
      },
    }),
    cleaned: true,
    costCents: STORAGE_DUST_CLEANUP_COST_CENTS,
  };
}

/**
 * Bounded dust-explosion caller for one bin/silo: a capped nightly draw can damage the
 * structure and lots, record an incident and post liability, all recoverable.
 */
export function applyStorageExplosion(
  state: FarmState,
  input: {
    readonly structureId: string;
    readonly clock: SimClock;
    readonly seed: string;
  },
): {
  readonly state: FarmState;
  readonly exploded: boolean;
  readonly dustLoadPct: number;
  readonly conditionLossPct: number;
  readonly liabilityCents: number;
} {
  const dust = storageDustStatus(state, input.structureId);
  if (!dust.refusal) {
    return {
      state,
      exploded: false,
      dustLoadPct: dust.dustLoadPct,
      conditionLossPct: 0,
      liabilityCents: 0,
    };
  }
  const chance = Math.min(
    STORAGE_EXPLOSION_NIGHTLY_CHANCE_CAP,
    0.01 +
      Math.max(0, dust.dustLoadPct - STORAGE_DUST_REFUSAL_THRESHOLD) * 0.002,
  );
  const draw = uniform(
    input.seed,
    'events',
    input.clock.day,
    `storage-explosion:${input.structureId}`,
    0,
  );
  if (!(draw < chance)) {
    return {
      state,
      exploded: false,
      dustLoadPct: dust.dustLoadPct,
      conditionLossPct: 0,
      liabilityCents: 0,
    };
  }
  const conditionLossPct = Math.max(
    5,
    Math.min(
      STORAGE_EXPLOSION_MAX_CONDITION_LOSS_PCT,
      Math.round(dust.dustLoadPct / 5),
    ),
  );
  const lotShare = Math.min(
    STORAGE_EXPLOSION_MAX_LOT_LOSS_SHARE,
    0.02 + dust.dustLoadPct / 1000,
  );
  let inventory = state.inventory;
  let lossCents = 0;
  for (const lot of lotsInStructure(state, input.structureId)) {
    const quantityLoss = Math.min(
      lot.quantity,
      Math.max(0, Math.floor(lot.quantity * lotShare)),
    );
    const valueLoss = Math.min(
      lot.valueCents,
      Math.max(0, Math.round(lot.valueCents * lotShare)),
    );
    if (quantityLoss <= 0 && valueLoss <= 0) continue;
    lossCents += valueLoss;
    inventory = inventory.map((candidate) =>
      candidate.id === lot.id
        ? {
            ...candidate,
            quantity: Math.max(0, candidate.quantity - quantityLoss),
            valueCents: candidate.valueCents - valueLoss,
            grade: 'smoke_damaged',
          }
        : candidate,
    );
  }
  const structures = state.structures.map((structure) =>
    structure.id === input.structureId
      ? {
          ...applyStructureConditionWrite(
            structure,
            Math.max(0, structure.condition - conditionLossPct),
          ),
          stormDamagePct: conditionLossPct,
          lastStormDamageDay: input.clock.day,
          cause: 'storage_explosion',
        }
      : structure,
  );
  const assets = (state.extendedSystems?.infrastructure?.assets ?? []).map(
    (asset) => {
      const structure = state.structures.find(
        (item) => item.id === input.structureId,
      );
      const linkedId = structure?.infrastructureAssetId ?? input.structureId;
      if (asset.id !== linkedId) return asset;
      const conditionPct = Math.max(0, asset.conditionPct - conditionLossPct);
      return {
        ...asset,
        conditionPct,
        ...(conditionPct <= STRUCTURE_FAILED_CONDITION_PCT
          ? {
              failed: true,
              failedYearIndex: input.clock.yearIndex,
              failedDay: input.clock.day,
            }
          : {}),
      };
    },
  );
  let ledger = state.ledger;
  if (lossCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      input.clock,
      `Storage explosion loss ${input.structureId}`,
      [
        { accountId: 'losses', direction: 'debit', amountCents: lossCents },
        { accountId: 'inventory', direction: 'credit', amountCents: lossCents },
      ],
    );
  }
  ledger = postLedgerEntry(
    ledger,
    input.clock,
    `Storage explosion liability ${input.structureId}`,
    [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: STORAGE_EXPLOSION_LIABILITY_CENTS,
      },
      {
        accountId: 'accounts_payable',
        direction: 'credit',
        amountCents: STORAGE_EXPLOSION_LIABILITY_CENTS,
      },
    ],
  );
  const withLosses: FarmState = finalizeInfrastructureMutation({
    ...state,
    inventory,
    structures,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets,
      },
    },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-${STORAGE_EXPLOSION_CODE}-${input.clock.yearIndex}-${input.clock.day}-${input.structureId}`,
          state.notices,
        ),
        day: input.clock.day,
        yearIndex: input.clock.yearIndex,
        phase: input.clock.phase,
        code: STORAGE_EXPLOSION_CODE,
        message:
          `Dust explosion in ${input.structureId}: ${conditionLossPct}pts structure damage, ` +
          `${lossCents}c lot loss; use repair_structure and repair_infrastructure_asset, then cleanStorageStructure`,
        enablingTool: 'repair_infrastructure_asset',
      },
    ],
  });
  return {
    state: recordSafetyIncident(withLosses, {
      category: 'storage_explosion',
      detail: `dust explosion in ${input.structureId} at dust load ${dust.dustLoadPct}`,
    }),
    exploded: true,
    dustLoadPct: dust.dustLoadPct,
    conditionLossPct,
    liabilityCents: STORAGE_EXPLOSION_LIABILITY_CENTS,
  };
}

/** Litres per US gallon for dryer fuel conversions. */
const DRYER_LITRES_PER_GALLON = 3.785411784;

/** Provisional on-farm dryer fuel rate (L/bu/point) derived from the published gal rate. Lazily evaluated to avoid a module-cycle TDZ read (drying -> crop-quality -> this module). */
export function dryerProvisionalFuelLitresPerBu(): number {
  return DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON;
}

/** Priced dryer service restoring a worn/out-of-service dryer. */
export const DRYER_SERVICE_COST_CENTS = 15_000;

/**
 * Engine-owned acquisition basis for the on-farm grain dryer (GD-01).
 * `manage_storage action=build_dryer` spends this once, stamps the resale
 * basis and condition, and is the only production writer that creates a
 * persisted `state.dryer` from an empty opening state.
 */
export const DRYER_BUILD_SPEC = {
  id: 'dryer-on-farm',
  costCents: 1_200_000,
  ownerHours: 8,
  fullResaleValueCents: 1_000_000,
} as const;

/** Per-hour condition loss while the dryer is actually running. */
export const DRYER_WEAR_PCT_PER_HOUR = 0.1;

/** Lowest condition that raises the pre-failure observation alert. */
export const DRYER_CONDITION_WARNING_PCT = 25;

/** Deterministic 0..1 draw from a text key (no engine RNG state). */
function dryerRoll01(key: string): number {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 100_000) / 100_000;
}

/**
 * Applies running-hour wear and a seeded breakdown roll to a persisted dryer
 * (GD-03). Purpose: condition loss and mid-run failure were previously
 * unreachable because no writer ever changed `conditionPct`; the same seeded
 * draw per run key keeps a replay deterministic. Owner: drying asset wear.
 */
export function applyDryerRuntimeWear(
  dryer: NonNullable<FarmState['dryer']>,
  hours: number,
  input: { readonly key: string; readonly seed?: string },
): {
  readonly dryer: NonNullable<FarmState['dryer']>;
  readonly breakdown: boolean;
} {
  if (!Number.isFinite(hours) || hours <= 0) {
    return { dryer, breakdown: false };
  }
  const priorCondition = dryer.conditionPct ?? 100;
  const conditionPct = Math.max(
    0,
    Math.round((priorCondition - hours * DRYER_WEAR_PCT_PER_HOUR) * 100) / 100,
  );
  const risk = Math.min(
    1,
    0.01 + Math.max(0, 100 - conditionPct) / 1000 + hours / 5000,
  );
  const roll = dryerRoll01(`${input.seed ?? ''}:${input.key}`);
  const breakdown = conditionPct <= 0 || roll < risk;
  return {
    dryer: {
      ...dryer,
      conditionPct,
      ...(breakdown ? { outOfService: true, breakdownEventId: input.key } : {}),
    },
    breakdown,
  };
}

/** Provisional commercial-drying fee band for dryer overflow (estimate/low). */
export const DRYER_OVERFLOW_COMMERCIAL_SCHEDULE = {
  baseCentsPerBu: 8,
  perPointCentsPerBu: 2,
  handlingCentsPerBu: 2,
} as const;

/** Where dryer overflow goes when the on-farm batch cannot take it. */
export type DryerOverflowDisposition =
  | 'none'
  | 'wet_holding'
  | 'commercial_drying';

/**
 * Dryer batch capped by service, breakdown and fuel starvation; overflow waits in wet
 * holding or prices against the commercial schedule.
 */
export function dryerServiceAdjustedBatch(input: {
  readonly quantityBu: number;
  readonly moisturePct: number;
  readonly targetMoisturePct: number;
  readonly dryer?: FarmState['dryer'];
  readonly availableHours: number;
}): {
  readonly acceptedBu: number;
  readonly overflowBu: number;
  readonly overflowDisposition: DryerOverflowDisposition;
  readonly commercialFeeCents: number;
  readonly serviceFactor: number;
  readonly fuelStarved: boolean;
  readonly reasons: readonly string[];
} {
  const pointsRemoved = Math.max(
    0,
    input.moisturePct - input.targetMoisturePct,
  );
  const dryer = input.dryer;
  const serviceFactor =
    dryer === undefined
      ? 1
      : dryer.outOfService === true
        ? 0
        : Math.max(0, Math.min(1, (dryer.conditionPct ?? 100) / 100));
  if (serviceFactor <= 0) {
    return {
      acceptedBu: 0,
      overflowBu: Math.max(0, input.quantityBu),
      overflowDisposition: input.quantityBu > 0 ? 'wet_holding' : 'none',
      commercialFeeCents: 0,
      serviceFactor,
      fuelStarved: false,
      reasons: ['dryer_out_of_service'],
    };
  }
  const effectiveCapacityBuPerHour = Math.max(
    1,
    (dryer?.capacityBuPerHour ?? PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR) *
      serviceFactor,
  );
  const plan = planDryerBatch(
    Math.max(0, input.quantityBu),
    input.moisturePct,
    input.targetMoisturePct,
    {
      capacityBuPerHour: effectiveCapacityBuPerHour,
      fuelLitresPerBu:
        dryer?.fuelLitresPerBu ?? dryerProvisionalFuelLitresPerBu(),
    },
    Math.max(0, input.availableHours),
  );
  const fuelRateLPerBu =
    dryer?.fuelLitresPerBu ?? dryerProvisionalFuelLitresPerBu();
  const availableLitres =
    dryer?.fuelGallonsAvailable === undefined
      ? Number.POSITIVE_INFINITY
      : Math.max(0, dryer.fuelGallonsAvailable) * DRYER_LITRES_PER_GALLON;
  const fuelNeededL = plan.fuelLitres;
  if (
    pointsRemoved > 0 &&
    fuelRateLPerBu > 0 &&
    fuelNeededL > availableLitres
  ) {
    const affordableBu = Math.max(
      0,
      Math.floor(availableLitres / (fuelRateLPerBu * pointsRemoved)),
    );
    const acceptedBu = Math.min(plan.acceptedBu, affordableBu);
    const overflowBu = Math.max(0, input.quantityBu - acceptedBu);
    return {
      acceptedBu,
      overflowBu,
      overflowDisposition: overflowBu > 0 ? 'commercial_drying' : 'none',
      commercialFeeCents:
        overflowBu > 0
          ? commercialDryingFeeCents(
              overflowBu,
              pointsRemoved,
              DRYER_OVERFLOW_COMMERCIAL_SCHEDULE,
            )
          : 0,
      serviceFactor,
      fuelStarved: true,
      reasons: ['dryer_fuel_starved'],
    };
  }
  return {
    acceptedBu: plan.acceptedBu,
    overflowBu: plan.overflowBu,
    overflowDisposition: plan.overflowBu > 0 ? 'commercial_drying' : 'none',
    commercialFeeCents:
      plan.overflowBu > 0
        ? commercialDryingFeeCents(
            plan.overflowBu,
            pointsRemoved,
            DRYER_OVERFLOW_COMMERCIAL_SCHEDULE,
          )
        : 0,
    serviceFactor,
    fuelStarved: false,
    reasons: serviceFactor < 1 ? ['dryer_service_derated'] : [],
  };
}

/**
 * Pays one engine-quoted service call restoring the persisted dryer.
 * Purpose: gives breakdown/out-of-service a bounded priced recovery instead
 * of a free reset; fuel is metered separately and never topped up here.
 * Owner: infrastructure; Sync: the quote is the published constant above and
 * the posting is one balanced repairs/cash pair.
 */
export function serviceDryer(
  state: FarmState,
  clock: SimClock,
): {
  readonly state: FarmState;
  readonly serviced: boolean;
  readonly costCents: number;
} {
  const dryer = state.dryer;
  if (dryer === undefined) return { state, serviced: false, costCents: 0 };
  if (dryer.outOfService !== true && (dryer.conditionPct ?? 100) >= 100) {
    return { state, serviced: false, costCents: 0 };
  }
  if (state.finance.cashCents < DRYER_SERVICE_COST_CENTS) {
    return { state, serviced: false, costCents: 0 };
  }
  const ledger = postLedgerEntry(state.ledger, clock, 'Dryer service', [
    {
      accountId: 'repairs',
      direction: 'debit',
      amountCents: DRYER_SERVICE_COST_CENTS,
    },
    {
      accountId: 'cash',
      direction: 'credit',
      amountCents: DRYER_SERVICE_COST_CENTS,
    },
  ]);
  const { outOfService: _out, breakdownEventId: _break, ...rest } = dryer;
  void _out;
  void _break;
  return {
    state: {
      ...state,
      dryer: { ...rest, conditionPct: 100 },
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    serviced: true,
    costCents: DRYER_SERVICE_COST_CENTS,
  };
}

/** One named pump/well gate result shared by crop and stock-water orders. */
export interface PumpDependentGate {
  readonly blocked: boolean;
  readonly code: 'PUMP_DEPENDENT_BLOCKED';
  readonly fieldId?: string;
  readonly failedPumpAssetIds: readonly string[];
  readonly failedWellAssetIds: readonly string[];
  readonly enablingTool: 'repair_infrastructure_asset';
}

/**
 * Paired-unit pump gating: one authority blocking crop irrigation and stock water when
 * either the well or its pump has failed, naming one recovery.
 */
export function pumpDependentOrdersGate(
  state: FarmState,
  fieldId?: string,
): PumpDependentGate {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const inScope = (assetFieldId: string | undefined): boolean =>
    fieldId === undefined ||
    assetFieldId === undefined ||
    assetFieldId === fieldId;
  const failedPumpAssetIds = assets
    .filter(
      (asset) =>
        asset.kind === 'pump' &&
        asset.failed === true &&
        inScope(asset.fieldId),
    )
    .map((asset) => asset.id);
  const failedWellAssetIds = assets
    .filter(
      (asset) =>
        asset.kind === 'well' &&
        asset.failed === true &&
        inScope(asset.fieldId),
    )
    .map((asset) => asset.id);
  return {
    blocked: failedPumpAssetIds.length > 0 || failedWellAssetIds.length > 0,
    code: 'PUMP_DEPENDENT_BLOCKED',
    ...(fieldId === undefined ? {} : { fieldId }),
    failedPumpAssetIds,
    failedWellAssetIds,
    enablingTool: 'repair_infrastructure_asset',
  };
}

/**
 * Writes one FIFO-capped persisted runoff/contamination stamp for failed drainage so
 * recovery and liability can read what is still ponded.
 */
export function stampDrainageRunoff(
  state: FarmState,
  input: {
    readonly fieldId: string;
    readonly clock: SimClock;
    readonly waterMm?: number;
    readonly soilLossKgHa?: number;
    readonly source: DrainageRunoffStamp['source'];
    readonly spreadToFieldIds?: readonly string[];
  },
): FarmState {
  if (!state.fields.some((field) => field.id === input.fieldId)) return state;
  const spread = (input.spreadToFieldIds ?? []).filter(
    (id) =>
      id !== input.fieldId && state.fields.some((field) => field.id === id),
  );
  const waterMm = Math.max(
    0,
    Math.min(100, input.waterMm ?? DRAINAGE_RUNOFF_STAMP_WATER_MM),
  );
  const soilLossKgHa = Math.max(
    0,
    Math.min(5_000, input.soilLossKgHa ?? DRAINAGE_RUNOFF_STAMP_SOIL_KG_HA),
  );
  const stamp: DrainageRunoffStamp = {
    id: uniqueNoticeId(
      `RUNOFF-${input.clock.yearIndex}-${input.clock.day}-${input.fieldId}`,
      state.notices,
    ),
    fieldId: input.fieldId,
    yearIndex: input.clock.yearIndex,
    day: input.clock.day,
    waterMm,
    soilLossKgHa,
    source: input.source,
    spreadToFieldIds: [...spread],
  };
  const prior = state.extendedSystems?.infrastructure?.runoffStamps ?? [];
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: state.extendedSystems?.infrastructure?.assets ?? [],
        runoffStamps: [...prior, stamp].slice(-MAX_DRAINAGE_RUNOFF_STAMPS),
      },
    },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-${DRAINAGE_RUNOFF_PERSISTED_CODE}-${input.clock.yearIndex}-${input.clock.day}-${input.fieldId}`,
          state.notices,
        ),
        day: input.clock.day,
        yearIndex: input.clock.yearIndex,
        phase: input.clock.phase,
        code: DRAINAGE_RUNOFF_PERSISTED_CODE,
        message:
          `${input.source} on ${input.fieldId} persisted ${waterMm}mm water / ${soilLossKgHa}kg/ha soil` +
          (spread.length > 0 ? ` spreading to ${spread.join(', ')}` : '') +
          '; use repair_infrastructure_asset',
        enablingTool: 'repair_infrastructure_asset',
      },
    ],
  };
}

/** Persisted runoff stamps still ponded on a field (read-side authority). */
export function drainageRunoffStampsFor(
  state: FarmState,
  fieldId: string,
): readonly DrainageRunoffStamp[] {
  return (state.extendedSystems?.infrastructure?.runoffStamps ?? []).filter(
    (stamp) => stamp.fieldId === fieldId,
  );
}

/** Notice code for a paired pump/well failure reaching a live order at Night. */
export const PUMP_DEPENDENT_ORDER_BLOCKED_CODE = 'PUMP_DEPENDENT_ORDER_BLOCKED';

/**
 * Night reader for the paired pump/well order gate, emitting at most one notice per
 * field per day so a pump failing after dispatch is never silent.
 */
export function applyPumpDependentOrderExposure(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const fieldIds = new Set(
    state.workOrders
      .filter(
        (order) =>
          (order.status === 'active' || order.status === 'reserved') &&
          order.effectData?.kind === 'irrigate_field',
      )
      .map((order) => order.fieldId),
  );
  let next = state;
  for (const fieldId of fieldIds) {
    const gate = pumpDependentOrdersGate(next, fieldId);
    if (!gate.blocked) continue;
    const id = `NOTICE-${PUMP_DEPENDENT_ORDER_BLOCKED_CODE}-${clock.yearIndex}-${clock.day}-${fieldId}`;
    if (next.notices.some((notice) => notice.id === id)) continue;
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: gate.code,
          message:
            `Irrigation order on ${fieldId} is blocked by ${gate.failedPumpAssetIds.length} failed pump(s) ` +
            `and ${gate.failedWellAssetIds.length} failed well(s); use ${gate.enablingTool}`,
          enablingTool: gate.enablingTool,
        },
      ],
    };
  }
  return next;
}

/**
 * Bounded extra flood exposure from persisted drainage runoff on one field.
 * Purpose: a failed ditch/culvert leaves water ponded across Night ticks, so a
 * later flood on that field must not price the same asset as dry ground. Owner:
 * infrastructure; Sync: reads `drainageRunoffStampsFor`, caps the budget at
 * `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`, and never mutates the stamps.
 */
export function floodRunoffExposureBonusPct(
  state: FarmState,
  fieldId: string | undefined,
): number {
  if (fieldId === undefined) return 0;
  const waterMm = drainageRunoffStampsFor(state, fieldId).reduce(
    (total, stamp) => total + Math.max(0, stamp.waterMm),
    0,
  );
  return Math.max(
    0,
    Math.min(FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT, Math.round(waterMm / 2)),
  );
}

/**
 * Co-storage heating contagion plus bale-combustion spread for one Night: a heating lot
 * warms its neighbours and a wet bale threatens the structure itself.
 */
export function applyStorageCombustionNight(
  state: FarmState,
  clock: SimClock,
  seed?: string,
): FarmState {
  let next = state;
  let emitted: FarmState['notices'][number][] = [];
  for (const structure of next.structures) {
    const lots = lotsInStructure(next, structure.id);
    if (lots.length === 0) continue;
    // One temperature authority: each lot's own reading (or the published
    // provisional 20 C), shared with the Night loss and the event gate.
    const heatingIds = new Set(
      siloHeatingRiskLots(
        lots.map((lot) => ({
          id: lot.id,
          moisturePct: lot.moisturePct,
          wetHoldingHours: lot.wetHoldingHours,
          grainTemperatureC: lotBinTemperatureC(lot),
          storageQuality: lot.storageQuality,
        })),
      ),
    );
    const heating = lots.filter((lot) => heatingIds.has(lot.id));
    const spreadTargets = lots.filter(
      (lot) =>
        !heatingIds.has(lot.id) &&
        typeof lot.wetHoldingHours === 'number' &&
        lot.wetHoldingLimitHours !== undefined,
    );
    if (heating.length > 0 && spreadTargets.length > 0) {
      const heatedIds = new Set(heating.map((lot) => lot.id));
      const spreadIds = new Set(spreadTargets.map((lot) => lot.id));
      next = {
        ...next,
        inventory: next.inventory.map((lot) =>
          lot.storageStructureId === structure.id && spreadIds.has(lot.id)
            ? {
                ...lot,
                wetHoldingHours: (lot.wetHoldingHours ?? 0) + 6,
              }
            : lot,
        ),
      };
      emitted.push({
        id: uniqueNoticeId(
          `NOTICE-${STORAGE_HEATING_CONTAGION_CODE}-${clock.yearIndex}-${clock.day}-${structure.id}`,
          [...next.notices, ...emitted],
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: STORAGE_HEATING_CONTAGION_CODE,
        message: `Heating lot in ${structure.id} is warming ${spreadTargets.length} co-stored lot(s); aerate or dry now with manage_storage`,
        enablingTool: 'manage_storage',
      });
    }
    const isBarn =
      structure.id === 'barn' ||
      structure.id === 'machine_shed' ||
      structure.capacityUnit === 'sq_ft';
    if (!isBarn) continue;
    const wetBales = lots.filter((lot) => {
      const forageHandled =
        lot.productId === 'hay' ||
        lot.storageQuality?.handlingClass === 'forage';
      if (!forageHandled) return false;
      const moisture = lot.storageQuality?.moisturePct ?? lot.moisturePct;
      return (
        typeof moisture === 'number' &&
        moisture >= WET_BALING_SEVERE_MOISTURE_PCT
      );
    });
    if (wetBales.length === 0) continue;
    emitted.push({
      id: uniqueNoticeId(
        `NOTICE-${BALE_COMBUSTION_WARNING_CODE}-${clock.yearIndex}-${clock.day}-${structure.id}`,
        [...next.notices, ...emitted],
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: BALE_COMBUSTION_WARNING_CODE,
      message: `${wetBales.length} wet bale(s) in ${structure.id} carry combustion risk; move or sell with manage_forage before heat spreads`,
      enablingTool: 'manage_forage',
    });
    if (seed === undefined || seed.length === 0) continue;
    const worstMoisture = Math.max(
      ...wetBales.map(
        (lot) =>
          lot.storageQuality?.moisturePct ??
          lot.moisturePct ??
          WET_BALING_SEVERE_MOISTURE_PCT,
      ),
    );
    const chance = Math.min(
      BALE_FIRE_NIGHTLY_CHANCE_CAP,
      0.01 +
        Math.max(0, worstMoisture - WET_BALING_SEVERE_MOISTURE_PCT) * 0.005,
    );
    const draw = uniform(
      seed,
      'events',
      clock.day,
      `bale-spread:${structure.id}`,
      0,
    );
    if (!(draw < chance)) continue;
    const structures = next.structures.map((candidate) =>
      candidate.id === structure.id
        ? {
            ...applyStructureConditionWrite(
              candidate,
              Math.max(
                0,
                candidate.condition - BALE_FIRE_SPREAD_CONDITION_LOSS_PCT,
              ),
            ),
            stormDamagePct: BALE_FIRE_SPREAD_CONDITION_LOSS_PCT,
            lastStormDamageDay: clock.day,
            cause: 'bale_combustion_spread',
          }
        : candidate,
    );
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Bale combustion spread liability ${structure.id}`,
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: BALE_FIRE_SPREAD_LIABILITY_CENTS,
        },
        {
          accountId: 'accounts_payable',
          direction: 'credit',
          amountCents: BALE_FIRE_SPREAD_LIABILITY_CENTS,
        },
      ],
    );
    next = recordSafetyIncident(
      {
        ...next,
        structures,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        notices: [
          ...next.notices,
          ...emitted,
          {
            id: uniqueNoticeId(
              `NOTICE-${BALE_FIRE_SPREAD_CODE}-${clock.yearIndex}-${clock.day}-${structure.id}`,
              [...next.notices, ...emitted],
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: BALE_FIRE_SPREAD_CODE,
            message: `Wet-bale heat spread to ${structure.id}: ${BALE_FIRE_SPREAD_CONDITION_LOSS_PCT}pts structure damage plus liability; use repair_structure`,
            enablingTool: 'repair_structure',
          },
        ],
      },
      {
        category: 'bale_combustion_spread',
        detail: `wet-bale heat spread to ${structure.id}`,
      },
    );
    emitted = [];
  }
  if (emitted.length === 0) return next;
  return { ...next, notices: [...next.notices, ...emitted] };
}

/** Validates infrastructure and succession seams without changing them. */
export function assertInfrastructureState(state: FarmState): void {
  const assets = state.extendedSystems?.infrastructure?.assets;
  if (assets !== undefined) {
    if (!Array.isArray(assets) || assets.length > MAX_INFRASTRUCTURE_ASSETS) {
      throw new TypeError(
        `infrastructure assets must be a bounded array (at most ${MAX_INFRASTRUCTURE_ASSETS})`,
      );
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
      const boundedDatePair = (
        year: number | undefined,
        day: number | undefined,
        label: string,
      ): void => {
        if ((year === undefined) !== (day === undefined)) {
          throw new TypeError(
            `infrastructure asset ${asset.id} ${label} date is incomplete`,
          );
        }
        if (year === undefined || day === undefined) return;
        if (
          !Number.isSafeInteger(year) ||
          year < 0 ||
          year > state.clock.yearIndex ||
          !Number.isSafeInteger(day) ||
          day < 1 ||
          day > 365
        ) {
          throw new TypeError(
            `infrastructure asset ${asset.id} ${label} date is invalid`,
          );
        }
      };
      boundedDatePair(
        asset.lastInspectedYearIndex,
        asset.lastInspectedDay,
        'inspection',
      );
      boundedDatePair(
        asset.lastDustSweepYearIndex,
        asset.lastDustSweepDay,
        'dust sweep',
      );
      boundedDatePair(asset.lastWearYearIndex, asset.lastWearDay, 'wear');
      boundedDatePair(asset.failedYearIndex, asset.failedDay, 'failure');
      if (asset.failed === true && asset.failedDay === undefined) {
        throw new TypeError(
          `infrastructure asset ${asset.id} failure date is missing`,
        );
      }
      if (
        asset.registeredYearIndex !== undefined &&
        (!Number.isSafeInteger(asset.registeredYearIndex) ||
          asset.registeredYearIndex < 0 ||
          asset.registeredYearIndex > state.clock.yearIndex)
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} registration year is invalid`,
        );
      }
    }
  }
  const stamps = state.extendedSystems?.infrastructure?.runoffStamps;
  const stampFieldIds = new Set(state.fields.map((field) => field.id));
  if (stamps !== undefined) {
    if (!Array.isArray(stamps) || stamps.length > MAX_DRAINAGE_RUNOFF_STAMPS) {
      throw new TypeError('drainage runoff stamps must be a bounded array');
    }
    for (const stamp of stamps) {
      if (stamp.id.length === 0) {
        throw new TypeError('drainage runoff stamp id is blank');
      }
      if (!stampFieldIds.has(stamp.fieldId)) {
        throw new TypeError(
          `drainage runoff stamp references unknown field ${stamp.fieldId}`,
        );
      }
      if (
        !Number.isFinite(stamp.waterMm) ||
        stamp.waterMm < 0 ||
        !Number.isFinite(stamp.soilLossKgHa) ||
        stamp.soilLossKgHa < 0
      ) {
        throw new TypeError('drainage runoff stamp amounts are invalid');
      }
      if (
        stamp.source !== 'failed_drainage' &&
        stamp.source !== 'tile_blowout'
      ) {
        throw new TypeError('drainage runoff stamp source is invalid');
      }
      for (const spreadId of stamp.spreadToFieldIds) {
        if (!stampFieldIds.has(spreadId) || spreadId === stamp.fieldId) {
          throw new TypeError(
            `drainage runoff stamp spreads to unknown field ${spreadId}`,
          );
        }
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
  if (assets === undefined || assets.length === 0) {
    return applyPumpDependentOrderExposure(
      applyStorageNightTail(state, clock, seed, []),
      clock,
    );
  }
  const inspected = [...assets];
  // Monthly physical wear on healthy assets, on the structures-wear cadence:
  // an unattended asset must decay toward its annual inspection risk.
  if ((absoluteRunDay(clock.yearIndex, clock.day) + 1) % 30 === 0) {
    for (const [index, asset] of inspected.entries()) {
      if (asset.failed === true) continue;
      if (
        asset.lastWearYearIndex === clock.yearIndex &&
        asset.lastWearDay === clock.day
      ) {
        continue;
      }
      const worn =
        Math.round(
          (asset.conditionPct - INFRASTRUCTURE_MONTHLY_WEAR_PCT) * 10,
        ) / 10;
      if (worn >= asset.conditionPct) continue;
      inspected[index] = {
        ...asset,
        conditionPct: Math.max(0, worn),
        lastWearYearIndex: clock.yearIndex,
        lastWearDay: clock.day,
      };
    }
  }
  if (seed !== undefined && seed.length > 0) {
    for (const [index, asset] of inspected.entries()) {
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
  // Failure notices are once per asset per year, like due notices. Without the
  // stamp a failed asset would bury the notice stream every Night until it is
  // repaired; the stamp is cleared by the repair that ends the episode.
  const failureNoticeCandidates = inspected.filter(
    (asset) =>
      asset.failed === true &&
      asset.lastFailureNoticeYearIndex !== clock.yearIndex,
  );
  for (const asset of failureNoticeCandidates) {
    const index = inspected.findIndex((item) => item.id === asset.id);
    if (index >= 0) {
      inspected[index] = {
        ...asset,
        lastFailureNoticeYearIndex: clock.yearIndex,
      };
    }
  }
  const changed = inspected.some((asset, index) => asset !== assets[index]);
  const priorFailedIds = new Set(
    assets.filter((asset) => asset.failed === true).map((asset) => asset.id),
  );
  const newlyFailedDrainageFieldIds = inspected
    .filter(
      (asset) =>
        asset.failed === true &&
        !priorFailedIds.has(asset.id) &&
        (DRAINAGE_ASSET_KINDS as readonly string[]).includes(asset.kind) &&
        asset.fieldId !== undefined,
    )
    .map((asset) => asset.fieldId as string);
  const dueIds = new Set(dueCandidates.map((asset) => asset.id));
  const failureNoticeIds = new Set(
    failureNoticeCandidates.map((asset) => asset.id),
  );
  const flagged = inspected.filter(
    (asset) => failureNoticeIds.has(asset.id) || dueIds.has(asset.id),
  );
  const based =
    flagged.length === 0
      ? !changed
        ? state
        : finalizeInfrastructureMutation({
            ...state,
            extendedSystems: {
              ...state.extendedSystems,
              infrastructure: {
                ...state.extendedSystems?.infrastructure,
                assets: inspected,
              },
            },
          })
      : finalizeInfrastructureMutation({
          ...state,
          ...(changed
            ? {
                extendedSystems: {
                  ...state.extendedSystems,
                  infrastructure: {
                    ...state.extendedSystems?.infrastructure,
                    assets: inspected,
                  },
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
  return applyPumpDependentOrderExposure(
    applyStorageNightTail(based, clock, seed, newlyFailedDrainageFieldIds),
    clock,
  );
}

/**
 * Storage night tail: runoff persistence for newly failed drainage,
 * dust early-warning notices, bounded explosion draws, and co-storage /
 * bale-combustion spread. Purpose: one bounded tail keeps the failure,
 * combustion and runoff seams in a single Night pass without touching the
 * inspection/failure rolls above. Owner: infrastructure.
 */
function applyStorageNightTail(
  state: FarmState,
  clock: SimClock,
  seed: string | undefined,
  newlyFailedDrainageFieldIds: readonly string[],
): FarmState {
  let tailed = state;
  for (const fieldId of newlyFailedDrainageFieldIds) {
    tailed = stampDrainageRunoff(tailed, {
      fieldId,
      clock,
      source: 'failed_drainage',
    });
  }
  for (const structure of tailed.structures) {
    const dust = storageDustStatus(tailed, structure.id);
    if (!dust.advisory || dust.lotCount === 0) continue;
    const marker = `NOTICE-${STORAGE_DUST_WARNING_CODE}-${clock.yearIndex}-${clock.day}-${structure.id}`;
    if (tailed.notices.some((notice) => notice.id === marker)) continue;
    tailed = {
      ...tailed,
      notices: [
        ...tailed.notices,
        {
          id: uniqueNoticeId(marker, tailed.notices),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: STORAGE_DUST_WARNING_CODE,
          message:
            `Dust load ${dust.dustLoadPct} in ${structure.id} is at/above advisory ${STORAGE_DUST_ADVISORY_THRESHOLD}; ` +
            'ventilate and clean before the next entry; use manage_storage clean_bin',
          enablingTool: 'manage_storage',
        },
      ],
    };
  }
  if (seed !== undefined && seed.length > 0) {
    for (const structure of tailed.structures) {
      const dust = storageDustStatus(tailed, structure.id);
      if (!dust.refusal || dust.lotCount === 0) continue;
      tailed = applyStorageExplosion(tailed, {
        structureId: structure.id,
        clock,
        seed,
      }).state;
    }
  }
  return advanceStoragePestsNight(
    applyStorageCombustionNight(tailed, clock, seed),
    clock,
  );
}
