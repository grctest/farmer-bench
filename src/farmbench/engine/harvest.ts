/** Resolves crop harvest quantity, quality, nutrient settlement, and field outcomes. */
import { ToolInputError } from '../core/errors.ts';
import type { SimClock } from './clock.ts';
import { readyTickAfterDays } from './machinery.ts';
import type { DailyQualityRecord } from './phenology.ts';
import type { InventoryStorageQualityState } from './state/storage-state.ts';

/**
 * One idempotency marker shared by completion-time and Night combine loss:
 * once a harvested lot has been charged, no later pass may charge it again.
 */
declare module './state/types.ts' {
  interface InventoryLotState {
    readonly combineLossApplied?: boolean;
    /** Applied forage pricing multiplier, persisted for sale-side settlement. */
    readonly foragePriceFactor?: number;
    /** Sprout damage percent derived from wet-harvest field truth. */
    readonly sproutDamagePct?: number;
    /** Planted seed variety stamped at harvest; identity gates read this. */
    readonly varietyId?: string | null;
    /** Bounded rough-handling bruise share (percent 0..100). */
    readonly bruisePct?: number | null;
    /** Bounded bird-exposure loss share for sunflower (percent 0..100). */
    readonly birdDamagePct?: number | null;
    /** Persisted germination energy for malting barley (percent 0..100). */
    readonly germinationPct?: number | null;
    /** Bounded dry-bean split share stamped from combine settings (0..100). */
    readonly splitsPct?: number | null;
    /** Bounded dry-bean foreign-material share from header/rock/lodging (0..100). */
    readonly foreignMaterialPct?: number | null;
    /**
     * Persisted grain-path cleanout verdict stamped at harvest: true when the
     * combine's cutterbar/auger/elevator/tank path was cleaned within the
     * validity window before this lot was cut.
     */
    readonly grainPathCleanoutMet?: boolean;
    /** Cleanout hours logged against the grain path for this lot. */
    readonly grainPathCleanoutHoursLogged?: number;
    /** Straw-income once-key stamp; set when straw income posts for this lot. */
    readonly incomePostedStamp?: string | null;
  }
}

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/** True once the single authoritative combine-loss writer has settled a lot. */
export function hasCombineLossApplied(lot: {
  readonly combineLossApplied?: boolean;
}): boolean {
  return lot.combineLossApplied === true;
}

/**
 * Scheduler adapter: reads the same single-writer marker from an order effect
 * so activation can refuse a second loss application without importing lot
 * internals.
 */
export function combineLossAppliedOnOrder(order: {
  readonly effectData?: { readonly combineLossApplied?: boolean } | undefined;
}): boolean {
  return order.effectData?.combineLossApplied === true;
}

/** Structured harvest lot input exchanged between harvest callers. */
export interface HarvestLotInput {
  readonly id: string;
  readonly cropId: string;
  readonly harvestedQuantity: number;
  readonly unit: string;
  /** Source field id carried as lot provenance for sale attribution. */
  readonly fieldId?: string;
  readonly moisturePct?: number | null;
  /** Harvest-day air temperature stamped onto the lot for mycotoxin scoring. */
  readonly grainTemperatureC?: number;
  readonly testWeight?: number | null;
  readonly grade?: string | null;
  readonly valueCentsPerUnit: number;
  readonly headerMismatch?: boolean;
  /** Set by the single completion-time combine-loss writer. */
  readonly combineLossApplied?: boolean;
  /** True when this cut is priced as forage rather than grain. */
  readonly forageUse?: boolean;
  /** State-derived delay and rain-on-windrow truth behind the forage price. */
  readonly forageDaysDelayed?: number;
  readonly forageRainedOn?: boolean;
  /** Sprout damage percent derived at completion from field moisture and delay. */
  readonly sproutDamagePct?: number;
  /** State-derived Fusarium/DON risk from the head-blight window at harvest. */
  readonly donRiskPct?: number;
  readonly fusariumRejected?: boolean;
  /**
   * Planted seed variety stamped at harvest from the completed plant order.
   * Purpose: identity gates (notably ip_corn) must see a corn_early variety
   * even though the seed-SKU alias normalises it, so a hybrid lot cannot pass
   * on paperwork alone. Owner: harvest settlement; Sync: state-derived from
   * the plant work order, never a caller label.
   */
  readonly varietyId?: string | null;
  /**
   * Seed lot actually planted for this cut. Purpose: the harvested lot carries
   * its seed identity so identity-preservation gates can resolve the approved
   * SKU, purity and trait licence without re-walking the plant order.
   */
  readonly seedLotId?: string;
  /**
   * Specialty programme carried on the field at harvest. Purpose: the settle
   * path derives passedSpec solely from persisted gates plus this lot-carried
   * programme, ignoring caller-supplied grade/programme/passedSpec. Owner:
   * harvest settlement; Sync: mirrors field.specialtyIdentity.programmeId.
   */
  readonly programmeId?: string | null;
  /**
   * Grain-path cleanout evidence for this cut: a specialty lot must show a
   * cleaned cutterbar/auger/elevator/tank path, and an explicit false drops the
   * programme claim at the mint. Verdicts come from `grainPathCleanoutMetFor`.
   */
  readonly grainPathCleanoutMet?: boolean;
  /** Cleanout hours logged against the grain path for this cut. */
  readonly grainPathCleanoutHoursLogged?: number;
  /**
   * Bounded rough-handling bruise share stamped at harvest/handling.
   * Purpose: stone/bruise downgrade and storability loss must reach grade and
   * price at every outlet. Owner: harvest settlement; Sync: percent 0..100,
   * progressed by the Night holding pass, consumed by produce grade ceilings.
   */
  readonly bruisePct?: number | null;
  /** Pumpkin hand-harvest handling; rough picking bruises, careful preserves grade. */
  readonly handHarvestHandling?: 'careful' | 'rough';
  /** Potato digger id; a non-scoped digger bruises more than the crop harvester. */
  readonly diggerTypeId?: string;
  /** Field stone state in percent 0..100; stony ground bruises lifted roots. */
  readonly stoneStatePct?: number | null;
  /**
   * Bounded bird-exposure loss share for sunflower. Purpose: an unnetted stand
   * left past the harvest window loses quantity and grade that no caller label
   * can restore. Owner: harvest settlement; Sync: percent 0..100.
   */
  readonly birdDamagePct?: number | null;
  /** Persisted germination energy for malting barley at harvest. */
  readonly germinationPct?: number | null;
  /** Dry-bean split share (percent 0..100) derived from combine settings. */
  readonly splitsPct?: number | null;
  /** Dry-bean foreign-material share (percent 0..100) from header/rock/lodging. */
  readonly foreignMaterialPct?: number | null;
  readonly harvestReport?: CropHarvestReport;
  /**
   * Catalog grain-handling class of the crop being minted. Purpose: closes the
   * single lot-mint choke point to unsellable `cover_crop` lots from any caller.
   * Owner: harvest; Sync: pass the catalog profile class, never a caller claim.
   */
  readonly handlingClass?: string;
  /** Catalog base price; null means the crop has no sale by design. */
  readonly basePriceCentsPerUnit?: number | null;
  /**
   * State-derived settlement value multiplier. Purpose: a root quality factor
   * above 1 must be visible to settlement; never a caller label. Owner:
   * harvest; Sync: the same factor used to compute `valueCentsPerUnit`.
   */
  readonly settledValueFactor?: number;
  /**
   * Immutable crop-quality snapshot stamped at harvest. Purpose: ornamental
   * bunches must carry their vase-life/grade truth through the single lot-mint
   * choke point so a later sale cannot regrade them. Owner: harvest; Sync:
   * written by the harvest quality overlay, never by a caller label.
   */
  readonly storageQuality?: InventoryStorageQualityState;
}

/** Structured crop harvest report exchanged between harvest callers. */
export interface CropHarvestReport {
  readonly yieldPotentialPerAcre: number;
  readonly biologicalYieldPerAcre: number;
  readonly harvestedYieldPerAcre: number;
  readonly cumulativeDailyQuality: number;
  readonly qualityHistory: readonly DailyQualityRecord[];
  /**
   * Crop year the harvest settled in. Purpose: a later plan-variance readout
   * attributes a lot to the plan's field/year without guessing from the lot id.
   */
  readonly harvestYearIndex?: number;
  /** Combine loss wiring (06): rotor loss and cracked grain from settings. */
  readonly rotorLossPct?: number;
  readonly crackedGrainPct?: number;
  /**
   * Field stone-load ordinal (0..3) captured at harvest. Purpose: a later lot
   * readout must report the ground stones the lift actually faced without
   * trusting a caller label. Owner: harvest settlement; Sync: copied from the
   * field's stone load, absent for crops that are not stone sensitive.
   */
  readonly stoneLoad?: number;
  /** Stone bruise dockage share applied once through the value factor. */
  readonly stoneDockage?: number;
  /** Soil-class yield multiplier carried by the harvested stand. */
  readonly soilClassMultiplier?: number;
  /** Cracked-grain dockage charged against the graded per-bushel value. */
  readonly dockageCentsPerBu?: number;
  /** Forage maturity wiring (06): feed factor at cut. */
  readonly forageFeedFactor?: number;
  /** Malting wiring (06): protein/moisture/germination at harvest. */
  readonly proteinPct?: number;
  readonly germinationPct?: number;
  /** PHI wiring: the harvest fell inside a spray's pre-harvest interval. */
  readonly phiViolated?: boolean;
  /** Disease-timing wiring (04): protectant at the susceptible window. */
  readonly sprayedAtHead?: boolean;
  readonly sprayedProtectant?: boolean;
  readonly diseasePressure?: number;
  /** Bee-hazard wiring (04): bloom spray with colonies foraging. */
  readonly beeHazardLoss?: boolean;
  /**
   * Contract settlement channel at harvest. Purpose: records whether the
   * coop contract was open or the spot/feed fallback was applied, so the haircut
   * is observable later. Owner: harvest settlement; Sync: pairs with
   * `contractFactor` and the published `CONTRACT_FALLBACK_FACTOR`.
   */
  readonly contractSettlementMode?: 'contract' | 'spot_fallback';
  /** Effective book-value factor from the contract/fallback channel. */
  readonly contractFactor?: number;
  /**
   * What a sale attempt will do with the same contract state at harvest:
   * `no_contract` flags a strict crop that must be signed before sale.
   */
  readonly contractSaleMode?: 'contract' | 'spot_fallback' | 'no_contract';
  /** True when the crop's sale is refused until an open buyer contract exists. */
  readonly saleRequiresSignedBuyer?: boolean;
  /** Legume N credit (SB-01) banked on the harvested field, kg/ha. */
  readonly nitrogenCreditKgHa?: number;
  /** Crop whose legume credit was banked; identifies the one-time credit line. */
  readonly nitrogenCreditSource?: string;
  readonly rockIngestionDowntimeDays?: number;
  /** Wet-harvest sprout damage persisted with the graded lot. */
  readonly sproutDamagePct?: number;
  /** Planted seed variety stamped at harvest; identity gates read this. */
  readonly varietyId?: string | null;
  /** Specialty programme carried on the field at harvest. */
  readonly programmeId?: string | null;
  /** Harvest-time pollination factor (hive service and bloom weather). */
  readonly pollinationFactor?: number;
  /** Bounded rough-handling bruise share (percent 0..100). */
  readonly bruisePct?: number | null;
  /** Bounded bird-exposure loss share for sunflower (percent 0..100). */
  readonly birdDamagePct?: number | null;
  /** Frost fruit-injury share for pumpkin (percent 0..100). */
  readonly frostInjuryPct?: number | null;
  /** Dry-bean pod-shatter loss past Oct 20, integer pounds on the lot. */
  readonly dryBeanShatterLb?: number | null;
  /** Sugar-beet generic-lifter tare/breakage share (percent 0..100). */
  readonly lifterBreakagePct?: number | null;
  /** Solanaceous successor pressure folded into potato blight (0..1). */
  readonly solanaceousPressure?: number | null;
  /**
   * Days the potato lift led full maturity (0 when lifted at/after the GDD
   * target). Purpose: exposes the early-lift penalty that grades the lot so an
   * agent can see why a US No. 2/sample cap applied.
   */
  readonly earlyLiftDays?: number;
  /** Excess-N delayed drydown added to the realized harvest moisture. */
  readonly excessNitrogenMoistureUpliftPct?: number;
  /** Pre-cut rain damage fraction fed to alfalfa forage grading. */
  readonly rainDamagePct?: number;
}

/** Structured inventory lot exchanged between harvest callers. */
export interface InventoryLot {
  readonly id: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly moisturePct: number | null;
  readonly testWeight: number | null;
  readonly grade: string | null;
  readonly valueCents: number;
  readonly harvestReport?: CropHarvestReport;
  readonly combineLossApplied?: boolean;
  readonly foragePriceFactor?: number;
  readonly sproutDamagePct?: number;
  readonly donRiskPct?: number;
  readonly fusariumRejected?: boolean;
  readonly storageQuality?: InventoryStorageQualityState;
  /** Planted seed variety stamped at harvest; identity gates read this. */
  readonly varietyId?: string | null;
  /** Specialty programme carried on the field at harvest. */
  readonly programmeId?: string | null;
  /** Bounded rough-handling bruise share (percent 0..100). */
  readonly bruisePct?: number | null;
  /** Bounded bird-exposure loss share for sunflower (percent 0..100). */
  readonly birdDamagePct?: number | null;
  /** Persisted germination energy for malting barley. */
  readonly germinationPct?: number | null;
  /** Dry-bean split share (percent 0..100) stamped from combine settings. */
  readonly splitsPct?: number | null;
  /** Dry-bean foreign-material share (percent 0..100) from header/rock/lodging. */
  readonly foreignMaterialPct?: number | null;
  /** Persisted grain-path cleanout verdict stamped at harvest. */
  readonly grainPathCleanoutMet?: boolean;
  /** Cleanout hours logged against the grain path for this lot. */
  readonly grainPathCleanoutHoursLogged?: number;
  /** Persisted IP identity (programme + variety) stamped at harvest. */
  readonly specialtyIdentity?: {
    readonly programmeId?: string;
    readonly variety?: string;
  };
}

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest grading and settlement]]
// @lat: [[crops#Crops and soil#Yield and harvest]]
/** Estimates moisture after air-drying for a given number of days. */
export function drydownMoisture(
  initialMoisturePct: number,
  days: number,
  ratePctPerDay: number = 0.5,
): number {
  assertPercentage(initialMoisturePct, 'initial moisture');
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('drydown days must be finite and non-negative');
  }
  if (!Number.isFinite(ratePctPerDay) || ratePctPerDay < 0) {
    throw new RangeError('drydown rate must be finite and non-negative');
  }
  const moisture = initialMoisturePct - days * ratePctPerDay;
  if (!Number.isFinite(moisture)) {
    throw new RangeError('drydown result must be finite');
  }
  const floor = Math.min(8, initialMoisturePct);
  return Math.max(
    floor,
    Math.min(initialMoisturePct, Math.round(moisture * 10) / 10),
  );
}

// @lat: [[spatial-realism#Spatial realism#Field zones]]
/** Assigns a grade based on moisture and test weight. */
export function harvestGrade(
  moisturePct: number,
  testWeightLbPerBu: number,
  maxMoisturePct: number = 15.5,
  minTestWeight: number = 54,
  topGradeFloorLbPerBu: number = 58,
): string {
  assertPercentage(moisturePct, 'harvest moisture');
  assertPercentage(maxMoisturePct, 'maximum moisture');
  if (!Number.isFinite(testWeightLbPerBu) || testWeightLbPerBu < 0) {
    throw new RangeError('test weight must be finite and non-negative');
  }
  if (!Number.isFinite(minTestWeight) || minTestWeight < 0) {
    throw new RangeError('minimum test weight must be finite and non-negative');
  }
  if (!Number.isFinite(topGradeFloorLbPerBu) || topGradeFloorLbPerBu < 0) {
    throw new RangeError('top-grade floor must be finite and non-negative');
  }
  if (moisturePct > maxMoisturePct) return 'high moisture';
  if (testWeightLbPerBu < minTestWeight) return 'light test weight';
  if (testWeightLbPerBu >= topGradeFloorLbPerBu) return 'US No. 1';
  return 'US No. 2';
}

// @lat: [[unit-engine#Engine unit tests#drying batch queue]]
/** Applies a moisture discount to a price per unit. */
export function moistureDiscountCents(
  priceCentsPerUnit: number,
  moisturePct: number,
  standardMoisturePct: number = 15.5,
  discountPerPct: number = 0.02,
): number {
  if (!Number.isSafeInteger(priceCentsPerUnit) || priceCentsPerUnit < 0) {
    throw new RangeError('unit price must be non-negative whole cents');
  }
  assertPercentage(moisturePct, 'harvest moisture');
  assertPercentage(standardMoisturePct, 'standard moisture');
  if (
    !Number.isFinite(discountPerPct) ||
    discountPerPct < 0 ||
    discountPerPct > 1
  ) {
    throw new RangeError('moisture discount rate must be between 0 and 1');
  }
  if (moisturePct <= standardMoisturePct) return 0;
  const excess = moisturePct - standardMoisturePct;
  const discount = Math.round(priceCentsPerUnit * excess * discountPerPct);
  if (!Number.isSafeInteger(discount)) {
    throw new RangeError('moisture discount exceeds safe cents');
  }
  return discount;
}

/** Bounded combine settings carried on a harvest effect (foundation seam 06). */
export interface CombineSettingsInput {
  readonly cylinderConcaveMm?: number | undefined;
  /** Alias for `cylinderConcaveMm`; explicit value wins when both set. */
  readonly concaveClearanceMm?: number | undefined;
  readonly fanRpm?: number | undefined;
  /** Alias for `fanRpm`; explicit value wins when both set. */
  readonly fanSpeedRpm?: number | undefined;
  readonly groundSpeedKph?: number | undefined;
  readonly rotorSpeedRpm?: number | undefined;
  readonly sieveOpeningMm?: number | undefined;
  /** Standing-crop lodging share; adds a bounded header loss at harvest. */
  readonly lodgingPct?: number | undefined;
}

/** Rotor loss plus cracked grain from combine settings (provisional). */
export interface CombineLossOutcome {
  readonly rotorLossPct: number;
  readonly crackedGrainPct: number;
  readonly dockageCentsPerBu: number;
}

/**
 * Published safe combine setup window. An in-window setup is "tuned": it
 * recovers the untuned rotor-loss baseline and adds no cracked-grain dockage.
 * Owner: harvest; Sync: the configure_machine / harvest_field outer envelope
 * is wider than this band so an out-of-window setup is representable and priced.
 */
export const COMBINE_SETTING_SAFE_WINDOW = {
  minCylinderConcaveMm: 3,
  maxCylinderConcaveMm: 20,
  minFanRpm: 600,
  maxFanRpm: 1200,
  minGroundSpeedKph: 2,
  maxGroundSpeedKph: 7,
  minRotorSpeedRpm: 600,
  maxRotorSpeedRpm: 1100,
  minSieveOpeningMm: 6,
  maxSieveOpeningMm: 20,
} as const;

/**
 * Rotor loss the factory-default (untuned) combine leaves before any
 * out-of-window penalty. Each in-window core setting (concave, fan, ground
 * speed) recovers an equal share, so tuning buys a real yield edge while a
 * faster ground speed trades grain for fewer field hours.
 */
export const COMBINE_UNTUNED_ROTOR_LOSS_PCT = 1.5;

/** Rotor-loss points recovered by each in-window core combine setting. */
const COMBINE_TUNING_CREDIT_PCT = 0.5;

function inSafeWindow(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/**
 * Converts combine settings into rotor loss and cracked-grain dockage.
 * Fast ground speed throws saleable yield out the back while shortening the
 * order (see the work-order capacity plan); a tight cylinder/concave and hot
 * fan crack grain and earn dockage at settlement. An untuned combine carries
 * COMBINE_UNTUNED_ROTOR_LOSS_PCT, which an in-window setup removes.
 * Moisture/test-weight grading stays the floor; this only adds loss on top.
 */
export function combineLossFromSettings(
  input: CombineSettingsInput,
  priceCentsPerBu = 500,
): CombineLossOutcome {
  const cylinder = input.cylinderConcaveMm ?? input.concaveClearanceMm;
  const fan = input.fanRpm ?? input.fanSpeedRpm;
  const speed = input.groundSpeedKph;
  const rotor = input.rotorSpeedRpm;
  const sieve = input.sieveOpeningMm;
  const window = COMBINE_SETTING_SAFE_WINDOW;
  let rotorLoss = COMBINE_UNTUNED_ROTOR_LOSS_PCT;
  let cracked = 0;
  if (cylinder !== undefined) {
    if (!Number.isFinite(cylinder))
      throw new RangeError('cylinder gap must be finite');
    if (cylinder < window.minCylinderConcaveMm) {
      cracked += (window.minCylinderConcaveMm - cylinder) * 0.04;
    }
    if (cylinder > window.maxCylinderConcaveMm) {
      rotorLoss += (cylinder - window.maxCylinderConcaveMm) * 0.15;
    }
    if (
      inSafeWindow(
        cylinder,
        window.minCylinderConcaveMm,
        window.maxCylinderConcaveMm,
      )
    ) {
      rotorLoss -= COMBINE_TUNING_CREDIT_PCT;
    }
  }
  if (fan !== undefined) {
    if (!Number.isFinite(fan)) throw new RangeError('fan speed must be finite');
    if (fan > window.maxFanRpm) {
      cracked += ((fan - window.maxFanRpm) / 100) * 0.015;
    }
    if (fan < window.minFanRpm) {
      rotorLoss += ((window.minFanRpm - fan) / 100) * 0.3;
    }
    // Beyond the published ceiling the fan blow forces grain out the back.
    if (fan > window.maxFanRpm + 100) {
      rotorLoss += ((fan - (window.maxFanRpm + 100)) / 100) * 0.2;
    }
    if (inSafeWindow(fan, window.minFanRpm, window.maxFanRpm)) {
      rotorLoss -= COMBINE_TUNING_CREDIT_PCT;
    }
  }
  if (speed !== undefined) {
    if (!Number.isFinite(speed))
      throw new RangeError('ground speed must be finite');
    // Above the published ground-speed ceiling rotor loss climbs steeply.
    if (speed > window.maxGroundSpeedKph) {
      rotorLoss += (speed - window.maxGroundSpeedKph) * 0.9;
    }
    if (speed > window.maxGroundSpeedKph + 3) {
      rotorLoss += (speed - (window.maxGroundSpeedKph + 3)) * 1.2;
    }
    if (
      inSafeWindow(speed, window.minGroundSpeedKph, window.maxGroundSpeedKph)
    ) {
      rotorLoss -= COMBINE_TUNING_CREDIT_PCT;
    }
  }
  if (rotor !== undefined) {
    if (!Number.isFinite(rotor))
      throw new RangeError('rotor speed must be finite');
    if (rotor > window.maxRotorSpeedRpm) {
      cracked += ((rotor - window.maxRotorSpeedRpm) / 100) * 0.02;
    }
    if (rotor < window.minRotorSpeedRpm) {
      rotorLoss += ((window.minRotorSpeedRpm - rotor) / 100) * 0.25;
    }
  }
  if (sieve !== undefined) {
    if (!Number.isFinite(sieve))
      throw new RangeError('sieve opening must be finite');
    if (sieve < window.minSieveOpeningMm) {
      rotorLoss += (window.minSieveOpeningMm - sieve) * 0.4;
    }
    if (sieve > window.maxSieveOpeningMm) {
      cracked += (sieve - window.maxSieveOpeningMm) * 0.005;
    }
  }
  if (input.lodgingPct !== undefined) {
    if (!Number.isFinite(input.lodgingPct))
      throw new RangeError('lodging percentage must be finite');
    const lodged = Math.max(0, Math.min(100, input.lodgingPct));
    // Tangled stand wraps the header and sheds grain below the knife; cap the
    // additive loss so a 100% lodged field cannot erase the whole lot here.
    rotorLoss += Math.min(6, lodged * 0.08);
  }
  rotorLoss = Math.max(0, Math.min(25, rotorLoss));
  cracked = Math.max(0, Math.min(0.5, cracked));
  const dockageCentsPerBu = Math.round(priceCentsPerBu * cracked * 0.5);
  return {
    rotorLossPct: Math.round(rotorLoss * 100) / 100,
    crackedGrainPct: Math.round(cracked * 10_000) / 10_000,
    dockageCentsPerBu,
  };
}

/** Validates combine settings against the bounded envelope (foundation seams). */
export function combineSettingsInBounds(input: CombineSettingsInput): boolean {
  const cylinder = input.cylinderConcaveMm ?? input.concaveClearanceMm;
  const fan = input.fanRpm ?? input.fanSpeedRpm;
  if (cylinder !== undefined && (cylinder < 0 || cylinder > 30)) {
    return false;
  }
  if (fan !== undefined && (fan < 400 || fan > 1500)) {
    return false;
  }
  if (
    input.groundSpeedKph !== undefined &&
    (input.groundSpeedKph < 2 || input.groundSpeedKph > 12)
  ) {
    return false;
  }
  return true;
}

/* ---------------- header, rock trap, forage ------------------ */

/** Field-loss share when the wrong header runs a crop (provisional). */
export const HEADER_MISMATCH_LOSS_PCT = 18;

/** Dockage rate on the surviving bushels after a header mismatch. */
export const HEADER_MISMATCH_DOCKAGE_RATE = 0.05;

/** Outcome of running a crop under a header-compatibility decision. */
export interface HeaderMismatchOutcome {
  readonly lossPct: number;
  readonly dockageCentsPerBu: number;
}

/**
 * Wrong-header economics reusing the catalog crop-scope decision: a
 * compatible header loses nothing; a mismatched header shells and cracks —
 * field loss plus dockage on what reaches the ticket. The scope table itself
 * stays in the catalog/activation path; this only prices the failure.
 */
export function headerMismatchOutcome(
  compatible: boolean,
  priceCentsPerBu = 500,
): HeaderMismatchOutcome {
  if (!Number.isSafeInteger(priceCentsPerBu) || priceCentsPerBu < 0) {
    throw new RangeError('grain price must be non-negative whole cents');
  }
  if (compatible) return { lossPct: 0, dockageCentsPerBu: 0 };
  return {
    lossPct: HEADER_MISMATCH_LOSS_PCT,
    dockageCentsPerBu: Math.round(
      priceCentsPerBu * HEADER_MISMATCH_DOCKAGE_RATE,
    ),
  };
}

/** Reads the header-mismatch stamp carried on a work-order effect. */
export function effectHeaderMismatch(effectData: object): boolean {
  return (
    (effectData as { readonly headerMismatch?: boolean }).headerMismatch ===
    true
  );
}

/**
 * One header-compatibility verdict for order creation. An incompatible header
 * must be refused before booking so the priced mismatch branch in
 * `harvestToInventory` cannot be reached by an order that was never legal.
 */
export function headerMismatchAtOrder(input: {
  readonly requestedHeaderId: string | undefined;
  readonly machineHeaderId: string | undefined;
  readonly compatibleHeaderIds?: readonly string[];
}): { readonly code: string; readonly enablingTool: string } | undefined {
  const requested = input.requestedHeaderId?.trim();
  if (requested === undefined || requested.length === 0) return undefined;
  const compatible =
    input.compatibleHeaderIds !== undefined &&
    input.compatibleHeaderIds.includes(requested);
  const machineMatch =
    input.machineHeaderId === undefined || input.machineHeaderId === requested;
  return compatible && machineMatch
    ? undefined
    : { code: 'IMPLEMENT_INCOMPATIBLE', enablingTool: 'configure_machine' };
}

/** Crops harvested with a grain combine (concave, rotor, header). */
export const COMBINE_HARVEST_CROPS: ReadonlySet<string> = new Set([
  'barley',
  'canola',
  'corn',
  'corn_early',
  'dry_bean',
  'oats',
  'sorghum',
  'soybean',
  'sunflower',
  'winter_wheat',
]);

/** True when a crop is a grain/oilseed combine harvest (CCH-M1). */
export function isCombineHarvestCrop(cropId: string): boolean {
  return COMBINE_HARVEST_CROPS.has(cropId);
}

/** Rock-ingestion repair bill without a trap (provisional). */
export const ROCK_INGESTION_DAMAGE_CENTS = 25_000;

/** Downtime after rock ingestion without a trap, days (provisional). */
export const ROCK_INGESTION_DOWNTIME_DAYS = 2;

/** Damage bill plus downtime when rock meets the rotor. */
export interface RockIngestionOutcome {
  readonly damageCostCents: number;
  readonly downtimeDays: number;
}

/**
 * Rock-trap economics on the combine work path: an engaged trap (the
 * RockTrapState seam) shrugs rock; ingestion without it posts a damage bill
 * plus downtime through the machinery path. No new state — one pricing.
 */
export function rockIngestionOutcome(input: {
  readonly trapEngaged: boolean;
  readonly rockPresent: boolean;
}): RockIngestionOutcome {
  if (!input.rockPresent || input.trapEngaged) {
    return { damageCostCents: 0, downtimeDays: 0 };
  }
  return {
    damageCostCents: ROCK_INGESTION_DAMAGE_CENTS,
    downtimeDays: ROCK_INGESTION_DOWNTIME_DAYS,
  };
}

/**
 * Resolves the machine a completed work order was worked by. Completion
 * releases the live binding into `lastMachineId`, so settlement hooks that run
 * after the transition must read the retained binding instead of `machineId`.
 */
export function boundMachineIdFor(order: {
  readonly machineId?: string | null;
  readonly lastMachineId?: string | null;
}): string | null {
  return order.machineId ?? order.lastMachineId ?? null;
}

/**
 * Resolves the trailed implement that actually did the harvesting work: the
 * order-configured or machine-bound `attachmentId` (a tractor-mounted lifter)
 * resolved to a fleet machine record. Purpose: stone damage, digger type and
 * rock protection belong to the implement that met the soil, not the power
 * unit in front of it. Owner: harvest completion. Sync: returns undefined for
 * a self-propelled combine (no attachment) so callers fall back to the bound
 * machine.
 */
export function harvestImplementMachineFor<
  T extends {
    readonly machineId: string;
    readonly equipmentId?: string;
    readonly attachmentId?: string;
    readonly configure?: { readonly attachmentId?: string };
  },
>(
  order: {
    readonly machineId?: string | null;
    readonly lastMachineId?: string | null;
    readonly configuredAttachmentId?: string;
  },
  machines: readonly T[],
): T | undefined {
  const boundId = boundMachineIdFor(order);
  const bound =
    boundId === null
      ? undefined
      : machines.find((machine) => machine.machineId === boundId);
  const attachmentId =
    order.configuredAttachmentId ??
    bound?.attachmentId ??
    bound?.configure?.attachmentId;
  if (attachmentId === undefined || attachmentId.length === 0) return undefined;
  return machines.find(
    (machine) =>
      machine.machineId !== boundId &&
      (machine.machineId === attachmentId ||
        machine.equipmentId === attachmentId),
  );
}

/**
 * Holds a harvest machine out of service after an un-trapped rock ingestion, using
 * the same downtime seam as a shop repair so a down combine cannot be rebound; the
 * machinery Night pass clears it once the ready tick elapses.
 */
export function applyHarvestDowntime<
  T extends {
    readonly machineId: string;
    readonly readyTick?: number;
    readonly outOfService?: boolean;
    readonly partsStatus?: string;
    readonly workshopJobId?: string;
  },
>(
  machines: readonly T[],
  machineId: string | null | undefined,
  currentTick: number,
  downtimeDays: number,
): readonly T[] {
  if (downtimeDays <= 0 || machineId === null || machineId === undefined) {
    return machines;
  }
  const readyTick = readyTickAfterDays(currentTick, downtimeDays);
  return machines.map((machine) =>
    machine.machineId === machineId
      ? {
          ...machine,
          readyTick: Math.max(machine.readyTick ?? 0, readyTick),
          outOfService: true,
          partsStatus: 'ordered' as const,
          workshopJobId: `ROCK-${readyTick}`,
        }
      : machine,
  );
}

/** Early-cut quality premium (provisional). */
export const FORAGE_EARLY_PREMIUM = 1.08;

/**
 * Forage price factor from cut timing and weather: early pays a quality
 * premium, late takes a bulk discount per delayed day, and a rained-on
 * windrow takes a further grade-loss haircut. Feeding value stays in
 * forageMaturityFeedFactor; this only prices the lot.
 */
export function foragePriceFactor(input: {
  readonly daysDelayed: number;
  readonly rainedOn: boolean;
}): number {
  if (!Number.isFinite(input.daysDelayed)) {
    throw new RangeError('forage delay must be finite');
  }
  const delay = Math.max(0, input.daysDelayed);
  const timing =
    delay === 0 ? FORAGE_EARLY_PREMIUM : Math.max(0.75, 1 - delay * 0.015);
  const weather = input.rainedOn ? 0.85 : 1;
  return Math.round(timing * weather * 1000) / 1000;
}

/**
 * Rained-on grade loss reusing the haymaking grade ladder: one step down,
 * sample stays sample.
 */
export function forageGradeAfterRain(grade: string, rainedOn: boolean): string {
  if (!rainedOn) return grade;
  if (grade === 'US No. 1') return 'US No. 2';
  if (grade === 'US No. 2') return 'sample';
  return grade;
}

/** Rejects percentage values outside the supported range. */
function assertPercentage(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${label} must be between 0 and 100`);
  }
}

/**
 * Field moisture above which wet wheat can germinate and develop sprout damage.
 * Purpose: anchors the sprout readout and lot grade to the published grain
 * handling typical-harvest band rather than a caller-supplied claim.
 * Owner: harvest; Sync: matches catalog/data/grain-handling.json winter_wheat
 * typical_harvest_moisture_pct.max (18-23%) and its wet-grain handling note.
 */
export const SPROUT_DAMAGE_MOISTURE_THRESHOLD_PCT = 23;
/** Sprout damage percent at or above which a wheat lot is sample grade. */
export const SPROUT_SAMPLE_GRADE_PCT = 8;
/** Sprout damage percent at or above which a wheat lot falls to US No. 3. */
export const SPROUT_NO3_GRADE_PCT = 3;

/**
 * Estimates sprout damage from wet-harvest field truth.
 * Purpose: a delayed, rain-soaked harvest persists a bounded damage percentage
 * that both the pre-harvest readout and the graded lot consume.
 * Owner: harvest; Sync: threshold comes from the grain-handling catalog; the
 * rate is provisional pending a sourced germination curve.
 */
export function sproutDamagePctForHarvest(input: {
  readonly moisturePct: number | null;
  readonly daysDelayed?: number;
  readonly rainMm?: number;
}): number {
  if (input.moisturePct === null) return 0;
  assertPercentage(input.moisturePct, 'harvest moisture');
  const excess = Math.max(
    0,
    input.moisturePct - SPROUT_DAMAGE_MOISTURE_THRESHOLD_PCT,
  );
  const delayed = Math.max(0, input.daysDelayed ?? 0);
  const rain = Math.max(0, input.rainMm ?? 0);
  const wetHours = delayed * 24 + Math.min(48, rain * 2);
  return Math.round(Math.min(100, excess * 2 + wetHours * 0.05) * 10) / 10;
}

/**
 * Harvest-time germination energy for malting barley. Purpose: the planted
 * seed lot proves establishment only; once the crop stands, a late or wet
 * harvest loses germination energy even when the seed was sound, so the 95%
 * malting gate must read harvest-time damage. Owner: harvest; Sync: bounded
 * 0..100, the seed-lot reading stays the establishment input and this is the
 * persisted harvest stamp (`lot.germinationPct` / `harvestReport.germinationPct`).
 */
export function harvestGerminationPctForBarley(input: {
  readonly seedGerminationPct: number;
  readonly daysDelayed?: number;
  readonly rainMm?: number;
  readonly sproutDamagePct?: number;
}): number {
  if (!Number.isFinite(input.seedGerminationPct)) {
    throw new RangeError('seed germination must be finite');
  }
  const base = Math.max(0, Math.min(100, input.seedGerminationPct));
  const delayed = Math.max(0, input.daysDelayed ?? 0);
  const rain = Math.max(0, input.rainMm ?? 0);
  const sprout = Math.max(0, input.sproutDamagePct ?? 0);
  const damage = Math.min(
    45,
    delayed * 0.75 + Math.min(10, rain * 0.2) + sprout * 2,
  );
  return Math.round(Math.max(0, base - damage) * 10) / 10;
}

/**
 * Clamps a state-derived harvest loss share to the bounded 0..100 percent
 * band. Purpose: one helper for bird, bruise, shatter and frost shares so no
 * caller can persist a negative or triple-digit loss. Owner: harvest.
 */
export function clampHarvestLossPct(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(100, value)) * 100) / 100;
}

/* ---------------- grain-path cleanout ------------------ */

/** Combine grain-path stages a cleanout must cover, in crop-flow order. */
export const GRAIN_PATH_STAGES = [
  'cutterbar',
  'auger',
  'elevator',
  'tank',
] as const;

/** One grain-path stage. */
export type GrainPathStage = (typeof GRAIN_PATH_STAGES)[number];

/** Cleanout time per grain-path stage, hours (provisional). */
export const GRAIN_PATH_CLEANOUT_HOURS_PER_STAGE = 0.5;

/** Total grain-path cleanout time a specialty cut must show, hours. */
export const GRAIN_PATH_CLEANOUT_HOURS_REQUIRED =
  GRAIN_PATH_STAGES.length * GRAIN_PATH_CLEANOUT_HOURS_PER_STAGE;

/** Upper bound on retained grain-path cleanout records. */
export const MAX_GRAIN_PATH_CLEANOUT_RECORDS = 12;

/** Crop-year days a grain-path cleanout stays valid ahead of a cut. */
export const GRAIN_PATH_CLEANOUT_VALID_DAYS = 30;

/** One recorded grain-path cleanout on a harvest machine. */
export interface GrainPathCleanoutRecord {
  readonly id: string;
  readonly machineId: string;
  readonly stages: readonly GrainPathStage[];
  readonly hoursLogged: number;
  readonly yearIndex: number;
  readonly day: number;
}

/** Deterministic grain-path cleanout record id: one id per machine and day. */
export function grainPathCleanoutRecordId(
  machineId: string,
  clock: SimClock,
): string {
  return `GRAINPATH-${clock.yearIndex}-${clock.day}-${machineId}`;
}

/** True for a closed grain-path stage tag from untrusted input. */
export function isGrainPathStage(value: unknown): value is GrainPathStage {
  return (
    typeof value === 'string' &&
    (GRAIN_PATH_STAGES as readonly string[]).includes(value)
  );
}

/**
 * Records a grain-path cleanout covering the named stages. A replay for the
 * same machine and day keeps the fuller record (more stages, more hours) so
 * the evidence is single-shot per machine/day and never shrinks on replay.
 */
export function recordGrainPathCleanout(
  records: readonly GrainPathCleanoutRecord[],
  machineId: string,
  stagesCleaned: readonly unknown[],
  clock: SimClock,
): readonly GrainPathCleanoutRecord[] {
  if (machineId.length === 0) return records;
  const stages = [...new Set(stagesCleaned.filter(isGrainPathStage))];
  if (stages.length === 0) return records;
  const hoursLogged =
    Math.round(stages.length * GRAIN_PATH_CLEANOUT_HOURS_PER_STAGE * 100) / 100;
  const id = grainPathCleanoutRecordId(machineId, clock);
  const existing = records.find((record) => record.id === id);
  const record: GrainPathCleanoutRecord = {
    id,
    machineId,
    stages,
    hoursLogged,
    yearIndex: clock.yearIndex,
    day: clock.day,
  };
  if (existing === undefined) {
    return [...records, record].slice(-MAX_GRAIN_PATH_CLEANOUT_RECORDS);
  }
  const fuller =
    stages.length > existing.stages.length || hoursLogged > existing.hoursLogged
      ? {
          ...existing,
          stages:
            stages.length >= existing.stages.length ? stages : existing.stages,
          hoursLogged: Math.max(existing.hoursLogged, hoursLogged),
        }
      : existing;
  return records.map((candidate) => (candidate.id === id ? fuller : candidate));
}

/**
 * Hours logged against a machine's grain path on one crop-year day.
 * Purpose: the live harvest caller reads the persisted record so specialty
 * cleanout time is enforced from state, never from a caller label.
 * Owner: harvest settlement.
 */
export function grainPathCleanoutHoursLogged(
  records: readonly GrainPathCleanoutRecord[],
  machineId: string,
  yearIndex: number,
  day: number,
): number {
  return records
    .filter(
      (record) =>
        record.machineId === machineId &&
        record.yearIndex === yearIndex &&
        record.day === day,
    )
    .reduce((total, record) => total + record.hoursLogged, 0);
}

/**
 * True when a machine's grain path shows the full required cleanout time
 * within the validity window ahead of the cut. `validityDays` bounds how far
 * back a record may stand; non-positive values mean the cut day only.
 */
export function grainPathCleanoutMetFor(
  records: readonly GrainPathCleanoutRecord[],
  machineId: string,
  clock: SimClock,
  validityDays: number = GRAIN_PATH_CLEANOUT_VALID_DAYS,
): boolean {
  if (!Number.isFinite(validityDays) || validityDays < 0) {
    throw new RangeError('validity days must be finite and non-negative');
  }
  const window = Math.floor(validityDays);
  const cutoff = clock.yearIndex * 365 + clock.day - window;
  const hours = records
    .filter((record) => record.machineId === machineId)
    .filter((record) => {
      const ordinal = record.yearIndex * 365 + record.day;
      return ordinal <= clock.yearIndex * 365 + clock.day && ordinal >= cutoff;
    })
    .reduce((total, record) => total + record.hoursLogged, 0);
  return hours + 1e-9 >= GRAIN_PATH_CLEANOUT_HOURS_REQUIRED;
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Hauling, drying, and harvest intake]]
/**
 * Converts a harvested yield into a canonical inventory lot.
 * Purpose: forage cuts carry their applied price factor on the persisted lot so
 * sale paths price the same truth; grain cuts keep their value unchanged.
 * Owner: harvest; sale settlement only reads the persisted lot value.
 * Sync: forage timing/rain inputs come from state-derived cut conditions.
 */
export function harvestToInventory(input: HarvestLotInput): InventoryLot {
  if (
    input.handlingClass === 'cover_crop' ||
    input.basePriceCentsPerUnit === null
  ) {
    throw new ToolInputError(
      `UNSELLABLE_CROP: ${input.cropId} cannot be minted as a saleable lot`,
    );
  }
  if (
    input.id.trim().length === 0 ||
    input.cropId.trim().length === 0 ||
    input.unit.trim().length === 0 ||
    !Number.isFinite(input.harvestedQuantity) ||
    input.harvestedQuantity < 0 ||
    !Number.isSafeInteger(input.valueCentsPerUnit) ||
    input.valueCentsPerUnit < 0
  ) {
    throw new RangeError('harvest lot ID, quantity, or value is invalid');
  }
  const foragePricing =
    input.forageUse === true
      ? foragePriceFactor({
          daysDelayed: input.forageDaysDelayed ?? 0,
          rainedOn: input.forageRainedOn === true,
        })
      : undefined;
  const pricedCentsPerUnit =
    foragePricing === undefined
      ? input.valueCentsPerUnit
      : Math.max(0, Math.round(input.valueCentsPerUnit * foragePricing));
  const mismatch =
    input.headerMismatch === true
      ? headerMismatchOutcome(false, pricedCentsPerUnit)
      : undefined;
  const quantity = Math.round(
    input.harvestedQuantity *
      (mismatch === undefined ? 1 : 1 - mismatch.lossPct / 100),
  );
  if (!Number.isSafeInteger(quantity)) {
    throw new RangeError('harvested quantity exceeds the safe integer range');
  }
  const moisturePct = input.moisturePct ?? null;
  if (moisturePct !== null) {
    assertPercentage(moisturePct, 'harvest moisture');
  }
  const testWeight = input.testWeight ?? null;
  if (testWeight !== null && (!Number.isFinite(testWeight) || testWeight < 0)) {
    throw new RangeError('harvest test weight must be finite and non-negative');
  }
  if (input.sproutDamagePct !== undefined) {
    assertPercentage(input.sproutDamagePct, 'sprout damage');
  }
  // Handling bruise is engine-derived, never a caller grade label: careful
  // hand-picking leaves pumpkin sound; a non-scoped digger on stony ground
  // bruises potato tubers. Bounded 0..100 and monotone against any prior
  // bruise stamped by harvest completion.
  const handlingBruise =
    input.cropId === 'pumpkin'
      ? input.handHarvestHandling === 'rough'
        ? 18
        : 0
      : input.cropId === 'potato'
        ? 2 +
          clampHarvestLossPct(input.stoneStatePct) +
          (input.diggerTypeId !== undefined &&
          !input.diggerTypeId.includes('potato')
            ? 8
            : 0)
        : 0;
  const bruisePct = clampHarvestLossPct(
    Math.max(clampHarvestLossPct(input.bruisePct), handlingBruise),
  );
  const birdDamagePct = clampHarvestLossPct(input.birdDamagePct);
  const germinationPct =
    input.germinationPct === undefined || input.germinationPct === null
      ? undefined
      : Math.round(Math.max(0, Math.min(100, input.germinationPct)) * 10) / 10;
  const splitsPct = clampHarvestLossPct(input.splitsPct);
  const foreignMaterialPct = clampHarvestLossPct(input.foreignMaterialPct);
  const varietyId =
    typeof input.varietyId === 'string' && input.varietyId.length > 0
      ? input.varietyId
      : undefined;
  const programmeId =
    typeof input.programmeId === 'string' && input.programmeId.length > 0
      ? input.programmeId
      : undefined;
  // Grain-path cleanout enforcement at the live mint choke point: a specialty
  // lot whose caller reports an explicitly unmet cleanout loses the programme
  // claim and settles conventional. Absent evidence preserves legacy behavior
  // until the harvest caller wires `grainPathCleanoutMetFor`.
  const effectiveProgrammeId =
    programmeId !== undefined && input.grainPathCleanoutMet === false
      ? undefined
      : programmeId;
  const grade = input.grade ?? null;
  if (grade !== null && grade.trim().length === 0) {
    throw new RangeError('harvest grade must not be empty');
  }
  const valueCents = Math.round(
    quantity *
      Math.max(0, pricedCentsPerUnit - (mismatch?.dockageCentsPerBu ?? 0)),
  );
  if (!Number.isSafeInteger(valueCents)) {
    throw new RangeError('harvest lot value exceeds safe cents');
  }
  return {
    id: input.id,
    productId: input.cropId,
    quantity,
    unit: input.unit,
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
    moisturePct,
    testWeight,
    grade,
    valueCents,
    ...(input.settledValueFactor === undefined ||
    !Number.isFinite(input.settledValueFactor) ||
    input.settledValueFactor <= 0
      ? {}
      : { settledValueFactor: input.settledValueFactor }),
    ...(input.grainTemperatureC === undefined
      ? {}
      : { grainTemperatureC: input.grainTemperatureC }),
    ...(input.storageQuality === undefined
      ? {}
      : { storageQuality: input.storageQuality }),
    ...(input.combineLossApplied === true
      ? { combineLossApplied: true as const }
      : {}),
    ...(foragePricing === undefined
      ? {}
      : { foragePriceFactor: foragePricing }),
    ...(input.sproutDamagePct === undefined
      ? {}
      : { sproutDamagePct: input.sproutDamagePct }),
    ...(input.donRiskPct === undefined ? {} : { donRiskPct: input.donRiskPct }),
    ...(input.fusariumRejected === undefined
      ? {}
      : { fusariumRejected: input.fusariumRejected }),
    ...(varietyId === undefined ? {} : { varietyId }),
    ...(input.seedLotId === undefined ? {} : { seedLotId: input.seedLotId }),
    ...(effectiveProgrammeId === undefined
      ? {}
      : { programmeId: effectiveProgrammeId }),
    ...(input.grainPathCleanoutMet === undefined
      ? {}
      : { grainPathCleanoutMet: input.grainPathCleanoutMet }),
    ...(input.grainPathCleanoutHoursLogged === undefined
      ? {}
      : {
          grainPathCleanoutHoursLogged: input.grainPathCleanoutHoursLogged,
        }),
    ...(bruisePct <= 0 ? {} : { bruisePct }),
    ...(birdDamagePct <= 0 ? {} : { birdDamagePct }),
    ...(germinationPct === undefined ? {} : { germinationPct }),
    ...(splitsPct <= 0 ? {} : { splitsPct }),
    ...(foreignMaterialPct <= 0 ? {} : { foreignMaterialPct }),
    ...(effectiveProgrammeId === undefined && varietyId === undefined
      ? {}
      : {
          specialtyIdentity: {
            ...(effectiveProgrammeId === undefined
              ? {}
              : { programmeId: effectiveProgrammeId }),
            ...(varietyId === undefined ? {} : { variety: varietyId }),
          },
        }),
    ...(input.harvestReport === undefined
      ? {}
      : { harvestReport: input.harvestReport }),
  };
}

/** Observable realized grain quality read back from a stored lot. */
export interface GrainLotQualityRead {
  readonly lotId: string;
  readonly grade: string | null;
  readonly moisturePct: number | null;
  readonly proteinPct: number | null;
  readonly testWeightLbPerBu: number | null;
  readonly phiViolated: boolean;
}

/**
 * Read helper exposing the realized protein and test weight carried on a lot
 * (not only inside its harvest report). Harvest stores these values at grade
 * formation; observation/sale tools outside this engine seam can project them.
 */
export function readGrainLotQuality(lot: {
  readonly id: string;
  readonly grade?: string | null;
  readonly moisturePct?: number | null;
  readonly testWeight?: number | null;
  readonly proteinPct?: number | null;
  readonly harvestReport?: {
    readonly proteinPct?: number;
    readonly phiViolated?: boolean;
  } | null;
}): GrainLotQualityRead {
  const reportedProtein = lot.harvestReport?.proteinPct;
  return {
    lotId: lot.id,
    grade: lot.grade ?? null,
    moisturePct: lot.moisturePct ?? null,
    proteinPct:
      typeof lot.proteinPct === 'number'
        ? lot.proteinPct
        : typeof reportedProtein === 'number'
          ? reportedProtein
          : null,
    testWeightLbPerBu:
      typeof lot.testWeight === 'number' ? lot.testWeight : null,
    phiViolated: lot.harvestReport?.phiViolated === true,
  };
}

/** Default forecast horizon for a published field-drydown projection, in days. */
export const FIELD_DRYDOWN_FORECAST_DAYS = 3;

/**
 * Published wet-grain discount preview. The canonical cash path applies the
 * grade table, scale shrink and drying fee; this helper surfaces the documented
 * per-point moisture rule alongside a field-drydown projection so the two
 * published moisture helpers reach the live settlement view without being
 * double-counted against cash.
 */
export function moistureSettlementPreview(
  priceCentsPerBu: number,
  moisturePct: number,
  standardMoisturePct = 15.5,
  drydownDays = 0,
  drydownRatePctPerDay = 0.5,
): {
  readonly moistureDiscountCents: number;
  readonly projectedMoisturePct: number;
} {
  return {
    moistureDiscountCents: moistureDiscountCents(
      priceCentsPerBu,
      moisturePct,
      standardMoisturePct,
    ),
    projectedMoisturePct: drydownMoisture(
      moisturePct,
      drydownDays,
      drydownRatePctPerDay,
    ),
  };
}
