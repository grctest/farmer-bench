/**
 * Wool clipping and on-farm aquaculture.
 *
 * Both enterprises produce saleable inventory lots at published provisional
 * prices and post their costs through the ledger. State is additive, so farms
 * that never build a pond or clip wool remain byte-identical.
 */
import livestockProducts from '../catalog/data/products/livestock.json' with {
  type: 'json',
};
import { PROVISIONAL_REGISTER } from '../catalog/provisional.ts';
import { CatalogUnavailableError } from '../core/errors.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
  MAX_CARE_TASK_RECORDS,
  recordCareTask,
} from './care.ts';
import type { SimClock } from './clock.ts';
import { waterSetbackGate } from './community.ts';
import {
  type LotConsumptionBlock,
  lotConsumptionBlock,
} from './food-safety.ts';
import { incidentGradeWriteDownShare } from './grazing.ts';
import { OWNER_OPERATOR_BANDS, workerAvailable } from './labor.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { fishLienSaleGuard } from './lender.ts';
import {
  AQUACULTURE_SEASON_CHAIN,
  POND_SEASON_END_DAY,
  POND_SEASON_START_DAY,
} from './lifecycle-chains.ts';

// Re-exported so the published season-chain path advertised by the aquaculture
// prompt resolves from this module while `lifecycle-chains.ts` stays the owner.
export {
  AQUACULTURE_SEASON_CHAIN,
  POND_SEASON_END_DAY,
  POND_SEASON_START_DAY,
} from './lifecycle-chains.ts';

import { WOOL_LB_PER_SHEEP_SHEARING } from './livestock-constants.ts';
import { applyWoolClip, fleeceConditionGrade } from './livestock-husbandry.ts';
import { carcassWeightLb } from './livestock-processing.ts';
import {
  applyStructureConditionWrite,
  assetFullConditionValueCents,
  dieselQuoteCentsPerL,
  fuelBurnPriceCentsPerL,
} from './machinery.ts';
import { workOrderFuelBurnL } from './machinery-system.ts';
import { gradeMultiplier, settledLotPriceCents } from './market-sale-paths.ts';
import { recordCompletedWorkOrder } from './operations-log.ts';
import { machineCapabilityVerdict } from './scheduler/machine-capability.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import { completeWorkOrder, createWorkOrder } from './scheduler/work-orders.ts';
import { runoffForField } from './soil.ts';
import type {
  CareTaskRecord,
  FarmState,
  InventoryLotState,
} from './state/types.ts';
import { dailyWeather, weatherForStateRead } from './weather.ts';

// @lat: [[livestock-systems#Livestock systems#Routine procedures]]
/**
 * Published wool price, read from the livestock product catalog so book value
 * and settlement share one authority. `createRun` asserts a run bundle's wool
 * row still matches, so a catalog edit cannot silently desynchronise them.
 */
export const WOOL_CENTS_PER_LB =
  livestockProducts.products.find((product) => product.id === 'wool')
    ?.base_price.amount_cents ?? 113;
export const KG_PER_LB = 0.45359237;
/** Mine a single kg/head yield from the live shearing constant. */
export const WOOL_KG_PER_HEAD = WOOL_LB_PER_SHEEP_SHEARING * KG_PER_LB;

/**
 * Wool clip grade from the flock's fleece state, delegated to
 * `fleeceConditionGrade`: the clip pays `min(health, fleece)`, so a
 * moisture-tainted or stale fleece caps the grade at B/C even when health
 * alone reads A. Sale paths read the stamped lot grade, never re-grading.
 */
/**
 * Whether the herd's fleece is moisture-tainted: a wet shear day or a live
 * spill incident. Derived from persisted state and today's weather so the
 * `moistureTaint` leg of `fleeceConditionGrade` has a live caller rather than
 * being permanently passed `false`.
 */
export function woolMoistureTaintForState(
  state: FarmState,
  herd: FarmState['livestock'][number],
): boolean {
  const weather = weatherForStateRead({
    seed: state.runConfig?.weatherSeed ?? 'farmbench',
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    events: state.events,
    tick: state.clock.ticks,
  });
  if (weather !== undefined && weather.precipMm > 3) return true;
  const incident = herd.incident;
  return (
    incident !== undefined &&
    incident.kind === 'spill' &&
    Number.isFinite(incident.severityPoints) &&
    (incident.severityPoints ?? 0) > 0
  );
}

export function woolGradeForHerd(
  herd: FarmState['livestock'][number],
  clock: SimClock,
  options?: { readonly moistureTaint?: boolean },
): 'A' | 'B' | 'C' {
  const ordinal = clock.yearIndex * 365 + clock.day;
  const base = fleeceConditionGrade(
    herd,
    ordinal,
    options?.moistureTaint === true,
  );
  // A persisted fire/spill incident writes its grade down on the next minted
  // clip: the incident share is now a live sale-price authority, not a value
  // published by the Night tick and never applied. Caller labels cannot clear it.
  const writeDown = incidentGradeWriteDownShare(herd);
  if (writeDown >= 0.25) return base === 'A' ? 'B' : 'C';
  if (writeDown > 0 && base === 'A') return 'B';
  return base;
}

/** Published aquaculture economics (provisional). */
export const POND_CAPITAL_CENTS_PER_ACRE = 400_000;
export const FINGERLING_COST_CENTS = 200;
export const FISH_FEED_CENTS_PER_FINGERLING = 100;
// @lat: [[marketing-channels#Marketing channels#Fish price catalog authority]]
export const FISH_GROWTH_DAYS = 120;
export const FISH_LB_PER_FINGERLING = 1.5;

/** Catalog id shared by the fish price constant and its provisional binding. */
const FISH_PRICE_CONSTANT_ID = 'fish-cents-per-lb';

/** Typed catalog fish price, or undefined when the register row is absent/invalid. */
function catalogFishCentsPerLb(): number | undefined {
  const entry = PROVISIONAL_REGISTER.find(
    (candidate) => candidate.constantId === FISH_PRICE_CONSTANT_ID,
  );
  if (entry === undefined) return undefined;
  const parsed = Number.parseFloat(entry.value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : undefined;
}

/**
 * Catalog-only fish price read. A missing or invalid catalog row fails closed
 * with `CATALOG_UNAVAILABLE`; there is no engine-side numeric fallback.
 */
function requireCatalogFishCentsPerLb(): number {
  const price = catalogFishCentsPerLb();
  if (price === undefined) {
    throw new CatalogUnavailableError(
      FISH_PRICE_CONSTANT_ID,
      'The fish-cents-per-lb catalog row is missing or invalid; no engine fallback price is published.',
    );
  }
  return price;
}

/**
 * Published farm-gate fish price, read from the catalog register as the single
 * price authority. Recalibrated so a carefully managed pond clears a positive
 * margin: 1.5 lb x 500c/lb x 1.1 A-grade premium exceeds the 300c fingerling+feed
 * charge even after roughly 45% grow-out mortality. Owner: animal-enterprises.
 */
export const FISH_CENTS_PER_LB = requireCatalogFishCentsPerLb();

/**
 * Catalog provisional binding for the fish price. The catalog row is the only
 * price authority, so a catalog change becomes the single source without a
 * code edit; an unavailable catalog row is a fail-closed rejection.
 */
export const FISH_PROVISIONAL_PRICE = {
  constantId: FISH_PRICE_CONSTANT_ID,
  owner: 'animal-enterprises',
  issue: 'fish-price-unverified',
  limitation:
    'The fish price is a provisional estimate until a sourced catalog entry is registered.',
} as const;

/** One shared catalog price readout; fails closed when the row cannot resolve. */
export function fishProvisionalPrice(): {
  readonly centsPerLb: number;
  readonly source: 'catalog';
  readonly constantId: string;
  readonly limitation: string;
} {
  const catalogEntry = PROVISIONAL_REGISTER.find(
    (entry) => entry.constantId === FISH_PROVISIONAL_PRICE.constantId,
  );
  const catalogPrice = requireCatalogFishCentsPerLb();
  return {
    centsPerLb: catalogPrice,
    source: 'catalog',
    constantId: catalogEntry?.constantId ?? FISH_PRICE_CONSTANT_ID,
    limitation: catalogEntry?.limitation ?? FISH_PROVISIONAL_PRICE.limitation,
  };
}
export const FISH_GRADE_MULTIPLIER: Readonly<Record<string, number>> = {
  A: 1.1,
  B: 1,
  C: 0.85,
};
/** Plural alias kept for callers that expect the published table name. */
export const FISH_GRADE_MULTIPLIERS = FISH_GRADE_MULTIPLIER;
export const POND_CARE_COST_CENTS = 500;
/** Bounded disposal charge per integer fish lost at Night. */
export const POND_MORTALITY_DISPOSAL_CENTS_PER_FISH = 5;
/** Bounded nutrient residue retained per harvested survivor. */
export const POND_RESIDUE_LB_PER_FISH = 0.1;
/** Paid dissolved-oxygen aeration charge per pond visit, in integer cents. */
export const POND_AERATE_COST_CENTS = 800;
/** Paid disease-treatment charge per pond visit, in integer cents. */
export const POND_TREAT_COST_CENTS = 1200;
/**
 * Base pond-structure wear per stocked Night, in condition points. Chow
 * growth is a bounded seasonal cycle, so a full grow-out must not consume the
 * pond capital; stress adds a bounded multiple of this base.
 */
export const POND_BASE_WEAR_PER_NIGHT = 0.02;
/** Floor of the paid pond-structure repair charge per restored condition point. */
export const POND_REPAIR_CENTS_PER_POINT = 400;

/**
 * Effective repair price per restored condition point. Purpose: the repair
 * restores the structure's condition-scaled resale value, so charging less
 * than that value per point would mint NAV (FP-22). Owner: animal-enterprises;
 * Sync: always at least POND_REPAIR_CENTS_PER_POINT.
 */
export function pondRepairCentsPerPoint(structure: {
  readonly condition: number;
  readonly resaleValueCents: number;
  readonly fullResaleValueCents?: number;
  readonly fullConditionValueCents?: number;
}): number {
  const fullValue = assetFullConditionValueCents(structure);
  return Math.max(POND_REPAIR_CENTS_PER_POINT, Math.ceil(fullValue / 100));
}
/** Dissolved-oxygen level that raises a POND_OXYGEN_ALERT. */
export const POND_OXYGEN_ALERT_PCT = 60;
/** Disease-pressure level that raises a POND_DISEASE_ALERT. */
export const POND_DISEASE_ALERT_PCT = 50;
/** Single-night death share that marks a mass-mortality event. */
export const POND_MASS_MORTALITY_SHARE = 0.5;
/** Dissolved-oxygen floor below which a stressed pond suffers an acute fish kill. */
export const POND_OXYGEN_COLLAPSE_PCT = 30;
/** Acute single-night death share in an oxygen-collapse fish kill (above the mass-mortality share). */
export const POND_ACUTE_MORTALITY_RATE = 0.6;
/** Named pathogen that can establish on a pond disease seam. */
export type PondPathogenName = 'columnaris' | 'ich' | 'aeromonas';
/** Pathogen lookup: who is modelled, its onset signal and the published window. */
export const POND_PATHOGENS: Readonly<
  Record<PondPathogenName, { readonly label: string; readonly trigger: string }>
> = {
  columnaris: {
    label: 'Columnaris (warm-water bacterial outbreak)',
    trigger: 'low dissolved oxygen and warm water',
  },
  ich: {
    label: 'Ichthyophthirius (white spot)',
    trigger: 'crowding and poor water quality',
  },
  aeromonas: {
    label: 'Aeromonas (motile aeromonad septicaemia)',
    trigger: 'sustained low health and dirty water',
  },
};
/** Untreated disease window in Nights before an outbreak becomes chronic. */
export const POND_DISEASE_WINDOW_DAYS = 14;
/** Consecutive treated Nights needed to clear a named pond disease episode. */
export const POND_DISEASE_TREATMENT_WINDOW_DAYS = 3;
/** Severity gained per untreated Night while a named episode persists. */
export const POND_DISEASE_GROWTH_PER_NIGHT = 10;
/** Severity lost per treated Night. */
export const POND_DISEASE_RECOVERY_PER_NIGHT = 25;
/** Post-maturity maintenance feed charge per surviving fish per Night, in cents. */
export const POND_POST_MATURITY_FEED_CENTS_PER_FISH_PER_NIGHT = 1;
/** Bounded disposal charge per pound of harvested pond residue, in cents. */
export const POND_RESIDUE_DISPOSAL_CENTS_PER_LB = 25;

/** Upper bound on fish ponds. */
export const MAX_FISH_PONDS = 20;

/** Published husbandry limits for ponds (provisional, non-price). */
export const MAX_FINGERLINGS_PER_ACRE = 500;
export const FISH_DAILY_MORTALITY_RATE = 0.005;
export const POND_WATER_L_PER_ACRE_DAY = 2_000;

/** Minimum health needed for each market grade at harvest. */
export const FISH_GRADE_HEALTH_THRESHOLDS = [
  { grade: 'A', minHealthPct: 85 },
  { grade: 'B', minHealthPct: 70 },
] as const;

/** Default cull/processing product per species, matching the sale aliases. */
export const CULL_PRODUCT_BY_SPECIES: Readonly<Record<string, string>> = {
  layer: 'spent-hens',
  broiler: 'meat-chicken',
  sheep: 'lamb',
  swine: 'pork',
  feedlot: 'graded-carcass',
  beef_cow_calf: 'cull-cow',
  dairy_cow: 'cull-cow',
};

/** Quantity and catalog-derived value of one cull/processing inventory lot. */
export function livestockProductLotAmounts(input: {
  readonly basePriceCents: number;
  readonly basePriceUnit: string;
  readonly headCount: number;
  readonly avgWeightKg?: number;
  readonly defaultWeightKg?: number;
  /** State-derived product grade; its canonical multiplier prices the minted lot. */
  readonly grade?: string | null | undefined;
  /**
   * State-derived incident write-down share (from `grazing.ts`). A caller
   * cannot clear it with a grade label; the minted lot carries the damaged
   * herd's reduced realisable value.
   */
  readonly gradeWriteDownShare?: number | undefined;
  /**
   * Share of live weight that becomes saleable carcass for a `lb` product.
   * Defaults to 1 (a live-basis product); meat outlets pass the species share
   * from `livestock-processing.ts#MEAT_DRESSING_SHARE`.
   */
  readonly dressingShare?: number | undefined;
}): {
  readonly quantity: number;
  readonly unit: string;
  readonly valueCents: number;
} | null {
  const { headCount, basePriceCents, basePriceUnit } = input;
  if (
    !Number.isSafeInteger(headCount) ||
    headCount <= 0 ||
    !Number.isSafeInteger(basePriceCents) ||
    basePriceCents <= 0
  ) {
    return null;
  }
  let quantity = headCount;
  if (basePriceUnit === 'lb') {
    const weightKg =
      typeof input.avgWeightKg === 'number' &&
      Number.isFinite(input.avgWeightKg) &&
      input.avgWeightKg > 0
        ? input.avgWeightKg
        : (input.defaultWeightKg ?? 0);
    if (!(weightKg > 0)) return null;
    const dressingShare =
      typeof input.dressingShare === 'number' &&
      Number.isFinite(input.dressingShare) &&
      input.dressingShare > 0 &&
      input.dressingShare <= 1
        ? input.dressingShare
        : 1;
    quantity = Math.round(
      headCount * carcassWeightLb(undefined, weightKg, dressingShare),
    );
  }
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return null;
  // A minted cull/processing lot is priced at the catalog quote times the
  // state-derived grade multiplier. A caller-supplied grade string is never
  // trusted by this helper; pass the grade resolved from the herd's own state.
  const writeDown =
    typeof input.gradeWriteDownShare === 'number' &&
    Number.isFinite(input.gradeWriteDownShare)
      ? Math.max(0, Math.min(0.5, input.gradeWriteDownShare))
      : 0;
  const valueCents = Math.round(
    basePriceCents * quantity * gradeMultiplier(input.grade) * (1 - writeDown),
  );
  if (!Number.isSafeInteger(valueCents) || valueCents <= 0) return null;
  return { quantity, unit: basePriceUnit, valueCents };
}

/** One fish pond. */
export interface FishPondState {
  readonly id: string;
  readonly fieldId: string;
  readonly acres: number;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly fingerlings?: number;
  readonly stockedYearIndex?: number;
  readonly stockedDay?: number;
  /** Cost basis of the current stocking, reclassified out of `livestock`. */
  readonly stockedCostCents?: number;
  readonly growthDays?: number;
  readonly maturedYearIndex?: number;
  readonly maturedDay?: number;
  readonly healthPct?: number;
  readonly survivalPct?: number;
  readonly lastCareYearIndex?: number;
  readonly lastCareDay?: number;
  readonly waterLPerAcreToday?: number;
  /** Ration plan followed since the last husbandry visit (FP-05). */
  readonly ration?: 'plan' | 'under' | 'over';
  /** Bounded nutrient/residue mass retained after harvest (FP-10). */
  readonly residueLb?: number;
  /** Delivered and required litres from the last stocked Night (FP-03). */
  readonly waterDeliveredLToday?: number;
  readonly waterShortagePct?: number;
  /** Dissolved-oxygen level 0..100 from the last stocked Night. */
  readonly oxygenPct?: number;
  /** Disease pressure 0..100: per-pond illness plus shared-water exposure. */
  readonly diseasePressurePct?: number;
  /** Pond-structure condition 0..100; mirrors the structures[] entry. */
  readonly conditionPct?: number;
  readonly lastAerateYearIndex?: number;
  readonly lastAerateDay?: number;
  readonly lastTreatYearIndex?: number;
  readonly lastTreatDay?: number;
  /** Integer deaths in the worst single Night; mass-mortality marker. */
  readonly worstNightDeaths?: number;
  readonly worstNightDeathsYearIndex?: number;
  readonly worstNightDeathsDay?: number;
  /** Named pathogen while an active disease episode persists. */
  readonly diseaseName?: PondPathogenName;
  /** Severity 0..100 of the active named disease episode. */
  readonly diseaseSeverityPct?: number;
  /** Untreated Nights still available before the episode turns chronic (0 = chronic). */
  readonly diseaseDaysRemaining?: number;
  /** Treated Nights still required to clear the named episode (0 = no course). */
  readonly diseaseTreatmentDaysRemaining?: number;
  /** Runoff/contamination pressure 0..100 fed by weather and field nutrient load. */
  readonly contaminationPct?: number;
  /** Year index in which the harvest residue was last digested (once-per-year key). */
  readonly residueDigestedYearIndex?: number;
  /** Care-task records for this pond; the pond-scoped care ledger. */
  readonly careTasks?: readonly CareTaskRecord[];
}

/** Aquaculture collection on extended state. */
export interface AquacultureState {
  readonly ponds: readonly FishPondState[];
  /** Monotonic pond-id sequence so a retired pond id is never reused. */
  readonly pondSequence?: number;
}

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly aquaculture?: AquacultureState;
  }
}

/** Result of an animal enterprise action. */
export type AnimalEnterpriseResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly quantity: number;
      readonly revenueCents: number;
      readonly pondId?: string;
      readonly workOrderId?: string;
      readonly costCents?: number;
      readonly lotId?: string;
      readonly grade?: 'A' | 'B' | 'C';
      readonly valueCents?: number;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly enablingTool?: string;
      readonly details?: Readonly<Record<string, unknown>>;
    };

/** Takes one annual wool clip and creates a saleable wool lot. */
export function shearWool(
  state: FarmState,
  herdId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  if (herd.speciesId !== 'sheep') {
    return { ok: false, code: 'WRONG_SPECIES' };
  }
  if (herd.woolLastShearYearIndex === clock.yearIndex) {
    return { ok: false, code: 'ALREADY_SHEARED' };
  }
  if (herd.head <= 0) return { ok: false, code: 'EMPTY_HERD' };
  const lotId = `WOOL-${clock.yearIndex}-${herdId}`;
  if (state.inventory.some((lot) => lot.id === lotId)) {
    return { ok: false, code: 'ALREADY_SHEARED' };
  }
  const costCents = CARE_TASK_SPECS.shear.costCents;
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      enablingTool: 'borrow_operating_line',
      details: { requiredCents: costCents },
    };
  }
  const grade = woolGradeForHerd(herd, clock, {
    moistureTaint: woolMoistureTaintForState(state, herd),
  });
  const cared = recordCareTask(state, herdId, 'shear', clock);
  const clip = applyWoolClip(cared, herdId, clock, {
    grade,
    priceCentsPerLb: WOOL_CENTS_PER_LB * gradeMultiplier(grade),
  });
  if (clip.code !== 'OK') {
    return { ok: false, code: clip.code };
  }
  // The clip is a paid husbandry task: charge the published shear cost once,
  // after the clip succeeds so a refused/duplicate shear never posts cash.
  const ledger = postLedgerEntry(
    clip.state.ledger,
    clock,
    `Shear flock: ${herdId}`,
    [
      {
        accountId: CARE_EXPENSE_ACCOUNTS.shear,
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    quantity: clip.woolLb,
    revenueCents: 0,
    lotId: clip.lotId,
    grade: clip.grade,
    valueCents: clip.valueCents,
    costCents,
    state: {
      ...clip.state,
      ledger,
      finance: {
        ...clip.state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
  };
}

/** Finds one pond by id without exposing the collection shape to callers. */
function pondById(state: FarmState, pondId: string): FishPondState | undefined {
  return (state.extendedSystems?.aquaculture?.ponds ?? []).find(
    (pond) => pond.id === pondId,
  );
}

/** Finds the pond that reserves a field for aquaculture. */
export function fishPondForField(
  state: FarmState,
  fieldId: string,
): FishPondState | undefined {
  return (state.extendedSystems?.aquaculture?.ponds ?? []).find(
    (pond) => pond.fieldId === fieldId,
  );
}

/** Explains why a field cannot be converted into a pond site. */
export function fishPondFieldBuildBlock(
  state: FarmState,
  field: FarmState['fields'][number],
): { readonly reason: string; readonly enablingTool: string } | null {
  const parcel = state.land?.parcels.find(
    (entry) => entry.parcelId === field.parcelId,
  );
  if (parcel === undefined || parcel.tenure !== 'owned') {
    return {
      reason: 'field is not owned',
      enablingTool: 'buy_land',
    };
  }
  const setback = waterSetbackGate(state, field.id);
  if (setback.violation) {
    return {
      reason: `field is within ${setback.requiredM} m of a water body`,
      enablingTool: 'get_field_status',
    };
  }
  if (field.energyUse !== undefined || field.enterpriseUse !== undefined) {
    return {
      reason: 'field is assigned to another enterprise',
      enablingTool: 'get_field_status',
    };
  }
  if (field.cropStand !== undefined) {
    return {
      reason: 'field still has a standing crop',
      enablingTool: 'harvest_field',
    };
  }
  if (field.perennialBlock !== undefined) {
    return {
      reason: 'field contains a perennial block',
      enablingTool: 'remove_perennial_block',
    };
  }
  if (
    field.protectedStructure !== undefined ||
    (field.pastureAcres ?? 0) > 0 ||
    (field.intercrop !== undefined &&
      field.intercrop.terminatedYearIndex === undefined)
  ) {
    return {
      reason: 'field is occupied by another production system',
      enablingTool: 'get_field_status',
    };
  }
  if (
    state.workOrders.some(
      (order) =>
        order.fieldId === field.id &&
        !['complete', 'cancelled', 'failed'].includes(order.status),
    )
  ) {
    return {
      reason: 'field has pending work',
      enablingTool: 'cancel_work_order',
    };
  }
  return null;
}

// @lat: [[environmental-systems#Environmental systems#Waste handling#Night-bound inspection and advisory separation]]
/** Derives the sale grade from recorded pond health instead of a fixed label. */
export function fishGrade(healthPct: number | undefined): 'A' | 'B' | 'C' {
  const health = healthPct ?? 100;
  for (const threshold of FISH_GRADE_HEALTH_THRESHOLDS) {
    if (health >= threshold.minHealthPct) return threshold.grade;
  }
  return 'C';
}

/**
 * Per-pond economics readout: capital, variable cost, expected survival and
 * payback derived from the published constants and the pond's own stocking.
 * Payback is capital / annual operating margin, so a 120-day fish cycle does
 * not pretend to repay a multi-year pond asset in one season.
 */
export function fishPondEconomics(pond: FishPondState) {
  const acres = pond.acres ?? 0;
  const stocking =
    pond.fingerlings ?? Math.floor(acres * MAX_FINGERLINGS_PER_ACRE);
  const capitalCents = Math.round(acres * POND_CAPITAL_CENTS_PER_ACRE);
  const stockingCostCents =
    stocking * (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING);
  const careVisits = Math.ceil(FISH_GROWTH_DAYS / 3);
  const careCostCents = careVisits * POND_CARE_COST_CENTS;
  const expectedSurvivalPct =
    (1 - FISH_DAILY_MORTALITY_RATE) ** FISH_GROWTH_DAYS * 100;
  const expectedDeaths = Math.max(
    0,
    Math.round(stocking * (1 - expectedSurvivalPct / 100)),
  );
  const disposalCostCents =
    expectedDeaths * POND_MORTALITY_DISPOSAL_CENTS_PER_FISH;
  const expectedHarvestLb = Math.round(
    stocking * (expectedSurvivalPct / 100) * FISH_LB_PER_FINGERLING,
  );
  const expectedRevenueCents = Math.round(
    expectedHarvestLb *
      fishProvisionalPrice().centsPerLb *
      (FISH_GRADE_MULTIPLIER['A'] ?? 1),
  );
  const variableCostCents =
    stockingCostCents + careCostCents + disposalCostCents;
  const operatingMarginCents = expectedRevenueCents - variableCostCents;
  return {
    capitalCents,
    stockingCostCents,
    careCostCents,
    disposalCostCents,
    variableCostCents,
    expectedSurvivalPct: Math.round(expectedSurvivalPct * 10) / 10,
    expectedHarvestLb,
    expectedRevenueCents,
    operatingMarginCents,
    estimatedPaybackYears:
      operatingMarginCents > 0
        ? Math.round((capitalCents / operatingMarginCents) * 10) / 10
        : null,
    basis: 'published constants; grade-A revenue, care every 3 days',
  };
}

/** Read-only grow-out status used by the pond status tool and observation. */
export function fishPondStatus(pond: FishPondState, clock: SimClock) {
  const daysGrowing = Math.max(
    0,
    (clock.yearIndex - (pond.stockedYearIndex ?? clock.yearIndex)) * 365 +
      (clock.day - (pond.stockedDay ?? clock.day)),
  );
  // Growth is driven by real Night ticks, not by wall-clock elapsed days: a
  // ration-stunted pond must not look mature just because the season advanced.
  const growthDays = pond.growthDays ?? 0;
  const daysPastMaturity =
    pond.maturedYearIndex === undefined || pond.maturedDay === undefined
      ? 0
      : Math.max(
          0,
          (clock.yearIndex - pond.maturedYearIndex) * 365 +
            (clock.day - pond.maturedDay),
        );
  const growthFactor = Math.min(1, growthDays / FISH_GROWTH_DAYS);
  const estimatedHarvestLb =
    pond.fingerlings === undefined
      ? 0
      : Math.round(pond.fingerlings * FISH_LB_PER_FINGERLING * growthFactor);
  return {
    id: pond.id,
    fieldId: pond.fieldId,
    acres: pond.acres,
    fingerlings: pond.fingerlings ?? 0,
    daysGrowing,
    growthDays,
    daysPastMaturity,
    daysRemaining: Math.max(0, FISH_GROWTH_DAYS - growthDays),
    harvestReady:
      pond.fingerlings !== undefined && growthDays >= FISH_GROWTH_DAYS,
    healthPct: pond.healthPct ?? 100,
    grade: fishGrade(pond.healthPct),
    gradeBasis: 'persisted-state' as const,
    gradeSettlementInput: true,
    survivalPct: pond.survivalPct ?? 100,
    ration: pond.ration ?? 'plan',
    oxygenPct: pond.oxygenPct ?? 100,
    diseasePressurePct: pond.diseasePressurePct ?? 0,
    diseaseName: pond.diseaseName ?? null,
    diseaseSeverityPct: pond.diseaseSeverityPct ?? 0,
    diseaseDaysRemaining: pond.diseaseDaysRemaining ?? 0,
    diseaseTreatmentDaysRemaining: pond.diseaseTreatmentDaysRemaining ?? 0,
    contaminationPct: pond.contaminationPct ?? 0,
    conditionPct: pond.conditionPct ?? 100,
    waterLPerAcreToday: POND_WATER_L_PER_ACRE_DAY,
    waterLToday: (pond.acres ?? 0) * POND_WATER_L_PER_ACRE_DAY,
    waterDeliveredLToday: pond.waterDeliveredLToday ?? 0,
    waterShortagePct: pond.waterShortagePct ?? 0,
    residueLb: pond.residueLb ?? 0,
    residueDisposalCents: Math.round(
      (pond.residueLb ?? 0) * POND_RESIDUE_DISPOSAL_CENTS_PER_LB,
    ),
    residueDigested: pond.residueDigestedYearIndex === clock.yearIndex,
    worstNightDeaths: pond.worstNightDeaths ?? 0,
    seasonStartDay: POND_SEASON_START_DAY,
    seasonEndDay: POND_SEASON_END_DAY,
    growthTargetDays: FISH_GROWTH_DAYS,
    /** Estimated harvested weight from the same formula harvestFishPond prices. */
    estimatedHarvestLb,
    harvestEstimateBasis:
      'current live head x 1.5 lb per fingerling x growth progress, the harvest pricing basis',
    inSeason:
      clock.day >= POND_SEASON_START_DAY && clock.day <= POND_SEASON_END_DAY,
    lateHarvestMortalityEstimatePct: Math.max(
      0,
      Math.round(
        100 * (1 - (1 - FISH_DAILY_MORTALITY_RATE) ** daysPastMaturity),
      ),
    ),
  };
}

/**
 * Season gate for pond actions. A pond stocked in an earlier year may finish
 * its grow-out in the early days of the next year, so carry-over harvests stay
 * legal; starting a fresh cycle outside the published window is refused.
 */
function pondActionInSeason(clock: SimClock, pond?: FishPondState): boolean {
  if (clock.day >= POND_SEASON_START_DAY && clock.day <= POND_SEASON_END_DAY) {
    return true;
  }
  return (
    pond !== undefined &&
    pond.stockedYearIndex !== undefined &&
    pond.stockedYearIndex < clock.yearIndex &&
    clock.day < POND_SEASON_START_DAY
  );
}

/** Drought severity read from live weather, used to cut pond water supply. */
function pondDroughtSeverity(seed: string, day: number): number {
  const weather = dailyWeather(seed, Math.max(1, Math.min(365, day)));
  if (weather.precipMm > 2) return 0;
  const heat = Math.max(0, Math.min(1, (weather.tMaxC - 25) / 15));
  const dryness = Math.max(0, Math.min(1, 1 - weather.precipMm / 2));
  return Math.max(0, Math.min(1, heat * dryness));
}

/**
 * Farm-wide daily pond supply. An absent water system is an unmetered
 * catchment bounded by total pond demand and curtailed by drought; explicit
 * rights or wells are shared across stocked ponds so real shortfalls reach
 * growth and health.
 */
function pondWaterSupplyL(
  state: FarmState,
  droughtSeverity: number,
  totalDemandL: number,
): number {
  const water = state.water;
  const wells = water?.wells ?? [];
  const rights = water?.rights ?? [];
  if (wells.length === 0 && rights.length === 0) {
    return totalDemandL * (1 - droughtSeverity * 0.75);
  }
  let delivered = 0;
  if (wells.length > 0) {
    for (const well of wells) {
      const condition = Math.max(0, Math.min(1, (well.condition ?? 100) / 100));
      delivered +=
        Math.max(0, well.capacityLpm) *
        1440 *
        condition *
        (1 - droughtSeverity * 0.25);
    }
  } else {
    for (const right of rights) {
      const allocationMl = Math.max(
        0,
        right.allocationMl ?? right.annualLimitMl ?? 0,
      );
      const curtailment = Math.max(
        0,
        Math.min(1, (right.curtailmentPct ?? 0) / 100),
      );
      delivered +=
        (allocationMl / 365) *
        1_000_000 *
        (1 - curtailment) *
        (1 - droughtSeverity * 0.5);
    }
  }
  return Math.max(0, delivered);
}

/** Clamp helper for bounded pond percentages. */
function clampPondPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Dissolved-oxygen level 0..100 for a pond Night. Hot, dry weather and dense
 * stocking depress oxygen; explicit clamp so heat plus crowding cannot go
 * negative or exceed saturation.
 */
export function pondOxygenPct(input: {
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly acres: number;
  readonly fingerlings?: number;
}): number {
  const acres = Math.max(0, input.acres);
  const capacity = Math.max(1, acres * MAX_FINGERLINGS_PER_ACRE);
  const density = Math.max(
    0,
    Math.min(1.5, (input.fingerlings ?? 0) / capacity),
  );
  const heat = Math.max(0, Math.min(1, (input.tMaxC - 25) / 15));
  const dry = input.precipMm < 1 ? 1 : input.precipMm < 5 ? 0.5 : 0;
  return clampPondPct(100 - heat * 30 - dry * 20 - density * 25);
}

/**
 * Disease pressure 0..100: per-pond illness from low health, low survival
 * and low oxygen, plus shared-water exposure from other stocked ponds
 * already above the alert threshold. Explicit clamp.
 */
export function pondDiseasePressure(
  pond: FishPondState,
  ponds: readonly FishPondState[],
): number {
  const health = pond.healthPct ?? 100;
  const survival = pond.survivalPct ?? 100;
  const oxygen = pond.oxygenPct ?? 100;
  const perPond =
    (100 - health) * 0.5 +
    (100 - survival) * 0.3 +
    (oxygen < POND_OXYGEN_ALERT_PCT
      ? (POND_OXYGEN_ALERT_PCT - oxygen) * 0.5
      : 0);
  const shared = ponds.filter(
    (other) =>
      other.id !== pond.id &&
      other.fingerlings !== undefined &&
      (other.diseasePressurePct ?? 0) >= POND_DISEASE_ALERT_PCT,
  ).length;
  return clampPondPct(perPond + shared * 5);
}

/** Paid aeration visit: restores dissolved oxygen for one pond. */
export function aerateFishPond(
  state: FarmState,
  pondId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  const pond = pondById(state, pondId);
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (pond.fingerlings === undefined) {
    return { ok: false, code: 'POND_NOT_STOCKED' };
  }
  if (
    pond.lastAerateYearIndex === clock.yearIndex &&
    pond.lastAerateDay === clock.day
  ) {
    return { ok: false, code: 'ALREADY_AERATED' };
  }
  const worker = (state.labour?.workers ?? []).find((candidate) =>
    workerAvailable(candidate, 1),
  );
  if (worker === undefined) {
    return {
      ok: false,
      code: 'WORKER_UNAVAILABLE',
      enablingTool: 'hire_worker',
    };
  }
  const costCents = POND_AERATE_COST_CENTS;
  const ledger = postLedgerEntry(state.ledger, clock, `Aerate ${pondId}`, [
    { accountId: 'fuel', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  const aerated: FishPondState = {
    ...pond,
    oxygenPct: clampPondPct((pond.oxygenPct ?? 100) + 30),
    lastAerateYearIndex: clock.yearIndex,
    lastAerateDay: clock.day,
  };
  return {
    ok: true,
    quantity: 0,
    revenueCents: 0,
    pondId,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (entry) => (entry.id === pondId ? aerated : entry),
          ),
        },
      },
    },
  };
}

/** Paid disease-treatment visit: knocks back pond disease pressure. */
export function treatFishPond(
  state: FarmState,
  pondId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  const pond = pondById(state, pondId);
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (pond.fingerlings === undefined) {
    return { ok: false, code: 'POND_NOT_STOCKED' };
  }
  if (
    pond.lastTreatYearIndex === clock.yearIndex &&
    pond.lastTreatDay === clock.day
  ) {
    return { ok: false, code: 'ALREADY_TREATED' };
  }
  const worker = (state.labour?.workers ?? []).find((candidate) =>
    workerAvailable(candidate, 1),
  );
  if (worker === undefined) {
    return {
      ok: false,
      code: 'WORKER_UNAVAILABLE',
      enablingTool: 'hire_worker',
    };
  }
  const costCents = POND_TREAT_COST_CENTS;
  const ledger = postLedgerEntry(state.ledger, clock, `Treat ${pondId}`, [
    { accountId: 'veterinary', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  const treated: FishPondState = {
    ...pond,
    diseasePressurePct: clampPondPct((pond.diseasePressurePct ?? 0) - 50),
    healthPct: Math.min(100, (pond.healthPct ?? 100) + 5),
    ...(pond.diseaseName === undefined
      ? {}
      : {
          diseaseSeverityPct: clampPondPct((pond.diseaseSeverityPct ?? 0) - 50),
          diseaseTreatmentDaysRemaining: POND_DISEASE_TREATMENT_WINDOW_DAYS,
        }),
    lastTreatYearIndex: clock.yearIndex,
    lastTreatDay: clock.day,
  };
  return {
    ok: true,
    quantity: 0,
    revenueCents: 0,
    pondId,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (entry) => (entry.id === pondId ? treated : entry),
          ),
        },
      },
    },
  };
}

/**
 * Paid pond-structure repair: restores condition points on the pond's
 * structures[] entry at a bounded per-point charge. The same condition
 * write-down is what `environmentalQualityBreakdown` prices into NAV, so
 * repair pays back exactly the book quality it restores.
 */
export function repairFishPond(
  state: FarmState,
  pondId: string,
  clock: SimClock,
  points?: number,
): AnimalEnterpriseResult {
  const pond = pondById(state, pondId);
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const index = state.structures.findIndex((entry) => entry.id === pondId);
  if (index === undefined || index < 0) {
    return { ok: false, code: 'UNKNOWN_STRUCTURE' };
  }
  const structure = state.structures[index];
  if (structure === undefined) return { ok: false, code: 'UNKNOWN_STRUCTURE' };
  const condition = Math.max(0, Math.min(100, structure.condition ?? 100));
  const missing = 100 - condition;
  if (missing <= 1e-9) return { ok: false, code: 'NOTHING_TO_REPAIR' };
  const requested =
    Number.isSafeInteger(points) && (points as number) > 0
      ? (points as number)
      : missing;
  const nextCondition = Math.min(
    100,
    condition + Math.max(Math.min(1, missing), Math.min(missing, requested)),
  );
  const restoredPoints = Math.max(0, nextCondition - condition);
  // Price each restored point at the structure value it restores so the
  // repair cannot mint NAV (FP-22).
  const costCents = Math.ceil(
    restoredPoints * pondRepairCentsPerPoint(structure),
  );
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      enablingTool: 'borrow_operating_line',
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Repair fish pond ${pondId}`,
    [
      { accountId: 'repairs', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const structures = [...state.structures];
  // Single condition-write authority: resale is recomputed from the stable
  // full-condition basis alongside condition, so a repair cannot mint NAV and
  // NAV keeps equalling the structure's resale quote.
  structures[index] = applyStructureConditionWrite(structure, nextCondition);
  const ponds = (state.extendedSystems?.aquaculture?.ponds ?? []).map(
    (entry) =>
      entry.id === pondId ? { ...entry, conditionPct: nextCondition } : entry,
  );
  return {
    ok: true,
    quantity: restoredPoints,
    revenueCents: 0,
    costCents,
    pondId,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures,
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: { ...state.extendedSystems?.aquaculture, ponds },
      },
    },
  };
}

/** Books a harvest work order so pond harvests obey the scheduler. */
export function createFishHarvestWorkOrder(
  state: FarmState,
  pondId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  const pond = pondById(state, pondId);
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (pond.fieldId.length === 0) {
    return {
      ok: false,
      code: 'UNKNOWN_FIELD',
      enablingTool: 'build_fish_pond',
    };
  }
  const id = uniqueNoticeId(
    `WO-FISH-${pondId}-${clock.yearIndex}-${clock.day}`,
    state.workOrders,
  );
  const order = createWorkOrder({
    id,
    operation: 'harvest',
    fieldId: pond.fieldId,
    acres: pond.acres,
    createdTick: clock.ticks,
    effectData: { kind: 'harvest_crop', cropId: 'fish' },
    plan: {
      passes: 1,
      distanceKm: 0,
      fieldEfficiency: 1,
      areaRateHaH: 0,
      areaRateAcH: pond.acres,
      timeHours: pond.acres,
    },
  });
  return {
    ok: true,
    state: { ...state, workOrders: [...state.workOrders, order] },
    quantity: 0,
    revenueCents: 0,
    workOrderId: id,
  };
}

/** Overnight growth, survival and health for stocked ponds; additive for pond-free runs. */
export function advanceAquacultureNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  if (clock.phase !== 'night') return state;
  const aquaculture = state.extendedSystems?.aquaculture;
  if (aquaculture === undefined || aquaculture.ponds.length === 0) return state;
  const stocked = aquaculture.ponds.some(
    (pond) => pond.fingerlings !== undefined,
  );
  if (!stocked) return state;

  const notices = [...state.notices];
  const addNotice = (code: string, message: string): void => {
    const id = uniqueNoticeId(
      `NOTICE-POND-${clock.yearIndex}-${clock.day}-${code}`,
      notices,
    );
    notices.push({
      id,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code,
      message,
    });
  };
  if (
    clock.day === POND_SEASON_START_DAY ||
    clock.day === POND_SEASON_END_DAY
  ) {
    addNotice(
      'POND_SEASON',
      `${AQUACULTURE_SEASON_CHAIN.title} ${clock.day === POND_SEASON_START_DAY ? 'opened' : 'is closing'}`,
    );
  }

  const drought = pondDroughtSeverity(seed, clock.day);
  const weatherDay = Math.max(1, Math.min(365, clock.day));
  const weather = dailyWeather(seed, weatherDay);
  const hotDry = weather.tMaxC >= 30 && weather.precipMm < 1;
  const totalPondDemandL = aquaculture.ponds.reduce(
    (total, pond) =>
      pond.fingerlings === undefined
        ? total
        : total + pond.acres * POND_WATER_L_PER_ACRE_DAY,
    0,
  );
  const totalPondWaterSupplyL = pondWaterSupplyL(
    state,
    drought,
    totalPondDemandL,
  );
  const waterAllocationFactor =
    totalPondDemandL > 0
      ? Math.min(1, totalPondWaterSupplyL / totalPondDemandL)
      : 0;
  let mortalityDisposalCents = 0;
  let maintenanceFeedCents = 0;
  const nightDeaths = new Map<string, number>();
  const ponds = aquaculture.ponds.map((pond) => {
    if (pond.fingerlings === undefined) return pond;
    const pondField = state.fields.find((entry) => entry.id === pond.fieldId);
    const caredRecently =
      pond.lastCareYearIndex === clock.yearIndex &&
      clock.day - (pond.lastCareDay ?? -30) <= 3;
    const ration = pond.ration ?? 'plan';
    const demandL = pond.acres * POND_WATER_L_PER_ACRE_DAY;
    const deliveredL = demandL * waterAllocationFactor;
    const shortage = Math.max(
      0,
      Math.min(1, (demandL - deliveredL) / Math.max(1, demandL)),
    );
    // Runoff contamination from the pond's own field nutrient load: heavy rain
    // on a high-P/K field carries silt and nutrients into the pond, decaying
    // slowly on dry Nights. A clean field stays at zero (safe exclusion).
    let contaminationPct = pond.contaminationPct ?? 0;
    if (pondField !== undefined) {
      const runoff = runoffForField({
        field: pondField,
        precipMm: weather.precipMm,
      });
      const runoffSignal = Math.min(
        100,
        Math.round((runoff.phosphorusKgHa + runoff.potassiumKgHa) * 10),
      );
      contaminationPct = clampPondPct(
        0.7 * contaminationPct + 0.3 * runoffSignal,
      );
    }
    const contaminationStress = Math.min(1, contaminationPct / 100) * 0.5;
    const resourceStress = Math.min(
      1,
      shortage + (ration === 'over' ? 0.2 : 0) + contaminationStress,
    );
    const diseaseStress = Math.max(
      0,
      Math.min(1, (pond.diseasePressurePct ?? 0) / 100),
    );
    const healthPct = Math.max(
      30,
      Math.min(
        100,
        (pond.healthPct ?? 100) +
          (caredRecently ? 3 : -2) +
          (ration === 'over' ? -3 : 0) -
          resourceStress * 5 -
          diseaseStress,
      ),
    );
    // Dissolved oxygen from tonight's heat, rain and stocking density; paid
    // aeration earlier today already lifted the carried level.
    const aeratedToday =
      pond.lastAerateYearIndex === clock.yearIndex &&
      pond.lastAerateDay === clock.day;
    const oxygenPct = aeratedToday
      ? clampPondPct(pond.oxygenPct ?? 100)
      : pondOxygenPct({
          tMaxC: weather.tMaxC,
          precipMm: weather.precipMm,
          acres: pond.acres,
          fingerlings: pond.fingerlings,
        });
    const stress =
      (100 - healthPct) / 100 +
      (hotDry ? 0.5 : 0) +
      resourceStress * 0.5 +
      diseaseStress;
    // An acute oxygen-collapse fish kill: a pond that is both critically
    // hypoxic and stressed loses a large share of its stock in one Night, so
    // the mass-mortality branch is reachable and observable.
    const acuteCollapse =
      oxygenPct < POND_OXYGEN_COLLAPSE_PCT &&
      (shortage >= 0.5 || diseaseStress >= 0.8 || healthPct <= 35);
    const mortality = acuteCollapse
      ? Math.max(
          FISH_DAILY_MORTALITY_RATE * (1 + stress),
          POND_ACUTE_MORTALITY_RATE,
        )
      : FISH_DAILY_MORTALITY_RATE * (1 + stress);
    const previousSurvival = pond.survivalPct ?? 100;
    const survivalPct = Math.max(
      40,
      Math.min(100, previousSurvival * (1 - mortality)),
    );
    const survivingCount = Math.max(
      0,
      Math.min(
        pond.fingerlings,
        Math.round(pond.fingerlings * (survivalPct / previousSurvival)),
      ),
    );
    const deaths = pond.fingerlings - survivingCount;
    mortalityDisposalCents += deaths * POND_MORTALITY_DISPOSAL_CENTS_PER_FISH;
    nightDeaths.set(pond.id, deaths);
    // Holding a mature pond past the 120-day point keeps costing feed; a pond
    // harvested at maturity is never charged.
    if ((pond.growthDays ?? 0) >= FISH_GROWTH_DAYS) {
      maintenanceFeedCents += Math.round(
        survivingCount * POND_POST_MATURITY_FEED_CENTS_PER_FISH_PER_NIGHT,
      );
    }
    const growthDelta = ration === 'over' ? 1.25 : ration === 'under' ? 0.5 : 1;
    const growthDays = Math.min(
      FISH_GROWTH_DAYS,
      (pond.growthDays ?? 0) + (healthPct >= 50 ? growthDelta : 0),
    );
    const maturedYearIndex =
      pond.maturedYearIndex ??
      (growthDays >= FISH_GROWTH_DAYS ? clock.yearIndex : undefined);
    const maturedDay =
      pond.maturedDay ??
      (growthDays >= FISH_GROWTH_DAYS ? clock.day : undefined);
    const withOxygen: FishPondState = {
      ...pond,
      fingerlings: survivingCount,
      healthPct,
      survivalPct,
      growthDays,
      ...(maturedYearIndex === undefined ? {} : { maturedYearIndex }),
      ...(maturedDay === undefined ? {} : { maturedDay }),
      waterLPerAcreToday: POND_WATER_L_PER_ACRE_DAY,
      waterDeliveredLToday: Math.round(deliveredL),
      waterShortagePct: Math.round(shortage * 100),
      oxygenPct,
      contaminationPct,
    };
    // Disease pressure is per-pond illness plus shared-water exposure across
    // tonight's stocked ponds; paid treatment earlier today already cut it.
    const treatedToday =
      pond.lastTreatYearIndex === clock.yearIndex &&
      pond.lastTreatDay === clock.day;
    const baseDiseasePressure = treatedToday
      ? clampPondPct(pond.diseasePressurePct ?? 0)
      : pondDiseasePressure(
          withOxygen,
          aquaculture.ponds.map((candidate) =>
            candidate.id === pond.id ? withOxygen : candidate,
          ),
        );
    // Named disease episode: an untreated infection escalates to chronic; a
    // completed treatment course clears it, so it never silently recovers.
    let diseaseName = pond.diseaseName;
    let diseaseSeverity = pond.diseaseSeverityPct ?? 0;
    let diseaseDaysRemaining = pond.diseaseDaysRemaining ?? 0;
    let diseaseTreatmentDaysRemaining = pond.diseaseTreatmentDaysRemaining ?? 0;
    if (diseaseName !== undefined) {
      if (diseaseTreatmentDaysRemaining > 0) {
        diseaseSeverity = Math.max(
          0,
          diseaseSeverity - POND_DISEASE_RECOVERY_PER_NIGHT,
        );
        diseaseTreatmentDaysRemaining -= 1;
        if (diseaseTreatmentDaysRemaining === 0 && diseaseSeverity <= 20) {
          diseaseName = undefined;
          diseaseSeverity = 0;
          diseaseDaysRemaining = 0;
        }
      } else {
        diseaseSeverity = Math.min(
          100,
          diseaseSeverity + POND_DISEASE_GROWTH_PER_NIGHT,
        );
        if (diseaseDaysRemaining > 0) diseaseDaysRemaining -= 1;
      }
    } else if (baseDiseasePressure >= POND_DISEASE_ALERT_PCT) {
      diseaseName =
        oxygenPct < POND_OXYGEN_ALERT_PCT ? 'columnaris' : 'aeromonas';
      diseaseSeverity = baseDiseasePressure;
      diseaseDaysRemaining = POND_DISEASE_WINDOW_DAYS;
    }
    const diseasePressurePct = clampPondPct(
      Math.max(
        baseDiseasePressure,
        diseaseName === undefined ? 0 : diseaseSeverity,
      ),
    );
    const worstDeaths = Math.max(pond.worstNightDeaths ?? 0, deaths);
    const {
      diseaseName: _priorDiseaseName,
      diseaseSeverityPct: _priorDiseaseSeverity,
      diseaseDaysRemaining: _priorDiseaseDays,
      diseaseTreatmentDaysRemaining: _priorDiseaseTreatment,
      ...clearedDisease
    } = withOxygen;
    void _priorDiseaseName;
    void _priorDiseaseSeverity;
    void _priorDiseaseDays;
    void _priorDiseaseTreatment;
    return {
      ...(diseaseName === undefined ? clearedDisease : withOxygen),
      diseasePressurePct,
      ...(diseaseName === undefined
        ? {}
        : {
            diseaseName,
            diseaseSeverityPct: diseaseSeverity,
            diseaseDaysRemaining,
            diseaseTreatmentDaysRemaining,
          }),
      ...(worstDeaths <= 0
        ? {}
        : {
            worstNightDeaths: worstDeaths,
            worstNightDeathsYearIndex: clock.yearIndex,
            worstNightDeathsDay: clock.day,
          }),
    };
  });

  // Pond structures age with time and stress: each stocked Night wears the
  // matching structures[] entry so the condition write-down priced by
  // environmentalQualityBreakdown reflects real pond wear. Paid repair via
  // repairFishPond restores it.
  const structures = state.structures.map((structure) => {
    const pond = ponds.find(
      (candidate) =>
        candidate.id === structure.id && candidate.fingerlings !== undefined,
    );
    if (pond === undefined) return structure;
    // Base age wear plus stress wear from poor health and water shortage,
    // bounded so one Night costs at most 10 condition points. The base is a
    // fraction of a point so a grow-out does not consume the pond capital.
    const healthWear = Math.round((100 - (pond.healthPct ?? 100)) / 25);
    const shortageWear = Math.round((pond.waterShortagePct ?? 0) / 50);
    const wear = Math.max(
      0,
      Math.min(10, POND_BASE_WEAR_PER_NIGHT * (1 + healthWear + shortageWear)),
    );
    const condition = Math.max(
      0,
      Math.min(100, (structure.condition ?? 100) - wear),
    );
    return structure.condition === condition
      ? structure
      : applyStructureConditionWrite(structure, condition);
  });
  const pondsWithCondition = ponds.map((pond) => {
    const structure = structures.find((entry) => entry.id === pond.id);
    return structure === undefined
      ? pond
      : { ...pond, conditionPct: structure.condition ?? 100 };
  });

  let ledger = state.ledger;
  if (mortalityDisposalCents > 0) {
    ledger = postLedgerEntry(ledger, clock, 'Fish pond mortality disposal', [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: mortalityDisposalCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: mortalityDisposalCents,
      },
    ]);
  }
  if (maintenanceFeedCents > 0) {
    ledger = postLedgerEntry(ledger, clock, 'Fish pond maintenance feed', [
      {
        accountId: 'feed',
        direction: 'debit',
        amountCents: maintenanceFeedCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: maintenanceFeedCents,
      },
    ]);
  }

  for (const pond of ponds) {
    if (pond.fingerlings === undefined) continue;
    if ((pond.waterShortagePct ?? 0) > 5) {
      addNotice(
        'POND_WATER_SHORTAGE',
        `${pond.id} received ${pond.waterDeliveredLToday ?? 0} L against ${Math.round(pond.acres * POND_WATER_L_PER_ACRE_DAY)} L demand`,
      );
    }
    if ((pond.oxygenPct ?? 100) < POND_OXYGEN_ALERT_PCT) {
      addNotice(
        'POND_OXYGEN_ALERT',
        `${pond.id} dissolved oxygen is ${pond.oxygenPct ?? 100}%: aerate (aerate_fish_pond) before stock stress compounds`,
      );
    }
    if ((pond.diseasePressurePct ?? 0) >= POND_DISEASE_ALERT_PCT) {
      addNotice(
        'POND_DISEASE_ALERT',
        `${pond.id} disease pressure is ${pond.diseasePressurePct ?? 0}%: treat (treat_fish_pond) before shared water spreads it`,
      );
    }
    const deaths = nightDeaths.get(pond.id) ?? 0;
    if (deaths > 0) {
      addNotice('POND_MORTALITY', `${pond.id} lost stock overnight`);
    }
    // Mass-mortality threshold: stamp the worst Night on the pond seam for
    // the sale guard and readout. No condemned lot is persisted: dead fish
    // have no bid, so a zero-value lot would only brick sell_fish behind the
    // refusal-only DEAD_FISH_NOT_SALEABLE guard.
    const openedWith = (pond.fingerlings ?? 0) + deaths;
    if (openedWith > 0 && deaths / openedWith >= POND_MASS_MORTALITY_SHARE) {
      addNotice(
        'POND_MORTALITY',
        `${pond.id} suffered mass mortality overnight (${deaths} of ${openedWith} lost): dead stock is not saleable`,
      );
    }
    const careOverdue = !(
      pond.lastCareYearIndex === clock.yearIndex &&
      clock.day - (pond.lastCareDay ?? -30) <= 3
    );
    if ((pond.growthDays ?? 0) >= FISH_GROWTH_DAYS) {
      addNotice('POND_HARVEST_READY', `${pond.id} is ready to harvest`);
    } else if ((pond.survivalPct ?? 100) < 70 || (pond.healthPct ?? 100) < 60) {
      addNotice('POND_HEALTH_ALERT', `${pond.id} needs care`);
    } else if (careOverdue) {
      addNotice('POND_CARE_DUE', `${pond.id} needs feed and water`);
    }
  }

  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    notices,
    structures,
    extendedSystems: {
      ...state.extendedSystems,
      aquaculture: {
        ...state.extendedSystems?.aquaculture,
        ponds: pondsWithCondition,
      },
    },
  };
}

/** Builds a fish pond on an owned field as a capital structure. */
export function buildFishPond(
  state: FarmState,
  fieldId: string,
  acres: number,
  clock: SimClock,
): AnimalEnterpriseResult {
  if (!Number.isFinite(acres) || acres <= 0) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
  if (ponds.length >= MAX_FISH_PONDS) {
    return { ok: false, code: 'POND_LIMIT_REACHED' };
  }
  const field = state.fields.find((entry) => entry.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const parcel = state.land?.parcels.find(
    (entry) => entry.parcelId === field.parcelId,
  );
  if (parcel === undefined || parcel.tenure !== 'owned') {
    return {
      ok: false,
      code: 'FIELD_NOT_OWNED',
      enablingTool: 'buy_land',
    };
  }
  const setback = waterSetbackGate(state, fieldId);
  if (setback.violation) {
    return {
      ok: false,
      code: 'WATER_SETBACK_VIOLATION',
      enablingTool: 'get_field_status',
      details: {
        fieldId,
        distanceM: setback.distanceM,
        requiredM: setback.requiredM,
      },
    };
  }
  const fieldUseBlock = fishPondFieldBuildBlock(state, field);
  if (fieldUseBlock !== null) {
    return {
      ok: false,
      code: 'FIELD_UNAVAILABLE',
      enablingTool: fieldUseBlock.enablingTool,
    };
  }
  if (ponds.some((candidate) => candidate.fieldId === fieldId)) {
    return { ok: false, code: 'FIELD_ALREADY_PONDED' };
  }
  if (acres > field.acres) return { ok: false, code: 'CAPACITY_EXCEEDED' };
  if (Math.abs(acres - field.acres) > 1e-6) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      enablingTool: 'get_field_status',
      details: {
        fieldId,
        requestedAcres: acres,
        fieldAcres: field.acres,
        reason: 'fish ponds reserve the entire field from crop development',
      },
    };
  }
  const capitalCents = Math.round(acres * POND_CAPITAL_CENTS_PER_ACRE);
  if (state.finance.cashCents < capitalCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      enablingTool: 'borrow_operating_line',
    };
  }
  const pondSequence =
    Math.max(
      state.extendedSystems?.aquaculture?.pondSequence ?? 0,
      ponds.length,
    ) + 1;
  const pond: FishPondState = {
    id: uniqueNoticeId(`POND-${clock.yearIndex}-${pondSequence}`, [
      ...state.structures,
      ...ponds,
    ]),
    fieldId,
    acres,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
  };
  const ledger = postLedgerEntry(state.ledger, clock, `Fish pond ${pond.id}`, [
    { accountId: 'equipment', direction: 'debit', amountCents: capitalCents },
    { accountId: 'cash', direction: 'credit', amountCents: capitalCents },
  ]);
  return {
    ok: true,
    quantity: acres,
    revenueCents: 0,
    pondId: pond.id,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures: [
        ...state.structures,
        {
          id: pond.id,
          name: 'Fish pond',
          capacity: Math.round(acres),
          capacityUnit: 'acres',
          condition: 100,
          resaleValueCents: capitalCents,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: { ponds: [...ponds, pond], pondSequence },
      },
    },
  };
}

/** Stocks a pond with fingerlings and feed. */
export function stockFishPond(
  state: FarmState,
  pondId: string,
  fingerlings: number,
  clock: SimClock,
): AnimalEnterpriseResult {
  const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
  const index = ponds.findIndex((candidate) => candidate.id === pondId);
  const pond = ponds[index];
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (pond.fingerlings !== undefined) {
    return { ok: false, code: 'ALREADY_STOCKED' };
  }
  if (!pondActionInSeason(clock, pond)) {
    return {
      ok: false,
      code: 'OUT_OF_SEASON',
      enablingTool: 'get_lifecycle_chain',
    };
  }
  if (!Number.isSafeInteger(fingerlings) || fingerlings < 1) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  const perAcreCap = Math.floor(pond.acres * MAX_FINGERLINGS_PER_ACRE);
  if (fingerlings > perAcreCap) {
    return {
      ok: false,
      code: 'FINGERLING_CAP_EXCEEDED',
      enablingTool: 'build_fish_pond',
    };
  }
  const costCents =
    fingerlings * (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING);
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      enablingTool: 'borrow_operating_line',
    };
  }
  const ledger = postLedgerEntry(state.ledger, clock, `Stocking ${pondId}`, [
    { accountId: 'livestock', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  const stocked = [...ponds];
  const {
    maturedYearIndex: _maturedYear,
    maturedDay: _maturedDay,
    ...unmatured
  } = pond;
  void _maturedYear;
  void _maturedDay;
  stocked[index] = {
    ...unmatured,
    fingerlings,
    stockedYearIndex: clock.yearIndex,
    stockedDay: clock.day,
    stockedCostCents: costCents,
    growthDays: 0,
    healthPct: 100,
    survivalPct: 100,
    lastCareYearIndex: clock.yearIndex,
    lastCareDay: clock.day,
    ration: 'plan',
  };
  return {
    ok: true,
    quantity: fingerlings,
    revenueCents: 0,
    pondId,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: stocked,
        },
      },
    },
  };
}

/** Re-validates the bound operator before a tool-driven pond harvest completes. */
function fishHarvestOperatorAvailable(
  state: FarmState,
  operatorId: string,
): boolean {
  if (operatorId === 'W-owner') {
    return (state.extendedSystems?.wellbeing?.fatigue ?? 0) < 90;
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  return worker !== undefined && workerAvailable(worker, 1);
}

/**
 * Posts the same fuel and machine-wear charge a scheduler pass would book for
 * the harvest order, so tool-side completion cannot bypass the cost path.
 */
function postFishHarvestCosts(
  state: FarmState,
  order: WorkOrderState,
  clock: SimClock,
): FarmState {
  if (order.machineId === null) return state;
  const hours = order.areaRateAcH > 0 ? order.acres / order.areaRateAcH : 1;
  const burnLitres = workOrderFuelBurnL({
    state,
    machineId: order.machineId,
    operation: order.operation,
    hours,
    clock,
    fieldId: order.fieldId,
  });
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === order.machineId,
  );
  const onBoardTank = machine !== undefined && machine.fuelTankL !== undefined;
  const dieselCentsPerL = dieselQuoteCentsPerL({
    supplyShocks: state.supplyShocks,
    market: state.market,
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  const fuelCents =
    burnLitres > 0 && !onBoardTank
      ? Math.max(
          1,
          Math.round(burnLitres * fuelBurnPriceCentsPerL(dieselCentsPerL)),
        )
      : 0;
  const wearCents = Math.max(0, Math.round(hours * 100));
  const total = fuelCents + wearCents;
  if (total <= 0) return state;
  const entries: {
    accountId: string;
    direction: 'debit' | 'credit';
    amountCents: number;
  }[] = [];
  if (fuelCents > 0) {
    entries.push({
      accountId: 'fuel',
      direction: 'debit',
      amountCents: fuelCents,
    });
  }
  if (wearCents > 0) {
    entries.push({
      accountId: 'repairs',
      direction: 'debit',
      amountCents: wearCents,
    });
  }
  entries.push({
    accountId: 'cash',
    direction: 'credit',
    amountCents: total,
  });
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `${order.id} costs`,
    entries,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Harvests a stocked pond; immature growth is reflected in weight and grade. */
export function harvestFishPond(
  state: FarmState,
  pondId: string,
  clock: SimClock,
  workOrderId?: string,
): AnimalEnterpriseResult {
  const pond = pondById(state, pondId);
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (
    pond.fingerlings === undefined ||
    pond.stockedYearIndex === undefined ||
    pond.stockedDay === undefined
  ) {
    return { ok: false, code: 'POND_NOT_STOCKED' };
  }
  if (!pondActionInSeason(clock, pond)) {
    return {
      ok: false,
      code: 'OUT_OF_SEASON',
      enablingTool: 'get_lifecycle_chain',
    };
  }
  const order = state.workOrders.find((entry) => entry.id === workOrderId);
  if (workOrderId === undefined || order === undefined) {
    return {
      ok: false,
      code: 'WORK_ORDER_REQUIRED',
      enablingTool: 'harvest_fish_pond',
    };
  }
  if (
    order.operation !== 'harvest' ||
    order.fieldId !== pond.fieldId ||
    order.status !== 'active'
  ) {
    return {
      ok: false,
      code: 'WORK_ORDER_NOT_ACTIVE',
      enablingTool: 'activate_work_order',
    };
  }
  if (
    order.operatorId !== null &&
    !fishHarvestOperatorAvailable(state, order.operatorId)
  ) {
    return {
      ok: false,
      code: 'OPERATOR_EXHAUSTED',
      enablingTool: 'delegate_work_order',
    };
  }
  if (order.machineId !== null) {
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    if (machine === undefined) {
      return {
        ok: false,
        code: 'MACHINE_OUT_OF_SERVICE',
        enablingTool: 'buy_machine',
      };
    }
    const verdict = machineCapabilityVerdict(state, order, machine);
    if (!verdict.ok) {
      const enablingTool =
        typeof verdict.data.enablingTool === 'string'
          ? verdict.data.enablingTool
          : 'activate_work_order';
      return {
        ok: false,
        code: verdict.code,
        enablingTool,
      };
    }
  }
  const status = fishPondStatus(pond, clock);
  if (status.growthDays <= 0) return { ok: false, code: 'NOT_READY' };
  // Nightly mortality already removed integer deaths from `fingerlings`, so
  // applying survivalPct again here would double-count the loss.
  const surviving = pond.fingerlings;
  const growthFactor = Math.min(1, status.growthDays / FISH_GROWTH_DAYS);
  const quantityLb = Math.max(
    0,
    Math.round(surviving * FISH_LB_PER_FINGERLING * growthFactor),
  );
  if (quantityLb <= 0) return { ok: false, code: 'NO_SURVIVORS' };
  let grade = fishGrade(pond.healthPct);
  if (status.growthDays < FISH_GROWTH_DAYS) {
    const immatureGrade: 'B' | 'C' =
      status.growthDays < FISH_GROWTH_DAYS / 2 ? 'C' : 'B';
    if (
      (FISH_GRADE_MULTIPLIER[immatureGrade] ?? 1) <
      (FISH_GRADE_MULTIPLIER[grade] ?? 1)
    ) {
      grade = immatureGrade;
    }
  }
  const valueCents = Math.round(
    quantityLb *
      fishProvisionalPrice().centsPerLb *
      (FISH_GRADE_MULTIPLIER[grade] ?? 1),
  );
  const lotId = uniqueNoticeId(
    `FISH-${pondId}-${clock.yearIndex}-${clock.day}`,
    state.inventory,
  );
  const costed = postFishHarvestCosts(state, order, clock);
  const stockedCostCents = Math.max(0, Math.round(pond.stockedCostCents ?? 0));
  const ledger =
    stockedCostCents > 0
      ? postLedgerEntry(
          costed.ledger,
          clock,
          `Fish harvest reclassification ${pondId}`,
          [
            {
              accountId: 'inventory',
              direction: 'debit',
              amountCents: stockedCostCents,
            },
            {
              accountId: 'livestock',
              direction: 'credit',
              amountCents: stockedCostCents,
            },
          ],
        )
      : costed.ledger;
  const activeOrder =
    costed.workOrders.find((entry) => entry.id === order.id) ?? order;
  const completedOrder = completeWorkOrder({
    ...activeOrder,
    progressPct: 100,
  });
  const workOrders = costed.workOrders.map((entry) =>
    entry.id === order.id ? completedOrder : entry,
  );
  const completedState = recordCompletedWorkOrder(
    {
      ...costed,
      ledger,
      finance: {
        ...costed.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      workOrders,
      inventory: [
        ...costed.inventory,
        {
          id: lotId,
          productId: 'fish',
          quantity: quantityLb,
          unit: 'lb',
          valueCents,
          grade,
          sourcePondId: pondId,
        },
      ],
      extendedSystems: {
        ...costed.extendedSystems,
        aquaculture: {
          ...costed.extendedSystems?.aquaculture,
          ponds: (costed.extendedSystems?.aquaculture?.ponds ?? []).map(
            (entry) => {
              if (entry.id !== pondId) return entry;
              const {
                fingerlings: _harvested,
                stockedCostCents: _stockedCost,
                growthDays: _growth,
                healthPct: _health,
                survivalPct: _survival,
                lastCareYearIndex: _careYear,
                lastCareDay: _careDay,
                waterLPerAcreToday: _water,
                waterDeliveredLToday: _delivered,
                waterShortagePct: _shortage,
                ration: _ration,
                oxygenPct: _oxygen,
                diseasePressurePct: _disease,
                conditionPct: _condition,
                lastAerateYearIndex: _aerateYear,
                lastAerateDay: _aerateDay,
                lastTreatYearIndex: _treatYear,
                lastTreatDay: _treatDay,
                worstNightDeaths: _worstDeaths,
                worstNightDeathsYearIndex: _worstYear,
                worstNightDeathsDay: _worstDay,
                diseaseName: _diseaseName,
                diseaseSeverityPct: _diseaseSeverity,
                diseaseDaysRemaining: _diseaseDays,
                diseaseTreatmentDaysRemaining: _diseaseTreatment,
                contaminationPct: _contamination,
                maturedYearIndex: _maturedYear,
                maturedDay: _maturedDay,
                ...rest
              } = entry;
              void _harvested;
              void _stockedCost;
              void _growth;
              void _health;
              void _survival;
              void _careYear;
              void _careDay;
              void _water;
              void _delivered;
              void _shortage;
              void _ration;
              void _oxygen;
              void _disease;
              void _condition;
              void _aerateYear;
              void _aerateDay;
              void _treatYear;
              void _treatDay;
              void _worstDeaths;
              void _worstYear;
              void _worstDay;
              void _diseaseName;
              void _diseaseSeverity;
              void _diseaseDays;
              void _diseaseTreatment;
              void _contamination;
              void _maturedYear;
              void _maturedDay;
              // Residue is retained as a bounded nutrient seam; the pond
              // structure keeps its capital resale basis (safe exclusion:
              // the asset is still a real, reusable pond after harvest).
              return {
                ...rest,
                residueLb: Math.round(surviving * POND_RESIDUE_LB_PER_FISH),
              };
            },
          ),
        },
      },
    },
    completedOrder,
  );
  return {
    ok: true,
    quantity: quantityLb,
    revenueCents: 0,
    pondId,
    workOrderId: order.id,
    state: completedState,
  };
}

/** Records a husbandry visit that improves pond health for the grow-out. */
export function careForFishPond(
  state: FarmState,
  pondId: string,
  clock: SimClock,
  ration: 'plan' | 'under' | 'over' = 'plan',
): AnimalEnterpriseResult {
  const pond = pondById(state, pondId);
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (pond.fingerlings === undefined) {
    return { ok: false, code: 'POND_NOT_STOCKED' };
  }
  // One husbandry visit per pond-day: the Night tick already credits a
  // recent visit for three days, so a second same-day visit would double-pay
  // health for one day's work.
  if (
    pond.lastCareYearIndex === clock.yearIndex &&
    pond.lastCareDay === clock.day
  ) {
    return { ok: false, code: 'ALREADY_CARED' };
  }
  // The published pond care spec is the single authority for hours, cost and
  // health recovery; ration scaling only adjusts the visit fee.
  const spec = CARE_TASK_SPECS.pond;
  // Pond care reserves its published hours against the day's care ledger so
  // one available hand cannot service an unbounded pond count for free.
  const pondCareHoursToday =
    (state.extendedSystems?.aquaculture?.ponds ?? [])
      .flatMap((entry) => entry.careTasks ?? [])
      .filter(
        (task) =>
          task.task === 'pond' &&
          task.yearIndex === clock.yearIndex &&
          task.day === clock.day,
      ).length * spec.hours;
  const hoursNeeded = pondCareHoursToday + spec.hours;
  const workers = state.labour?.workers ?? [];
  const workerIndex = workers.findIndex((candidate) =>
    workerAvailable(candidate, hoursNeeded),
  );
  // Owner-operated farms: the owner covers the visit unless too fatigued or
  // already at the published owner daily-hours cap.
  const ownerFatigue = state.extendedSystems?.wellbeing?.fatigue ?? 0;
  const ownerAvailable =
    ownerFatigue < 90 && hoursNeeded <= OWNER_OPERATOR_BANDS.maxHoursPerDay;
  if (workerIndex < 0 && !ownerAvailable) {
    return {
      ok: false,
      code: 'WORKER_UNAVAILABLE',
      enablingTool: 'hire_worker',
    };
  }
  const careTasks = [
    ...(pond.careTasks ?? []),
    {
      task: 'pond' as const,
      yearIndex: clock.yearIndex,
      day: clock.day,
      phase: clock.phase,
    },
  ].slice(-MAX_CARE_TASK_RECORDS);
  const cared: FishPondState = {
    ...pond,
    healthPct: Math.min(100, (pond.healthPct ?? 100) + spec.healthDelta),
    lastCareYearIndex: clock.yearIndex,
    lastCareDay: clock.day,
    ration,
    careTasks,
  };
  const costCents = Math.round(
    spec.costCents * (ration === 'over' ? 1.5 : ration === 'under' ? 0.75 : 1),
  );
  const ledger = postLedgerEntry(state.ledger, clock, `Pond care: ${pondId}`, [
    { accountId: 'feed', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  const id = uniqueNoticeId(
    `NOTICE-POND-CARE-${clock.yearIndex}-${clock.day}-${pondId}`,
    state.notices,
  );
  return {
    ok: true,
    quantity: 0,
    revenueCents: 0,
    pondId,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...state.notices,
        {
          id,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'POND_CARE',
          message: `${pondId} fed, watered and checked`,
        },
      ],
      ...(workerIndex < 0 ? {} : { labour: { ...state.labour, workers } }),
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (entry) => (entry.id === pondId ? cared : entry),
          ),
        },
      },
    },
  };
}

/**
 * Fish lot consumption gate: the shared food-safety gate is authoritative.
 * Grade C is saleable at the published FISH_GRADE_MULTIPLIER discount rather
 * than refused, and later pond changes cannot retroactively alter a harvested
 * lot; refusal codes are stable, so a repeated call publishes the same code and
 * never mutates state.
 */
export function fishLotConsumptionBlock(
  lot: InventoryLotState,
  clock: SimClock,
): LotConsumptionBlock | null {
  const block = lotConsumptionBlock(lot, clock, {
    requireTraceability: false,
  });
  if (block === null) return null;
  return { ...block, enablingTool: 'dispose_unsound_fish_lot' };
}

/** Sells fish lots at the published price. Sole lawful fish outlet. */
export function sellFish(
  state: FarmState,
  quantityLb: number,
  clock: SimClock,
  lotId?: string,
): AnimalEnterpriseResult {
  if (!Number.isSafeInteger(quantityLb) || quantityLb <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  const fishLots = state.inventory.filter(
    (lot) => lot.productId === 'fish' && lot.unit === 'lb',
  );
  let lots = fishLots;
  if (lotId !== undefined && lotId.length > 0) {
    const target = fishLots.find((lot) => lot.id === lotId);
    if (target === undefined) {
      return { ok: false, code: 'NO_SUCH_LOT' };
    }
    lots = [target];
  }
  const lien = fishLienSaleGuard(state.programsState?.applications ?? [], lots);
  if (!lien.allowed) {
    return {
      ok: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      ...(lien.enablingTool === undefined
        ? {}
        : { enablingTool: lien.enablingTool }),
    };
  }
  const isDeadLot = (lot: InventoryLotState): boolean =>
    lot.quantity <= 0 ||
    (typeof lot.grade === 'string' && lot.grade.toLowerCase() === 'dead');
  // Blocked lots (unsound, quarantined, held, residue-failed, dead) are
  // skipped so one bad lot cannot strand the whole clean harvest. The block
  // is returned only when no sellable lot remains.
  const sellableLots = lots.filter(
    (lot) => !isDeadLot(lot) && fishLotConsumptionBlock(lot, clock) === null,
  );
  if (sellableLots.length === 0) {
    if (lots.some(isDeadLot)) {
      return {
        ok: false,
        code: 'DEAD_FISH_NOT_SALEABLE',
        enablingTool: 'harvest_fish_pond',
      };
    }
    for (const lot of lots) {
      const block = fishLotConsumptionBlock(lot, clock);
      if (block !== null) {
        return {
          ok: false,
          code: block.code,
          ...(block.enablingTool === undefined
            ? {}
            : { enablingTool: block.enablingTool }),
        };
      }
    }
    return { ok: false, code: 'INSUFFICIENT_INVENTORY' };
  }
  const sellableAvailable = sellableLots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  if (quantityLb > sellableAvailable) {
    return {
      ok: false,
      code: 'INSUFFICIENT_INVENTORY',
      details: { requestedLb: quantityLb, sellableLb: sellableAvailable },
    };
  }
  let remaining = quantityLb;
  let revenueCents = 0;
  const inventory = [...state.inventory];
  for (const lot of sellableLots) {
    if (remaining <= 0) break;
    const index = inventory.findIndex((entry) => entry.id === lot.id);
    const take = Math.min(remaining, lot.quantity);
    remaining -= take;
    const perLb =
      lot.quantity > 0
        ? lot.valueCents / lot.quantity
        : fishProvisionalPrice().centsPerLb;
    // Fish grades carry their own multiplier table, distinct from the general
    // GRADE_DISCOUNTS. Price at 'US No. 1' (neutral) with a lot-grade-adjusted
    // market quote so the A premium and C discount both reach cash; no caller
    // price is accepted by this handler.
    const lotGrade =
      typeof lot.grade === 'string' && lot.grade.length > 0
        ? lot.grade
        : 'US No. 1';
    const multiplier = FISH_GRADE_MULTIPLIER[lotGrade] ?? 1;
    const gradedQuoteCents = Math.max(
      1,
      Math.round(fishProvisionalPrice().centsPerLb * multiplier),
    );
    const settledPerLb = settledLotPriceCents({
      quantity: take,
      valueCents: lot.valueCents,
      valueCentsPerUnit: perLb,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: gradedQuoteCents,
    }).priceCentsPerUnit;
    revenueCents += Math.max(0, Math.round(settledPerLb * take));
    if (take >= lot.quantity) inventory.splice(index, 1);
    else {
      inventory[index] = {
        ...lot,
        quantity: lot.quantity - take,
        valueCents: Math.max(0, lot.valueCents - Math.round(perLb * take)),
      };
    }
  }
  const ledger = postLedgerEntry(state.ledger, clock, 'Aquaculture sale', [
    { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
    {
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: revenueCents,
    },
  ]);
  return {
    ok: true,
    quantity: quantityLb,
    revenueCents,
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
  };
}

/**
 * Digests the bounded harvest residue left on a pond: a once-per-pond-year,
 * paid disposal that clears `residueLb` and posts a balanced `losses`/`cash`
 * entry. A second digest in the same year is refused without a second posting.
 */
export function digestFishPondResidue(
  state: FarmState,
  pondId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  const pond = pondById(state, pondId);
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (pond.residueDigestedYearIndex === clock.yearIndex) {
    return { ok: false, code: 'ALREADY_APPLIED' };
  }
  const residueLb = pond.residueLb ?? 0;
  if (residueLb <= 0) return { ok: false, code: 'NO_RESIDUE' };
  const costCents = Math.max(
    1,
    Math.round(residueLb * POND_RESIDUE_DISPOSAL_CENTS_PER_LB),
  );
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      enablingTool: 'borrow_operating_line',
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Pond residue digest: ${pondId}`,
    [
      { accountId: 'losses', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    quantity: residueLb,
    revenueCents: 0,
    costCents,
    pondId,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (entry) =>
              entry.id === pondId
                ? {
                    ...entry,
                    residueLb: 0,
                    residueDigestedYearIndex: clock.yearIndex,
                  }
                : entry,
          ),
        },
      },
    },
  };
}

/**
 * Destroys one unsound/quarantined/held fish lot through a paid write-off. Only
 * a lot the fish consumption gate refuses can be disposed here so a sound
 * harvest cannot be destroyed to dodge a sale; removing the lot is the once key.
 */
export function disposeUnsoundFishLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  if (lotId.length === 0) return { ok: false, code: 'VALIDATION_ERROR' };
  const lot = state.inventory.find((entry) => entry.id === lotId);
  if (lot === undefined || lot.productId !== 'fish' || lot.unit !== 'lb') {
    return { ok: false, code: 'UNKNOWN_LOT' };
  }
  const block = fishLotConsumptionBlock(lot, clock);
  if (block === null) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      details: {
        lotId,
        reason: 'only an unsound fish lot can be disposed here',
      },
    };
  }
  const lien = fishLienSaleGuard(state.programsState?.applications ?? [], [
    lot,
  ]);
  if (!lien.allowed) {
    return {
      ok: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      ...(lien.enablingTool === undefined
        ? {}
        : { enablingTool: lien.enablingTool }),
    };
  }
  const writtenOffCents = Math.max(0, Math.round(lot.valueCents));
  const ledger =
    writtenOffCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Unsound fish lot disposal ${lotId}`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: writtenOffCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: writtenOffCents,
            },
          ],
        )
      : state.ledger;
  return {
    ok: true,
    quantity: lot.quantity,
    revenueCents: 0,
    lotId,
    valueCents: writtenOffCents,
    state: {
      ...state,
      inventory: state.inventory.filter((entry) => entry.id !== lotId),
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
  };
}
