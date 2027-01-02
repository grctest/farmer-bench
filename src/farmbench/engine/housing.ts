/**
 * Housing and grazing systems: where animals live. Free-range vs indoor layers,
 * confinement vs pasture ruminants and paddock rotations get distinct costs,
 * welfare, disease, predation, quality and manure flows. Multiplier bands are
 * provisional estimates pending external review; no per-animal sensing here.
 */

import {
  CONFINED_OUTBREAK_MORTALITY_PER_DAY,
  FOX_RAID_TAKE_SHARE,
  HOUSING_FEED_MULTIPLIER,
  PASTURE_FORAGE_CEILING_KG_HA,
  RANGE_HEALTH_BONUS,
} from './housing-grazing.ts';
import type { InfrastructureAssetKind } from './infrastructure-assets.ts';
import { NOMINAL_FEED_VALUE_CENTS_PER_KG } from './livestock-reserves.ts';
import type { FarmState, HerdState } from './state/types.ts';

/** Housing systems covered by the Phase 2 §G guide matrix. */
export type HousingKind =
  | 'freerange'
  | 'pasture'
  | 'confinement'
  | 'freestall'
  | 'brooder'
  | 'pen';

// @lat: [[livestock-systems#Livestock systems#Housing and grazing]]
/** Shared housing kinds constant used across housing calculations. */
export const HOUSING_KINDS: readonly HousingKind[] = [
  'freerange',
  'pasture',
  'confinement',
  'freestall',
  'brooder',
  'pen',
];

/** Reconciled herd seams derived from a housing facility kind. */
export interface HerdHousingSeams {
  /** Ration heating / fox-raid seam ('confined' | 'range'). */
  readonly housing: 'confined' | 'range';
  /** Thermal-relief and cold-wet seam ('open' | 'windbreak' | 'shelter' | 'barn'). */
  readonly shelterKind: 'open' | 'windbreak' | 'shelter' | 'barn';
}

// @lat: [[community-welfare#Community and welfare#Housing and pasture]]
/**
 * One reconciled view of the three previously disconnected housing seams:
 * moving stock into a barn now changes ration heating, wind/cold relief and
 * fox-raid exposure together. `heated` marks a barn/paddock with a paid heater.
 */
export function herdHousingSeams(
  kind: HousingKind,
  heated = false,
): HerdHousingSeams {
  if (kind === 'freerange' || kind === 'pasture') {
    return { housing: 'range', shelterKind: heated ? 'shelter' : 'open' };
  }
  if (kind === 'pen') {
    return { housing: 'confined', shelterKind: heated ? 'barn' : 'windbreak' };
  }
  return { housing: 'confined', shelterKind: 'barn' };
}

/** Error codes owned by the housing tools. */
export const HOUSING_FULL = 'HOUSING_FULL';
/** Shared fence down constant used across housing calculations. */
export const FENCE_DOWN = 'FENCE_DOWN';
/** Paid repair cost for a broken paddock fence. */
export const FENCE_REPAIR_COST_CENTS = 1_500;

/** Provenance attached to every provisional §G band. */
export const HOUSING_PROVENANCE = {
  basis: 'estimate',
  review: 'M13-10',
} as const;

/** A named building, yard, or lot animals are assigned to. */
export interface HousingState {
  readonly id: string;
  readonly kind: HousingKind;
  /** Maximum head assignable. Positive safe integer. */
  readonly capacityHead: number;
  /** Footprint/lot acres when the kind has land (range/pasture). */
  readonly areaAcres?: number;
  readonly beddingKind?: string;
  readonly ventilation?: string;
  readonly predatorProofed?: boolean;
  /** Structural condition 0..100. */
  readonly condition: number;
  /** Catalog manure-facility id this pen was built to (when one was named). */
  readonly facilityId?: string;
  /**
   * Fixed structure whose floor area granted this pen's head capacity (the
   * barn). Purpose: a structure that is housing livestock must not be sold, and
   * once its backing structure is gone the pen offers no usable space. Owner:
   * housing; Sync: written by `create_housing`, read by `structureInUse` and
   * `move_herd`.
   */
  readonly structureId?: string;
  /** Concentrated-animal-feeding-operation flag from the facility catalog. */
  readonly isCfo?: boolean;
  /** Animal-unit factor from the facility catalog, used by MMP status. */
  readonly auFactor?: number;
}

/** A grazed paddock sheep/cattle rotate through. */
export interface PaddockState {
  readonly id: string;
  /** Paddock size; must be positive. */
  readonly acres: number;
  /** Standing forage kg/ha. */
  readonly forageKgHa: number;
  /** Degradable forage ceiling kg/ha; overgrazing lowers it, rest restores it. */
  readonly forageCeilingKgHa?: number;
  /** Undamaged reference ceiling kg/ha for recovery. */
  readonly forageCeilingMaxKgHa?: number;
  /**
   * Engine-derived value (cents/kg) of the standing forage, persisted when the
   * paddock was established. Purpose: grazing converts intake at this basis
   * instead of a flat nominal mark, so a caller can never price the forage.
   * Owner: housing establishment; Sync: bounded by the nominal feed value.
   */
  readonly forageValueCentsPerKg?: number;
  /** Days since last grazed. */
  readonly restDays: number;
  /** Post-grazing residual sward height (cm). */
  readonly residualCm?: number;
  /** Parasite burden 0..1; rotation resets it. */
  readonly parasiteLoad?: number;
  readonly fenceId?: string;
  readonly waterId?: string;
  /** False means the fence is broken: moves in fail with FENCE_DOWN. */
  readonly fenceOk?: boolean;
  /** True when a paid trough heater keeps water drinkable in hard freezes. */
  readonly waterHeated?: boolean;
}

/** One published housing-economics row (provisional estimate, M13-10). */
export interface HousingGuideRow {
  readonly kind: HousingKind;
  readonly label: string;
  /** Extra confined-style disease mortality per head-day. */
  readonly diseaseMortalityPerDay: number;
  /** Predator take share per Night tick while a raid event is active. */
  readonly predationTakeSharePerNight: number;
  /** Night health recovery bonus while healthPct < 100. */
  readonly nightHealthBonus: number;
  /** Feed-use multiplier vs the confined baseline. */
  readonly feedMultiplier: number;
  /** Egg price multiplier (1 for non-layer systems). */
  readonly eggPremiumMultiplier: number;
  /** Ventilation/heating cost per head-day (cents). */
  readonly housingCostCentsPerHeadDay: number;
  /** One-time build cost per head of capacity (cents). */
  readonly capitalCentsPerHead: number;
  /** Welfare index housing points (cf. livestock-welfare space/housing). */
  readonly welfareHousingPoints: number;
  /** Published adequate bunk space (cm/head) for this housing kind. */
  readonly defaultBunkCmPerHead: number;
  /** Published adequate trough spaces per head for this housing kind. */
  readonly defaultTroughSpacesPerHead: number;
  /** Published creep-zone warmth default for this housing kind. */
  readonly defaultCreepZoneWarmed: boolean;
  readonly gradeLabel: string;
  readonly provenance: typeof HOUSING_PROVENANCE;
}

/** Facility defaults published for a housing kind, usable by every herd. */
export interface HousingFacilityDefaults {
  readonly bunkCmPerHead: number;
  readonly troughSpacesPerHead: number;
  readonly creepZoneWarmed: boolean;
}

/**
 * Facility defaults for a housing kind. Every kind publishes values so a herd
 * with no recorded husbandry ledger is still scored on bunk/trough/creep
 * adequacy instead of being skipped as "unmanaged".
 */
export function housingFacilityDefaults(
  kind: HousingKind,
): HousingFacilityDefaults {
  const row = HOUSING_GUIDE_MATRIX[kind];
  return {
    bunkCmPerHead: row.defaultBunkCmPerHead,
    troughSpacesPerHead: row.defaultTroughSpacesPerHead,
    creepZoneWarmed: row.defaultCreepZoneWarmed,
  };
}

/**
 * Published housing matrix (Phase 2 §G acceptance: matrix published).
 * Free-range vs indoor layers diverge observably: range gains the egg
 * premium + health bonus + welfare points but pays extra feed and fox-raid
 * predation; indoor pays ventilation and carries outbreak mortality.
 */
export const HOUSING_GUIDE_MATRIX: Record<HousingKind, HousingGuideRow> = {
  freerange: {
    kind: 'freerange',
    label: 'Free-range (layers/poultry on range)',
    diseaseMortalityPerDay: CONFINED_OUTBREAK_MORTALITY_PER_DAY / 2,
    predationTakeSharePerNight: FOX_RAID_TAKE_SHARE,
    nightHealthBonus: RANGE_HEALTH_BONUS,
    feedMultiplier: HOUSING_FEED_MULTIPLIER.freerange ?? 1,
    eggPremiumMultiplier: 1.12,
    housingCostCentsPerHeadDay: 0,
    capitalCentsPerHead: 2_000,
    welfareHousingPoints: 20,
    defaultBunkCmPerHead: 30,
    defaultTroughSpacesPerHead: 0.05,
    defaultCreepZoneWarmed: false,
    gradeLabel: 'free-range premium',
    provenance: HOUSING_PROVENANCE,
  },
  pasture: {
    kind: 'pasture',
    label: 'Pasture (ruminants grazing rotations)',
    diseaseMortalityPerDay: 0.008 / 365,
    predationTakeSharePerNight: 0.005,
    nightHealthBonus: RANGE_HEALTH_BONUS,
    feedMultiplier: HOUSING_FEED_MULTIPLIER.pasture ?? 0.9,
    eggPremiumMultiplier: 1,
    housingCostCentsPerHeadDay: 0,
    capitalCentsPerHead: 500,
    welfareHousingPoints: 20,
    defaultBunkCmPerHead: 30,
    defaultTroughSpacesPerHead: 0.05,
    defaultCreepZoneWarmed: false,
    gradeLabel: 'pasture-raised',
    provenance: HOUSING_PROVENANCE,
  },
  confinement: {
    kind: 'confinement',
    label: 'Confinement (indoor layers/swine)',
    diseaseMortalityPerDay: CONFINED_OUTBREAK_MORTALITY_PER_DAY,
    predationTakeSharePerNight: 0,
    nightHealthBonus: 0,
    feedMultiplier: HOUSING_FEED_MULTIPLIER.confinement ?? 1,
    eggPremiumMultiplier: 1,
    housingCostCentsPerHeadDay: 2,
    capitalCentsPerHead: 4_000,
    welfareHousingPoints: 12,
    defaultBunkCmPerHead: 30,
    defaultTroughSpacesPerHead: 0.05,
    defaultCreepZoneWarmed: true,
    gradeLabel: 'standard',
    provenance: HOUSING_PROVENANCE,
  },
  freestall: {
    kind: 'freestall',
    label: 'Freestall + parlor (dairy indoor)',
    diseaseMortalityPerDay: 0.015 / 365,
    predationTakeSharePerNight: 0,
    nightHealthBonus: 0,
    feedMultiplier: HOUSING_FEED_MULTIPLIER.freestall ?? 1,
    eggPremiumMultiplier: 1,
    housingCostCentsPerHeadDay: 3,
    capitalCentsPerHead: 8_000,
    welfareHousingPoints: 12,
    defaultBunkCmPerHead: 60,
    defaultTroughSpacesPerHead: 0.1,
    defaultCreepZoneWarmed: true,
    gradeLabel: 'standard',
    provenance: HOUSING_PROVENANCE,
  },
  brooder: {
    kind: 'brooder',
    label: 'Brooder (chicks, heated)',
    diseaseMortalityPerDay: 0.02 / 365,
    predationTakeSharePerNight: 0,
    nightHealthBonus: 0,
    feedMultiplier: HOUSING_FEED_MULTIPLIER.brooder ?? 1,
    eggPremiumMultiplier: 1,
    housingCostCentsPerHeadDay: 1,
    capitalCentsPerHead: 1_500,
    welfareHousingPoints: 12,
    defaultBunkCmPerHead: 10,
    defaultTroughSpacesPerHead: 0.05,
    defaultCreepZoneWarmed: true,
    gradeLabel: 'standard',
    provenance: HOUSING_PROVENANCE,
  },
  pen: {
    kind: 'pen',
    label: 'Dry lot / feedlot pen',
    diseaseMortalityPerDay: 0.018 / 365,
    predationTakeSharePerNight: 0,
    nightHealthBonus: 0,
    feedMultiplier: HOUSING_FEED_MULTIPLIER.pen ?? 1,
    eggPremiumMultiplier: 1,
    housingCostCentsPerHeadDay: 1,
    capitalCentsPerHead: 800,
    welfareHousingPoints: 10,
    defaultBunkCmPerHead: 30,
    defaultTroughSpacesPerHead: 0.05,
    defaultCreepZoneWarmed: false,
    gradeLabel: 'standard',
    provenance: HOUSING_PROVENANCE,
  },
};

/** Returns the published matrix rows in HOUSING_KINDS order. */
export function getHousingGuide(): {
  readonly rows: readonly HousingGuideRow[];
  readonly provenance: typeof HOUSING_PROVENANCE;
} {
  return {
    rows: HOUSING_KINDS.map((kind) => HOUSING_GUIDE_MATRIX[kind]),
    provenance: HOUSING_PROVENANCE,
  };
}

/** Single published egg-price premium for a housing kind. */
export function eggPremiumMultiplierFor(kind: HousingKind): number {
  return HOUSING_GUIDE_MATRIX[kind].eggPremiumMultiplier;
}

/** Resolves a herd's housing kind from its bound facility, else its seam. */
export function housingKindForHerd(
  state: FarmState,
  herd: HerdState,
): HousingKind {
  const facility =
    herd.housingId === undefined
      ? undefined
      : state.housings?.find((housing) => housing.id === herd.housingId);
  if (facility !== undefined) return facility.kind;
  return (herd.housing ?? 'confined') === 'range' ? 'freerange' : 'confinement';
}

/**
 * Housing kind that earns the range egg premium: a bound range facility must
 * exist (or the herd must be sited on a bound paddock) before a herd's
 * `housing: 'range'` flag is treated as free-range; otherwise it is priced as
 * confinement so an unsited flag cannot mint the 1.12 premium.
 */
export function eggPremiumHousingKindForHerd(
  state: FarmState,
  herd: HerdState,
): HousingKind {
  const facility =
    herd.housingId === undefined
      ? undefined
      : state.housings?.find((housing) => housing.id === herd.housingId);
  if (facility !== undefined) return facility.kind;
  const boundPaddock =
    herd.paddockId !== undefined &&
    (state.paddocks ?? []).some((paddock) => paddock.id === herd.paddockId);
  return (herd.housing ?? 'confined') === 'range' && boundPaddock
    ? 'freerange'
    : 'confinement';
}

/** True when the value names a known housing kind. */
export function isHousingKind(value: unknown): value is HousingKind {
  return (
    typeof value === 'string' &&
    (HOUSING_KINDS as readonly string[]).includes(value)
  );
}

/** Rejects housing records with impossible ids, kinds, capacity or condition. */
export function validateHousingState(housing: HousingState): void {
  if (typeof housing.id !== 'string' || housing.id.trim().length === 0) {
    throw new TypeError('housing id must be a non-empty string');
  }
  if (!isHousingKind(housing.kind)) {
    throw new TypeError(`housing ${housing.id} has unknown kind`);
  }
  if (
    !Number.isSafeInteger(housing.capacityHead) ||
    housing.capacityHead <= 0
  ) {
    throw new TypeError(`housing ${housing.id} capacity must be positive`);
  }
  if (
    housing.areaAcres !== undefined &&
    (!Number.isFinite(housing.areaAcres) || housing.areaAcres <= 0)
  ) {
    throw new TypeError(`housing ${housing.id} area must be positive`);
  }
  if (
    housing.beddingKind !== undefined &&
    (typeof housing.beddingKind !== 'string' ||
      housing.beddingKind.trim().length === 0)
  ) {
    throw new TypeError(`housing ${housing.id} beddingKind is invalid`);
  }
  if (
    housing.ventilation !== undefined &&
    (typeof housing.ventilation !== 'string' ||
      housing.ventilation.trim().length === 0)
  ) {
    throw new TypeError(`housing ${housing.id} ventilation is invalid`);
  }
  if (
    housing.predatorProofed !== undefined &&
    typeof housing.predatorProofed !== 'boolean'
  ) {
    throw new TypeError(`housing ${housing.id} predatorProofed is invalid`);
  }
  if (
    housing.structureId !== undefined &&
    (typeof housing.structureId !== 'string' ||
      housing.structureId.trim().length === 0)
  ) {
    throw new TypeError(`housing ${housing.id} structureId is invalid`);
  }
  if (
    !Number.isFinite(housing.condition) ||
    housing.condition < 0 ||
    housing.condition > 100
  ) {
    throw new TypeError(`housing ${housing.id} condition must be 0..100`);
  }
}

/** Rejects paddock records with impossible areas, forage, rest or fences. */
export function validatePaddockState(paddock: PaddockState): void {
  if (typeof paddock.id !== 'string' || paddock.id.trim().length === 0) {
    throw new TypeError('paddock id must be a non-empty string');
  }
  if (!Number.isFinite(paddock.acres) || paddock.acres <= 0) {
    throw new TypeError(`paddock ${paddock.id} acres must be positive`);
  }
  if (!Number.isFinite(paddock.forageKgHa) || paddock.forageKgHa < 0) {
    throw new TypeError(`paddock ${paddock.id} forage must be non-negative`);
  }
  if (paddock.forageKgHa > PASTURE_FORAGE_CEILING_KG_HA) {
    throw new TypeError(
      `paddock ${paddock.id} forage exceeds the ${PASTURE_FORAGE_CEILING_KG_HA} kg/ha ceiling`,
    );
  }
  for (const key of ['forageCeilingKgHa', 'forageCeilingMaxKgHa'] as const) {
    const value = paddock[key];
    if (
      value !== undefined &&
      (!Number.isFinite(value) ||
        value < 0 ||
        value > PASTURE_FORAGE_CEILING_KG_HA)
    ) {
      throw new TypeError(`paddock ${paddock.id} ${key} is invalid`);
    }
  }
  if (
    paddock.forageCeilingKgHa !== undefined &&
    paddock.forageCeilingMaxKgHa !== undefined &&
    paddock.forageCeilingKgHa > paddock.forageCeilingMaxKgHa
  ) {
    throw new TypeError(
      `paddock ${paddock.id} ceiling exceeds its reference maximum`,
    );
  }
  if (
    paddock.forageValueCentsPerKg !== undefined &&
    (!Number.isFinite(paddock.forageValueCentsPerKg) ||
      paddock.forageValueCentsPerKg < 0 ||
      paddock.forageValueCentsPerKg > NOMINAL_FEED_VALUE_CENTS_PER_KG)
  ) {
    throw new TypeError(
      `paddock ${paddock.id} forageValueCentsPerKg must be 0..${NOMINAL_FEED_VALUE_CENTS_PER_KG}`,
    );
  }
  if (!Number.isSafeInteger(paddock.restDays) || paddock.restDays < 0) {
    throw new TypeError(
      `paddock ${paddock.id} restDays must be a safe integer`,
    );
  }
  if (
    paddock.residualCm !== undefined &&
    (!Number.isFinite(paddock.residualCm) || paddock.residualCm < 0)
  ) {
    throw new TypeError(`paddock ${paddock.id} residualCm is invalid`);
  }
  if (
    paddock.parasiteLoad !== undefined &&
    (!Number.isFinite(paddock.parasiteLoad) ||
      paddock.parasiteLoad < 0 ||
      paddock.parasiteLoad > 1)
  ) {
    throw new TypeError(`paddock ${paddock.id} parasiteLoad must be 0..1`);
  }
  for (const key of ['fenceId', 'waterId'] as const) {
    const value = paddock[key];
    if (
      value !== undefined &&
      (typeof value !== 'string' || value.trim().length === 0)
    ) {
      throw new TypeError(`paddock ${paddock.id} ${key} is invalid`);
    }
  }
  if (paddock.fenceOk !== undefined && typeof paddock.fenceOk !== 'boolean') {
    throw new TypeError(`paddock ${paddock.id} fenceOk is invalid`);
  }
  if (
    paddock.waterHeated !== undefined &&
    typeof paddock.waterHeated !== 'boolean'
  ) {
    throw new TypeError(`paddock ${paddock.id} waterHeated is invalid`);
  }
}

/** Fallback catalog forage mark (cents/kg) when no live catalog price exists. */
export const PASTURE_FORAGE_BASE_VALUE_CENTS_PER_KG = 18;

/**
 * Value (cents/kg) credited for standing paddock forage, derived from the
 * catalog forage mark and the stand's quality. Quality can only discount the
 * mark; no caller-supplied price is ever accepted.
 */
export function paddockForageValueCentsPerKg(input: {
  readonly catalogForageCentsPerKg: number;
  readonly standQuality: number;
}): number {
  const catalog =
    Number.isFinite(input.catalogForageCentsPerKg) &&
    input.catalogForageCentsPerKg >= 0
      ? input.catalogForageCentsPerKg
      : PASTURE_FORAGE_BASE_VALUE_CENTS_PER_KG;
  const quality = Number.isFinite(input.standQuality)
    ? Math.max(0, Math.min(1, input.standQuality))
    : 0;
  return Math.round(catalog * quality);
}

/**
 * Stand quality (0..1) of a paddock: standing forage against its site
 * potential. A depleted or degraded sward discounts the forage mark.
 */
export function paddockStandQuality(paddock: {
  readonly forageKgHa: number;
  readonly forageCeilingKgHa?: number;
  readonly forageCeilingMaxKgHa?: number;
}): number {
  const potential = Math.max(
    1,
    paddock.forageCeilingMaxKgHa ??
      paddock.forageCeilingKgHa ??
      paddock.forageKgHa,
  );
  return Number.isFinite(paddock.forageKgHa)
    ? Math.max(0, Math.min(1, paddock.forageKgHa / potential))
    : 0;
}

/**
 * Stand quality (0..1) of a pasture field: measured stand quality when the
 * field carries a crop stand, else standing forage against the published
 * pasture ceiling.
 */
export function pastureStandQuality(field: {
  readonly forageKgHa?: number;
  readonly cropStand?: { readonly cumulativeQuality?: number };
}): number {
  const measured = field.cropStand?.cumulativeQuality;
  if (measured !== undefined && Number.isFinite(measured)) {
    return Math.max(0, Math.min(1, measured));
  }
  const forage = field.forageKgHa ?? 0;
  return Number.isFinite(forage)
    ? Math.max(0, Math.min(1, forage / PASTURE_FORAGE_CEILING_KG_HA))
    : 0;
}

export type EstablishPaddockResult =
  | { readonly ok: true; readonly state: FarmState }
  | {
      readonly ok: false;
      readonly code: 'RECORD_CAP_EXCEEDED' | 'VALIDATION_ERROR';
      readonly reason: string;
    };

export function establishPaddockResult(
  state: FarmState,
  paddock: PaddockState,
): EstablishPaddockResult {
  try {
    validatePaddockState(paddock);
  } catch (error) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      reason: error instanceof Error ? error.message : 'invalid paddock',
    };
  }
  const farmAcres = state.fields.reduce(
    (total, field) => total + field.acres,
    0,
  );
  if (farmAcres > 0 && paddock.acres > farmAcres) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      reason: `paddock acres exceed the farm's ${farmAcres} field acres`,
    };
  }
  const paddocks = state.paddocks ?? [];
  if (paddocks.some((entry) => entry.id === paddock.id)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      reason: `duplicate paddock id ${paddock.id}`,
    };
  }
  if (paddocks.length >= 64) {
    return {
      ok: false,
      code: 'RECORD_CAP_EXCEEDED',
      reason: 'paddocks must be a bounded array (<=64)',
    };
  }
  return { ok: true, state: { ...state, paddocks: [...paddocks, paddock] } };
}

/** Establishes one validated paddock from a fresh or existing farm. */
export function establishPaddock(
  state: FarmState,
  paddock: PaddockState,
): FarmState {
  const result = establishPaddockResult(state, paddock);
  if (!result.ok) throw new TypeError(result.reason);
  return result.state;
}

/**
 * One shared validator for every pasture-assignment entry point. Caller acres
 * are bounded by the field's own acres; failed infrastructure, standing crops
 * and energy sites block assignment just as they block field work.
 */
export function validatePastureAssignment(
  state: FarmState,
  fieldId: string,
  acres: number,
): {
  readonly ok: boolean;
  readonly code: string;
  readonly enablingTool?: string;
  readonly failedAssetIds?: readonly string[];
  readonly failedKinds?: readonly InfrastructureAssetKind[];
} {
  if (!Number.isFinite(acres) || acres < 0 || acres > 100_000) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (acres > field.acres) {
    return { ok: false, code: 'CAPACITY_EXCEEDED' };
  }
  const failedAssets = (
    state.extendedSystems?.infrastructure?.assets ?? []
  ).filter(
    (asset) =>
      asset.failed === true &&
      (asset.kind === 'fence' || asset.kind === 'gate') &&
      (asset.fieldId === fieldId || asset.fieldId === undefined),
  );
  if (failedAssets.length > 0) {
    return {
      ok: false,
      code: 'PASTURE_ASSET_FAILED',
      enablingTool: 'repair_infrastructure_asset',
      failedAssetIds: failedAssets.map((asset) => asset.id),
      failedKinds: [
        ...new Set(failedAssets.map((asset) => asset.kind)),
      ] as readonly InfrastructureAssetKind[],
    };
  }
  if (field.cropStand !== undefined) {
    return { ok: false, code: 'FIELD_HAS_CROP' };
  }
  if (field.energyUse !== undefined) {
    return { ok: false, code: 'FIELD_ENERGY_USE' };
  }
  return { ok: true, code: 'OK' };
}

/**
 * Credits grazed forage into one herd's feed reserve at `valueCentsPerKg`.
 * Purpose: the conversion authority is the paddock's engine-derived forage
 * value, never a caller mark; it is capped at the nominal feed value so a
 * grazing bout can never inflate the herd's NAV-valued reserve.
 */
export function creditGrazedIntake(
  state: FarmState,
  herdId: string,
  intakeKg: number,
  valueCentsPerKg: number = NOMINAL_FEED_VALUE_CENTS_PER_KG,
): FarmState {
  if (!Number.isFinite(intakeKg) || intakeKg <= 0) return state;
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  if (index < 0) return state;
  const herd = state.livestock[index];
  if (herd === undefined) return state;
  const boundedValue =
    Number.isFinite(valueCentsPerKg) && valueCentsPerKg >= 0
      ? Math.min(valueCentsPerKg, NOMINAL_FEED_VALUE_CENTS_PER_KG)
      : NOMINAL_FEED_VALUE_CENTS_PER_KG;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    feedReserveKg:
      Math.round(((herd.feedReserveKg ?? 0) + intakeKg) * 100) / 100,
    feedReserveValueCents: Math.round(
      (herd.feedReserveValueCents ?? 0) + intakeKg * boundedValue,
    ),
  };
  return { ...state, livestock };
}

/** Minimal herd view needed for occupancy accounting. */
export interface HousedHerd {
  readonly id: string;
  readonly head: number;
  readonly housingId?: string;
}

/** Head assigned to each housing id from herds carrying a housingId. */
export function housingOccupancy(
  housings: readonly HousingState[],
  livestock: readonly HousedHerd[],
): ReadonlyMap<string, number> {
  const occupancy = new Map<string, number>();
  for (const housing of housings) occupancy.set(housing.id, 0);
  for (const herd of livestock) {
    if (herd.housingId === undefined) continue;
    occupancy.set(
      herd.housingId,
      (occupancy.get(herd.housingId) ?? 0) + Math.max(0, herd.head),
    );
  }
  return occupancy;
}

// @lat: [[livestock#Livestock and apiary#Poultry lifecycle and hatchery]]
/**
 * Capacity gate used by housing tools: moving `incomingHead` into `housing`
 * fails with HOUSING_FULL when assigned + incoming exceeds capacity.
 */
export function checkHousingCapacity(
  housing: HousingState,
  assignedHead: number,
  incomingHead: number,
): { readonly ok: true } | { readonly ok: false; readonly code: string } {
  if (
    !Number.isSafeInteger(incomingHead) ||
    incomingHead <= 0 ||
    !Number.isFinite(assignedHead) ||
    assignedHead < 0
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  if (assignedHead + incomingHead > housing.capacityHead) {
    return { ok: false, code: HOUSING_FULL };
  }
  return { ok: true };
}

/** True when the paddock fence is broken (moves in fail with FENCE_DOWN). */
export function isFenceDown(paddock: PaddockState): boolean {
  return paddock.fenceOk === false;
}

/**
 * Broken-fence gate for a paddock that also reads the farm's fence inventory.
 * Purpose: the paddock `fenceOk` flag and a farm-wide failed `fence`/`gate`
 * infrastructure asset are one fence book, so a storm-damaged perimeter fence
 * blocks paddock access until it is repaired. Owner: housing; Sync: a
 * field-scoped fence asset only gates its own field (checked elsewhere through
 * `failedInfrastructureKinds`).
 */
export function paddockFenceDown(
  state: FarmState,
  paddock: PaddockState,
): boolean {
  if (isFenceDown(paddock)) return true;
  return (state.extendedSystems?.infrastructure?.assets ?? []).some(
    (asset) =>
      asset.failed === true &&
      (asset.kind === 'fence' || asset.kind === 'gate') &&
      asset.fieldId === undefined,
  );
}

/**
 * Rotation helper: resting a paddock regrows forage ceiling and clears parasite
 * load, while continuous grazing degrades the ceiling. Simple linear helper;
 * rotate_pasture uses grazing.ts's richer `restPaddock` instead.
 */
export function extendPaddockRest(
  paddock: PaddockState,
  extraDays: number,
  regrowthKgHa = 0,
): PaddockState {
  if (!Number.isSafeInteger(extraDays) || extraDays < 0) {
    throw new RangeError('rest days must be a non-negative safe integer');
  }
  const restDays = paddock.restDays + extraDays;
  const decayedParasite = Math.max(
    0,
    (paddock.parasiteLoad ?? 0) - extraDays * 0.05,
  );
  return {
    ...paddock,
    restDays,
    forageKgHa: Math.max(0, paddock.forageKgHa + regrowthKgHa),
    ...(paddock.parasiteLoad === undefined
      ? {}
      : { parasiteLoad: Math.round(decayedParasite * 1000) / 1000 }),
  };
}

/** Housing-shaped rest helper; grazing's `restPaddock` is the rotation-oriented one. */
export const restPaddock = extendPaddockRest;

/**
 * Structural + capacity invariants for persisted housing/paddock state.
 * Absent arrays mean the farm does not use §G housing (legacy-identical).
 */
export function assertHousingInvariants(state: {
  readonly housings?: readonly HousingState[];
  readonly paddocks?: readonly PaddockState[];
  readonly livestock: readonly (HousedHerd & {
    readonly id: string;
    readonly paddockId?: string;
  })[];
}): void {
  const housings = state.housings ?? [];
  const paddocks = state.paddocks ?? [];
  const housingIds = new Set<string>();
  for (const housing of housings) {
    validateHousingState(housing);
    if (housingIds.has(housing.id)) {
      throw new TypeError(`duplicate housing id ${housing.id}`);
    }
    housingIds.add(housing.id);
  }
  if (housings.length > 64) {
    throw new TypeError('housings must be a bounded array (<=64)');
  }
  const paddockIds = new Set<string>();
  for (const paddock of paddocks) {
    validatePaddockState(paddock);
    if (paddockIds.has(paddock.id)) {
      throw new TypeError(`duplicate paddock id ${paddock.id}`);
    }
    paddockIds.add(paddock.id);
  }
  if (paddocks.length > 64) {
    throw new TypeError('paddocks must be a bounded array (<=64)');
  }
  for (const herd of state.livestock) {
    if (herd.housingId !== undefined) {
      if (
        typeof herd.housingId !== 'string' ||
        herd.housingId.trim().length === 0
      ) {
        throw new TypeError(`herd ${herd.id} housingId is invalid`);
      }
      if (!housingIds.has(herd.housingId)) {
        throw new TypeError(
          `herd ${herd.id} references unknown housing ${herd.housingId}`,
        );
      }
    }
    if (herd.paddockId !== undefined) {
      if (
        typeof herd.paddockId !== 'string' ||
        herd.paddockId.trim().length === 0
      ) {
        throw new TypeError(`herd ${herd.id} paddockId is invalid`);
      }
      if (!paddockIds.has(herd.paddockId)) {
        throw new TypeError(
          `herd ${herd.id} references unknown paddock ${herd.paddockId}`,
        );
      }
    }
  }
  const occupancy = housingOccupancy(housings, state.livestock);
  for (const housing of housings) {
    const assigned = occupancy.get(housing.id) ?? 0;
    if (assigned > housing.capacityHead) {
      throw new TypeError(
        `housing ${housing.id} over capacity (${assigned}/${housing.capacityHead})`,
      );
    }
  }
}
