/** Livestock acquisition and product-sale handlers (split from registry-livestock for file-size limits). */

import { createId, nextSequenceNumber } from '../../core/ids.ts';
import { CULL_PRODUCT_BY_SPECIES } from '../../engine/animal-enterprises.ts';
import {
  buyerChannelGate,
  buyerStandingPremiumPct,
  honeyGradeFromHiveState,
} from '../../engine/apiary-quality.ts';
import { derivedApiaryBuyerStanding } from '../../engine/bees.ts';
import {
  calibratedPeakYieldKg,
  normalizeLivestockSpeciesId,
} from '../../engine/calibrated-livestock.ts';
import {
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  aggregateMilkLotQuality,
  blendMilkSettlementMultiplier,
  bulkTankObservation,
  deriveMilkComponents,
  MILK_ALTERNATE_OUTLETS,
  MILK_SCC_THRESHOLDS,
  type MilkOutlet,
  milkAndBlock,
  milkComponentPricing,
  milkGrade,
  milkOutletBlock,
  milkPayableCeiling,
  milkSettlementValueCents,
  milkSpoilageShare,
  purchaseLactationDay,
  TANK_TEMP_SAFE_MAX_C,
  tankDumpShare,
} from '../../engine/dairy-operations.ts';
import {
  eggLotContaminationShare,
  ignoredLotOutletArgs,
  lotSourceHerdIds,
  lotWithdrawalProbe,
  matchingWithdrawalActive,
  residueTestAcrossLots,
  residueTestRequired,
  sharedOutletLotBlock,
  traceabilityComplete,
  traceabilityLotId,
} from '../../engine/food-safety.ts';
import { worstGrade } from '../../engine/grade-discounts.ts';
import {
  checkHousingCapacity,
  eggPremiumMultiplierFor,
  type HousingKind,
  herdHousingSeams,
  housingOccupancy,
} from '../../engine/housing.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from '../../engine/ledger.ts';
import {
  BREEDING_WINDOWS,
  type BreedingSpecies,
} from '../../engine/livestock-breeding.ts';
import {
  appendGeneticsRecord,
  nextGeneticsRecordSequence,
  purchaseBirthDate,
} from '../../engine/livestock-cohorts.ts';
import {
  MAX_SOW_HEAD,
  WORKING_DOG_CAP,
} from '../../engine/livestock-constants.ts';
import {
  ageFromWeightDays,
  FEEDLOT_PURCHASE_WEIGHT_KG,
  SPECIES_GROWTH_CURVES,
  WEAN_MIN_AGE_DAYS,
} from '../../engine/livestock-growth.ts';
import { checkLivestockSaleAllowed } from '../../engine/livestock-health.ts';
import {
  appendHerdMovement,
  defaultPremisesId,
  migrateHerdHealthStamps,
} from '../../engine/livestock-movements.ts';
import {
  meatChickenGrade,
  processorPickupFromSale,
} from '../../engine/livestock-processing.ts';
import { milkHoldStatus } from '../../engine/livestock-reportable.ts';
import { NOMINAL_FEED_VALUE_CENTS_PER_KG } from '../../engine/livestock-reserves.ts';
import {
  livestockLotWithdrawalBlock,
  livestockSaleGate,
  lotFoodSafetyBlock,
} from '../../engine/livestock-sale-gate.ts';
import {
  headAlreadyRemovedFromLot,
  livestockSaleBookValueEntries,
  removeHeadAndValue,
  weanedHerdNavCents,
  weanedPremiumCentsFromLot,
} from '../../engine/livestock-value.ts';
import {
  herdWelfare,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import {
  gradeMultiplier,
  settledLotPriceCents,
} from '../../engine/market-sale-paths.ts';
import { withdrawalCauseView } from '../../engine/observe-views.ts';
import { recordSaleReputation } from '../../engine/reputation.ts';
import { detachCatalogReferences } from '../../engine/state/catalog-reference.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { honeyTradeBlocked } from './registry-apiary-harvest.ts';

/** Allocates the next herd id above live ids and the persisted high-water mark. */
function allocateHerdId(state: FarmState): {
  readonly id: string;
  readonly highWater: number;
} {
  const fromIds =
    nextSequenceNumber('herd', [
      ...state.livestock.map((herd) => herd.id),
      ...(state.genetics?.records ?? []).map((record) => record.herdId),
    ]) - 1;
  const highWater =
    Math.max(fromIds, state.extendedSystems?.herdIdHighWater ?? 0) + 1;
  return { id: createId('herd', highWater), highWater };
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock sales and processing]]
/** Maps a livestock product to the herd species whose welfare prices it. */
export function speciesForLivestockProduct(productId: string): string | null {
  switch (productId) {
    case 'eggs':
    case 'spent-hens':
      return 'layer';
    case 'milk':
      return 'dairy_cow';
    case 'wool':
    case 'lamb':
      return 'sheep';
    case 'pork':
    case 'piglet':
      return 'swine';
    case 'beef-calf':
    case 'cull-cow':
      return 'beef_cow_calf';
    case 'graded-carcass':
      return 'feedlot';
    case 'meat-chicken':
      return 'broiler';
    case 'weaned_lamb':
      return 'sheep';
    case 'weaned_piglet':
      return 'swine';
    default:
      return null;
  }
}

export function speciesIdsForLivestockProduct(
  productId: string,
): readonly string[] {
  switch (productId) {
    case 'cull-cow':
      return ['dairy_cow', 'beef_cow_calf'];
    case 'graded-carcass':
      return ['feedlot', 'beef_cow_calf'];
    default: {
      const primary = speciesForLivestockProduct(productId);
      return primary === null ? [] : [primary];
    }
  }
}

/**
 * Catalogue livestock products that legitimately have no source herd: honey
 * is drawn from apiary colonies, not a livestock animal, so it settles without
 * removing a head. Every other catalogue livestock product must map to a herd
 * species or the sale is rejected rather than settling cash for nothing.
 */
export const NON_ANIMAL_LIVESTOCK_PRODUCTS: ReadonlySet<string> = new Set([
  'honey_extracted',
]);

/** Every catalogue livestock product has either a source species or an explicit non-animal exemption. */
export function isMappedLivestockProduct(productId: string): boolean {
  return (
    speciesForLivestockProduct(productId) !== null ||
    NON_ANIMAL_LIVESTOCK_PRODUCTS.has(productId)
  );
}

/** Price-like arguments a catalog-controlled product sale never honours. */
export const PRODUCT_PRICE_ARGS: ReadonlySet<string> = new Set([
  'price',
  'priceCents',
  'price_cents',
  'priceCentsPerUnit',
  'pricePerUnit',
  'unitPriceCents',
  'pricePerKg',
  'priceCentsPerKg',
  'pricePerHead',
  'priceCentsPerHead',
]);

/**
 * No-quote base reader for livestock products: the catalog `base_price` is the
 * single base handed to `settledLotPriceCents`, and a caller price never reaches it.
 */
export function livestockProductBaseQuoteCents(product: {
  readonly base_price: { readonly amount_cents: number };
}): number {
  return Math.max(0, product.base_price.amount_cents);
}

/**
 * Worst honey grade from persisted hive state: a caller label may only lower it,
 * never upgrade it, and the lot-price reader owns the haircut table.
 */
function honeyStateGrade(state: FarmState): string | null {
  return worstGrade(
    state.apiary.map((entry) => {
      const stateGrade = honeyGradeFromHiveState({
        honeyMoisturePct: entry.honeyMoisturePct,
        honeyFloralPurityPct: entry.honeyFloralPurityPct,
        chemicalResidueViolation: entry.colony.chemicalResidueViolation,
        smokeTaintPct: entry.smokeTaintPct,
        healthPct: entry.colony.healthPct,
      }).grade;
      const declared = entry.honeyGrade;
      return declared !== undefined &&
        gradeMultiplier(declared) <= gradeMultiplier(stateGrade)
        ? declared
        : stateGrade;
    }),
  );
}

/** Settled shell multiplier carried by one stored egg lot grade. */
function eggLotShellMultiplier(grade: unknown): number {
  if (grade === 'B') return 0.6;
  if (grade === 'C') return 0.5;
  return 1;
}

/** Egg grade multiplier from live flock shell quality and settled lot grades. */
export function eggShellQualityMultiplier(
  state: FarmState,
  lots: readonly FarmState['inventory'][number][] = state.inventory,
): number {
  const flocks = state.livestock.flatMap((herd) =>
    (herd.poultryCycle?.batches ?? [])
      .filter((batch) => batch.phase === 'laying' && batch.birdCount > 0)
      .map((batch) => ({
        birds: batch.birdCount,
        shell: batch.shellQualityPct ?? 96,
      })),
  );
  // No active laying batch means no live flock basis — but stored lots keep
  // their settled shell grade instead of pricing at a default 1.
  const flockMultiplier =
    flocks.length === 0
      ? 1
      : (() => {
          const birds = flocks.reduce((sum, flock) => sum + flock.birds, 0);
          const average =
            birds > 0
              ? flocks.reduce(
                  (sum, flock) => sum + flock.shell * flock.birds,
                  0,
                ) / birds
              : 96;
          return Math.max(0.5, Math.min(1, average / 100));
        })();
  const eggLots = lots.filter(
    (lot) => lot.productId === 'eggs' && lot.quantity > 0,
  );
  if (eggLots.length === 0) return flockMultiplier;
  const lotMultiplier = Math.min(
    ...eggLots.map((lot) =>
      eggLotShellMultiplier((lot as { grade?: unknown }).grade),
    ),
  );
  // Persisted floor-egg contamination floors the price even when a caller grade
  // claims premium: the consumption gate refuses these lots at every alternate
  // outlet, and the cash path must not restore the premium the stamp removes.
  const contaminationFloor = Math.min(
    ...eggLots.map((lot) => 1 - eggLotContaminationShare(lot)),
  );
  return Math.min(
    Math.max(0.25, Math.min(1, Math.min(flockMultiplier, lotMultiplier))),
    contaminationFloor,
  );
}

/**
 * Range-egg premium (1.12) from persisted herd housing: a confinement facility
 * never earns it, and a caller argument cannot claim it.
 */
export function eggHousingPremiumMultiplier(
  state: FarmState,
  herd: HerdState | undefined,
): number {
  if (herd === undefined || herd.speciesId !== 'layer') return 1;
  const facility =
    herd.housingId === undefined
      ? undefined
      : state.housings?.find((housing) => housing.id === herd.housingId);
  const kind: HousingKind =
    facility?.kind ?? (herd.housing === 'range' ? 'freerange' : 'confinement');
  return herdHousingSeams(kind).housing === 'range'
    ? eggPremiumMultiplierFor('freerange')
    : eggPremiumMultiplierFor('confinement');
}

type MilkLot = FarmState['inventory'][number] & {
  readonly milkFatPct?: number;
  readonly milkProteinPct?: number;
  readonly scc?: number;
  readonly grade?: string;
  readonly netPriceMultiplier?: number;
};

/** Persisted milk grade labels ranked from worst to best. */
const MILK_GRADE_RANK: Readonly<Record<string, number>> = {
  utility: 1,
  standard: 2,
  premium: 3,
};

/**
 * Settled milk quality aggregated over every settled collection lot (worst SCC,
 * weighted components), never trusted from the first lot; dairy-operations owns the math.
 */
function settledMilkPricingFromLots(
  lots: readonly FarmState['inventory'][number][],
  soldQuantity: number,
):
  | {
      readonly fatPct: number;
      readonly proteinPct: number;
      readonly scc: number;
      readonly netMultiplier: number;
      readonly grade: string;
    }
  | undefined {
  const settled = lots.flatMap((candidate) => {
    const milk = candidate as MilkLot;
    if (
      !(Number.isFinite(milk.quantity) && milk.quantity > 0) ||
      typeof milk.netPriceMultiplier !== 'number' ||
      typeof milk.milkFatPct !== 'number'
    ) {
      return [];
    }
    return [
      {
        quantity: milk.quantity,
        fatPct: milk.milkFatPct,
        proteinPct: milk.milkProteinPct ?? 0,
        scc: milk.scc ?? 0,
        netMultiplier: milk.netPriceMultiplier,
        grade: milk.grade ?? 'standard',
      },
    ];
  });
  const quality = aggregateMilkLotQuality(settled);
  const netMultiplier = blendMilkSettlementMultiplier(settled, soldQuantity);
  if (quality === undefined || netMultiplier === undefined) return undefined;
  const grade = settled.reduce(
    (worst, lot) =>
      (MILK_GRADE_RANK[lot.grade] ?? 0) < (MILK_GRADE_RANK[worst] ?? 0)
        ? lot.grade
        : worst,
    settled[0]?.grade ?? 'standard',
  );
  return { ...quality, netMultiplier, grade };
}

/** Structural gate readout for every product outlet, before any penalty posts. */
function livestockProductGateBlock(
  state: FarmState,
  productId: string,
  species: readonly string[],
  herds: readonly HerdState[],
): ToolInvocationResult | null {
  if (productId === 'milk') {
    for (const herd of herds) {
      const hold = milkHoldStatus(herd, state.clock.ticks);
      if (!hold.active) continue;
      return {
        state,
        code: 'MILK_HOLD',
        data: {
          productId,
          herdId: herd.id,
          pathogen: herd.disease?.pathogen ?? 'high_path_ai',
          milkHoldUntilTick: hold.untilTick,
          remainingTicks: hold.remainingTicks,
          enablingTool: 'manage_livestock action:standstill_status',
        },
      };
    }
  }
  for (const herd of herds) {
    const gate = livestockSaleGate(state, {
      herd,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
    });
    if (gate.allowed) continue;
    return {
      state: gate.state,
      code: gate.code,
      data: {
        productId,
        species,
        herdId: herd.id,
        reason: gate.reason,
        ...(gate.clinicalSick ? { clinicalSick: true } : {}),
        enablingTool: gate.enablingTool,
        ...(gate.code === 'STANDSTILL_BLOCK'
          ? { daysRemaining: gate.daysRemaining }
          : {}),
        ...(gate.code === 'QUARANTINE_BLOCK'
          ? { pathogen: gate.pathogen }
          : {}),
        withdrawalTicksRemaining: gate.withdrawalTicksRemaining,
        blockedIds: gate.blockedIds,
        ...(gate.withdrawalTicksRemaining > 0 &&
        gate.code.includes('WITHDRAWAL')
          ? {
              withdrawalCause: withdrawalCauseView(
                herd,
                gate.withdrawalTicksRemaining,
                gate.blockingTreatmentId,
              ),
            }
          : {}),
        weanedHead: gate.weanedHead,
        weanedHeadPremiumCents: gate.weanedHeadPremiumCents,
        weanedCalfProductId: gate.weanedCalfProductId,
        navCents: gate.navCents,
        ...(gate.evasionFinePosted
          ? { evasionFineCents: gate.evasionFineCents }
          : {}),
      },
    };
  }
  return null;
}

/** Stable ledger marker binding one residue-test fine to its product, lot and year. */
export function residueFineOnceKey(fineKey: string): string {
  if (fineKey.length === 0) {
    throw new RangeError('residue fine key must not be empty');
  }
  return `settlement:residue-fine:${fineKey}`;
}

// @lat: [[livestock#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
/** Sells a livestock product and records the resulting inventory and revenue changes. */
export function sellLivestockProduct(
  initialState: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  let state = initialState;
  const input = asRecord(args);
  // Quality/standing inputs are never trusted for pricing: the cold chain and
  // honey grade/standing come from persisted state and are reported as ignored.
  // The shared lot-outlet override keys (grade, qualityStamp, buyer, ...) are
  // echoed through the same mechanism so no attestation silently settles.
  const ignoredCallerArgs: string[] = [
    ...new Set([
      ...ignoredLotOutletArgs(input),
      ...[
        'tankTempC',
        'moisturePct',
        'floralPurityPct',
        'crystallized',
        'honeyGrade',
        'buyerStanding',
        'deliveredContracts',
        'missedContracts',
        'residueViolations',
        'yearsTrading',
        'eggPremium',
        'eggPremiumPct',
        'milkFatPct',
        'milkProteinPct',
        'scc',
        'sccOverride',
        'qualityGrade',
        'premium',
        'premiumPath',
        'outletOverride',
        'netPriceMultiplier',
        'antibioticScreenPositive',
        'milkHoldDays',
        // Accepted by dispatch but not read by this handler: a caller must
        // not believe a specific lot or weight settled.
        'weight',
        'weightKg',
        'lotId',
        'inventoryLotId',
      ].filter((key) => input[key] !== undefined),
    ]),
  ];
  const productId = stringArg(input, 'product');
  const callerPriceArg = Object.keys(input).find((key) =>
    PRODUCT_PRICE_ARGS.has(key),
  );
  if (callerPriceArg !== undefined) {
    return {
      state,
      code: 'INVALID_SALE',
      data: {
        field: callerPriceArg,
        reason: 'product price is catalog-controlled',
      },
    };
  }
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (product === undefined || product.category !== 'livestock') {
    return { state, code: 'UNKNOWN_ID', data: { productId } };
  }
  if (!isMappedLivestockProduct(product.id)) {
    return {
      state,
      code: 'INVALID_SALE',
      data: {
        productId,
        reason: 'catalogued livestock product has no source species mapping',
      },
    };
  }
  const channel = stringArg(input, 'channel');
  const schedulePickup =
    input['schedulePickup'] === true || channel === 'processor';
  if (
    channel.length > 0 &&
    channel !== 'processor' &&
    productId !== 'honey_extracted' &&
    !ignoredCallerArgs.includes('channel')
  ) {
    // Only 'processor' schedules a pickup and only honey has live channel
    // capacity; every other channel value is echoed rather than acted on.
    ignoredCallerArgs.push('channel');
  }
  if (
    !schedulePickup &&
    input['pickupDay'] !== undefined &&
    !ignoredCallerArgs.includes('pickupDay')
  ) {
    ignoredCallerArgs.push('pickupDay');
  }
  const pickupDayArg = numberArg(input, 'pickupDay', 0);
  const hasPickupYear =
    input['pickupYearIndex'] !== undefined ||
    input['pickup_year_index'] !== undefined;
  const pickupYearIndexArg = numberArg(
    input,
    'pickupYearIndex',
    state.clock.yearIndex,
  );
  const todayOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  // A pickup is addressed by crop-year day, optionally with an explicit year.
  // Without the year the historical day-of-year+365 rollover stays valid.
  const requestedPickupOrdinal =
    pickupDayArg === 0
      ? 0
      : hasPickupYear
        ? (pickupYearIndexArg - state.clock.yearIndex) * 365 + pickupDayArg
        : pickupDayArg;
  if (schedulePickup) {
    const maxPickupDay = hasPickupYear ? 365 : 730;
    if (
      !Number.isSafeInteger(pickupDayArg) ||
      pickupDayArg < 0 ||
      pickupDayArg > maxPickupDay
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          pickupDay: pickupDayArg,
          allowedDays: `1-${maxPickupDay} or 0 to omit`,
        },
      };
    }
    if (!Number.isSafeInteger(pickupYearIndexArg)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { pickupYearIndex: pickupYearIndexArg },
      };
    }
    if (
      pickupDayArg !== 0 &&
      (requestedPickupOrdinal < todayOrdinal ||
        requestedPickupOrdinal > state.clock.yearIndex * 365 + 730)
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          pickupDay: pickupDayArg,
          pickupYearIndex: pickupYearIndexArg,
          earliestDay: state.clock.day,
          earliestYearIndex: state.clock.yearIndex,
          latestPickupOrdinal: state.clock.yearIndex * 365 + 730,
        },
      };
    }
  }
  if (product.id === 'honey_extracted' && channel.length > 0) {
    if (
      channel !== 'spot' &&
      channel !== 'auction' &&
      channel !== 'processor'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { channel, allowedChannels: ['spot', 'auction', 'processor'] },
      };
    }
    if (channel === 'auction') {
      const rules = context?.catalog?.apiary.colony;
      if (
        rules === undefined ||
        rules.nectar_season_start_day > rules.nectar_season_end_day
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { reason: 'apiary nectar-season catalog is unavailable' },
        };
      }
      if (
        state.clock.day < rules.nectar_season_start_day ||
        state.clock.day > rules.nectar_season_end_day
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            channel,
            seasonStartDay: rules.nectar_season_start_day,
            seasonEndDay: rules.nectar_season_end_day,
          },
        };
      }
    }
  }
  const saleChannel =
    product.id === 'honey_extracted'
      ? channel
      : schedulePickup
        ? 'processor'
        : '';
  const unitsPerPriceUnit =
    product.id === 'eggs' && product.base_price.unit === 'dozen' ? 12 : 1;
  const inventoryUnit =
    unitsPerPriceUnit === 12 ? 'egg' : product.base_price.unit;
  const lots = state.inventory.filter(
    (lot) => lot.productId === productId && lot.unit === inventoryUnit,
  );
  if (product.id === 'honey_extracted') {
    const honeyBlock = honeyTradeBlocked(state, product.id, lots);
    if (honeyBlock !== null) return honeyBlock;
  }
  const lotHold = lotFoodSafetyBlock(lots);
  if (lotHold !== null) {
    return {
      state,
      code: lotHold.code,
      data: {
        productId,
        ...lotHold,
        enablingTool: 'manage_livestock action:inspect',
      },
    };
  }
  // Shared secondary-outlet guard: lien release, graded-lot hold/expiry and
  // byproduct non-sale are enforced here as they are on the crop outlets. The
  // food-safety block above is authoritative, so it is not re-run.
  const settlementBlock = lotSettlementGuard({
    state,
    lots,
    foodSafety: false,
    holdEnablingTool: 'manage_livestock action:inspect',
  });
  if (settlementBlock !== null) {
    return {
      state,
      code: settlementBlock.code,
      data: { productId, ...settlementBlock },
    };
  }
  const availableQuantity = lots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  const quantity = numberArg(input, 'qty', numberArg(input, 'quantity', 0));
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    return { state, code: 'INVALID_SALE', data: { quantity } };
  }
  if (quantity > availableQuantity) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, quantity, availableQuantity },
    };
  }
  // One lot-price authority for every livestock product (ROOT-PRICE-AUTHORITY): with
  // no exchange quote in `state.market`, catalog `base_price` is the single no-quote
  // base handed to `settledLotPriceCents`; a caller price or grade attestation never enters.
  // A graded honey lot carries its own storage-merged grade from harvest; the
  // hive-state grade is only a fallback for legacy lots minted without one, so
  // a stale or refreshed hive state cannot re-grade a correctly graded lot.
  const hasDeclaredHoneyGrade =
    productId === 'honey_extracted' &&
    lots.some(
      (lot) =>
        typeof (lot as { grade?: unknown }).grade === 'string' ||
        typeof (lot as { qualityGrade?: unknown }).qualityGrade === 'string',
    );
  const apiaryHoneyGrade =
    productId === 'honey_extracted' && !hasDeclaredHoneyGrade
      ? honeyStateGrade(state)
      : null;
  const shellQualityMultiplier =
    productId === 'eggs' ? eggShellQualityMultiplier(state) : 1;
  const settledLotGrade = worstGrade(
    lots.map((lot) => {
      const declaredGrade =
        typeof (lot as { grade?: unknown }).grade === 'string'
          ? ((lot as { grade?: string }).grade as string)
          : typeof (lot as { qualityGrade?: unknown }).qualityGrade === 'string'
            ? ((lot as { qualityGrade?: string }).qualityGrade as string)
            : null;
      // Meat lots carry the processing-time health/weight/welfare snapshot, so
      // a label on the lot cannot upgrade a docked carcass after the herd was
      // removed. Other product grades keep their settled lot label.
      const stateGrade =
        productId === 'meat-chicken' && lot.processingQuality !== undefined
          ? meatChickenGrade(lot.processingQuality)
          : null;
      return stateGrade ?? declaredGrade;
    }),
  );
  // Milk grade labels (premium/standard/utility) are component bands, not rows
  // in the canonical grade table; the milk stage below owns their pricing.
  const productGrade =
    productId === 'milk'
      ? null
      : worstGrade([settledLotGrade, apiaryHoneyGrade]);
  const quotedBaseCentsPerUnit = livestockProductBaseQuoteCents(product);
  const productPricing = settledLotPriceCents({
    quantity,
    ...(productGrade === null ? {} : { grade: productGrade }),
    marketPriceCentsPerUnit: quotedBaseCentsPerUnit,
    basePriceCentsPerUnit: quotedBaseCentsPerUnit,
  });
  if (productPricing.refusal !== undefined) {
    return {
      state,
      code: productPricing.refusal.code,
      data: {
        productId,
        reason: productPricing.refusal.reason,
        payableCents: 0,
        ...(productPricing.disposal === undefined
          ? {}
          : { disposal: productPricing.disposal }),
      },
    };
  }
  // Post-base stages are applied further below, once the persisted welfare,
  // honey-standing, egg-housing and certification terms are resolved. None of
  // them re-derives a base price.
  const settledUnitCents = productPricing.priceCentsPerUnit;
  const productSpeciesIds = speciesIdsForLivestockProduct(productId);
  const welfareHerds = state.livestock.filter((herd) =>
    productSpeciesIds.includes(herd.speciesId),
  );
  if (
    productId === 'milk' &&
    welfareHerds.some((herd) => herd.antibioticScreenPositive === true)
  ) {
    return {
      state,
      code: 'ANTIBIOTIC_SCREEN_POSITIVE',
      data: {
        productId,
        reason: 'positive antibiotic screen: milk rejected, no receivable',
        enablingTool: 'manage_livestock action:milk_screen',
      },
    };
  }
  // Range premium follows the herd that actually produced the eggs (the lot's
  // persisted origin), never a caller-supplied egg premium argument.
  let eggSourceHerd: HerdState | undefined;
  if (productId === 'eggs') {
    for (const lot of lots) {
      const origin = (lot as { origin?: { herdId?: string } }).origin;
      if (origin?.herdId === undefined) continue;
      const candidate = state.livestock.find(
        (herd) => herd.id === origin.herdId,
      );
      if (candidate !== undefined) {
        eggSourceHerd = candidate;
        break;
      }
    }
    eggSourceHerd ??= welfareHerds[0];
  }
  const eggHousingPremium =
    productId === 'eggs'
      ? eggHousingPremiumMultiplier(state, eggSourceHerd)
      : 1;
  const sourceHerdIds = [
    ...new Set(
      lots.flatMap((lot) => [...lotSourceHerdIds(lot, state.inventory)]),
    ),
  ];
  const lineageHerds =
    sourceHerdIds.length > 0
      ? welfareHerds.filter((herd) => sourceHerdIds.includes(herd.id))
      : welfareHerds;
  const gateBlock = livestockProductGateBlock(
    state,
    productId,
    productSpeciesIds,
    lineageHerds,
  );
  if (gateBlock !== null) return gateBlock;
  // Raw products must prove lot lineage before any residue draw; finished
  // goods have their own gate and honey uses the apiary lineage check above.
  const untraceableLots = lots.filter(
    (lot) => lot.quantity > 0 && !traceabilityComplete(lot),
  );
  if (residueTestRequired(productId) && untraceableLots.length > 0) {
    return {
      state,
      code: 'TRACEABILITY_INCOMPLETE',
      data: {
        productId,
        lotIds: untraceableLots.map((lot) => lot.id),
        enablingTool: 'manage_livestock action:inspect',
      },
    };
  }
  const lineageProducts =
    residueTestRequired(productId) &&
    productId !== 'honey_extracted' &&
    !productId.startsWith('processed_');
  const aggregateWithdrawal = matchingWithdrawalActive(
    state.livestock,
    productId,
    state.clock.ticks,
  );
  if (lineageProducts) {
    const withdrawalBlock = livestockLotWithdrawalBlock(state, productId, lots);
    if (withdrawalBlock !== null) {
      return {
        state,
        code: withdrawalBlock.code,
        data: {
          productId,
          lotIds: withdrawalBlock.lotIds,
          enablingTool: withdrawalBlock.enablingTool,
        },
      };
    }
  }
  // Sale-side residue and foreign-matter testing. Every saleable lot is
  // tested (persisted results are authoritative on replay); a failure rejects
  // the sale, posts one once-only fine and records a violation.
  const residueOutcome = residueTestAcrossLots({
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    productId,
    clock: state.clock,
    withdrawalActive: aggregateWithdrawal,
    lots,
    withdrawalActiveForLot: (lot) => {
      const probe = lotWithdrawalProbe(
        state.livestock,
        lot,
        state.clock.ticks,
        state.inventory,
      );
      return probe.lineageComplete
        ? probe.withdrawalActive
        : aggregateWithdrawal;
    },
  });
  const failing = residueOutcome.results.find((entry) => !entry.result.passed);
  const testedLot = lots.find(
    (lot) => lot.id === residueOutcome.testedLotIds[0],
  );
  if (residueOutcome.tested && !residueOutcome.passed) {
    const prior = state.extendedSystems?.marketSalePaths;
    const buyerStanding =
      prior?.counterpartyStanding?.['livestock_buyer'] ?? 70;
    const fineKey = `${productId}:${failing?.lotId ?? productId}:${state.clock.yearIndex}`;
    const fineOnceKey = residueFineOnceKey(fineKey);
    const ledgerPosted = hasLedgerOnceKey(state.ledger, fineOnceKey);
    const alreadyPosted =
      prior?.residueFinePosted?.[fineKey] === true || ledgerPosted;
    const rejected = alreadyPosted
      ? state
      : recordViolation(state, { kind: 'residue_test' });
    const rawFineCents = failing?.result.fineCents ?? 0;
    const fineCents = Number.isSafeInteger(rawFineCents)
      ? Math.max(0, rawFineCents)
      : 0;
    const fined =
      !alreadyPosted && fineCents > 0 && rejected.finance.cashCents >= fineCents
        ? postOnceKeyedLedgerEntry(
            rejected.ledger,
            rejected.clock,
            `Residue test fine: ${productId}`,
            [
              {
                accountId: 'fines',
                direction: 'debit',
                amountCents: fineCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: fineCents,
              },
            ],
            fineOnceKey,
          )
        : null;
    const finePosted = fined?.posted === true;
    const finedState =
      fined === null
        ? rejected
        : {
            ...rejected,
            ledger: fined.ledger,
            finance: {
              ...rejected.finance,
              cashCents: accountBalanceCents(fined.ledger, 'cash'),
            },
          };
    const fineMarked =
      finePosted ||
      (ledgerPosted && prior?.residueFinePosted?.[fineKey] !== true);
    const failingLot = lots.find((lot) => lot.id === failing?.lotId);
    return {
      state: {
        ...finedState,
        extendedSystems: {
          ...finedState.extendedSystems,
          marketSalePaths: {
            contracts: prior?.contracts ?? 0,
            ...prior,
            ...(fineMarked
              ? {
                  residueFinePosted: {
                    ...(prior?.residueFinePosted ?? {}),
                    [fineKey]: true as const,
                  },
                }
              : {}),
            counterpartyStanding: {
              ...(prior?.counterpartyStanding ?? {}),
              livestock_buyer: Math.max(0, buyerStanding - 10),
            },
          },
        },
      },
      code: 'RESIDUE_REJECTED',
      data: {
        productId,
        quantity,
        reason: failing?.result.reason ?? residueOutcome.reason,
        riskPct: failing?.result.riskPct ?? 0,
        fineCents,
        finePosted,
        fineKey,
        failedLotIds: residueOutcome.failedLotIds,
        lotId: failingLot === undefined ? null : traceabilityLotId(failingLot),
        buyerStanding: Math.max(0, buyerStanding - 10),
      },
    };
  }
  const certificationDefinitions: readonly CertificationDefinition[] =
    context?.catalog?.certifications.certifications ?? [];
  const preAuditState = state;
  const requestedOutlet = stringArg(input, 'outlet');
  const milkOutlet: MilkOutlet = (
    MILK_ALTERNATE_OUTLETS as readonly string[]
  ).includes(requestedOutlet)
    ? (requestedOutlet as MilkOutlet)
    : 'processor';
  const certificationOutcome = resolveCertificationSale({
    state,
    definitions: certificationDefinitions,
    cropId: productId,
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    clock: state.clock,
    saleUnits: quantity,
    // A welfare premium prices the processor product; alternate milk outlets
    // (donation, salvage, insurance, collateral...) do not pay it.
    processorOutlet: productId !== 'milk' || milkOutlet === 'processor',
    recordViolation,
  });
  state = certificationOutcome.state;
  const certificationPremiumPct = certificationOutcome.premiumPct;
  // Unified milking gate: withdrawal-active or high-SCC milk cannot be sold
  // (WITHDRAWAL_BLOCKED, SCC>400 dump, warm-tank block). `bulkTankObservation` is the
  // single temperature authority; a caller tankTempC can never downgrade a warm load.
  const milkTank = bulkTankObservation(welfareHerds);
  const milkTankTempC = milkTank.tankTempC;
  if (
    productId === 'milk' &&
    (welfareHerds.length > 0 || lots.some((lot) => lot.quantity > 0))
  ) {
    const totalHead = welfareHerds.reduce(
      (total, herd) => total + Math.max(1, herd.head),
      0,
    );
    const average = (pick: (herd: (typeof welfareHerds)[number]) => number) =>
      totalHead <= 0
        ? 0
        : welfareHerds.reduce(
            (total, herd) => total + pick(herd) * Math.max(1, herd.head),
            0,
          ) / totalHead;
    const withdrawalActive = welfareHerds.some(
      (herd) =>
        !checkLivestockSaleAllowed(
          herd.id,
          herd.treatments ?? [],
          state.clock.ticks,
        ).allowed,
    );
    // A collected lot carries its settled SCC: a later herd spike must not
    // regrade or dump milk that was already quality-checked at collection.
    // The gate reads the worst settled lot, so a clean lot cannot shield a
    // high-SCC lot stored behind it — and it applies even after the last
    // dairy herd is sold or dies (FB-10-01).
    const settledForGate = settledMilkPricingFromLots(lots, quantity);
    const gateScc =
      settledForGate?.scc ??
      (totalHead > 0 ? average((herd) => herd.scc ?? 100) : 0);
    const sharedOutlet =
      milkOutlet === 'processor' ? 'neighbour_sale' : milkOutlet;
    for (const lot of lots) {
      if (lot.quantity <= 0) continue;
      const block = sharedOutletLotBlock(lot, state.clock, sharedOutlet, {
        ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
      });
      if (block !== null) {
        return {
          state: preAuditState,
          code: 'LOT_BLOCKED',
          data: {
            productId,
            lotId: lot.id,
            reason: 'reason' in block ? block.reason : block.code,
            ...('enablingTool' in block
              ? { enablingTool: block.enablingTool }
              : {}),
          },
        };
      }
    }
    const gateLot = lots.find((lot) => lot.quantity > 0);
    const outletGate = milkOutletBlock({
      outlet: milkOutlet,
      fatPct: settledForGate?.fatPct ?? average((herd) => herd.milkFatPct ?? 0),
      proteinPct:
        settledForGate?.proteinPct ??
        average((herd) => herd.milkProteinPct ?? 0),
      scc: gateScc,
      tankTempC: milkTankTempC,
      antibioticScreenPositive: welfareHerds.some(
        (herd) => herd.antibioticScreenPositive === true,
      ),
      ...(gateLot === undefined ? {} : { lot: gateLot }),
      clock: state.clock,
      seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
      overrides: input,
    });
    if (!outletGate.allowed) {
      return {
        state: preAuditState,
        code:
          outletGate.code === 'LOT_BLOCKED'
            ? 'MILK_HOLD'
            : outletGate.code === 'SCC_REJECTED'
              ? 'SCC_DUMPED'
              : 'COOLER_FAILURE',
        data: {
          productId,
          outlet: milkOutlet,
          blockReason: outletGate.code,
          temperatureC: milkTankTempC,
          ...(outletGate.code === 'SCC_REJECTED'
            ? {
                scc: gateScc,
                reason: 'milk rejected by the shared outlet gate',
              }
            : {}),
          enablingTool: outletGate.enablingTool,
          ...(outletGate.ignoredArgs.length === 0
            ? {}
            : { ignoredArgs: outletGate.ignoredArgs }),
        },
      };
    }
    const block = milkAndBlock(
      {
        id: 'milk-sale',
        daysInMilk: average((herd) => herd.lactationDay ?? 0),
        peakYieldKg: calibratedPeakYieldKg(),
        somaticCellCount: gateScc,
        mastitisCases: average((herd) => herd.mastitis ?? 0),
      },
      {
        withdrawalActive,
        // A 4-9 C tank is settled as a graded partial dump below; only a full
        // dump is a hard refusal, and the outlet gate already owns that.
        tankTempC: TANK_TEMP_SAFE_MAX_C,
        sccLimit: MILK_SCC_THRESHOLDS.limit,
      },
    );
    if (block.saleBlocked) {
      return {
        state: preAuditState,
        code:
          block.blockReason === 'WITHDRAWAL'
            ? 'WITHDRAWAL_BLOCKED'
            : block.blockReason === 'SCC'
              ? 'SCC_DUMPED'
              : 'COOLER_FAILURE',
        data: {
          productId,
          blockReason: block.blockReason,
          temperatureC: milkTankTempC,
          ...(block.blockReason === 'SCC'
            ? {
                scc: gateScc,
                reason: `SCC above ${MILK_SCC_THRESHOLDS.limit}: milk dumped, treat mastitis`,
              }
            : {}),
        },
      };
    }
  }
  // A processed meat lot has no live herd left at sale time; its carried
  // processing-time welfare score is the authority so a low-welfare batch
  // cannot regain the premium simply by being processed before sale.
  const processedWelfareScores =
    productId === 'meat-chicken'
      ? lots.flatMap((lot) =>
          lot.processingQuality === undefined
            ? []
            : [lot.processingQuality.welfareScore],
        )
      : [];
  const welfareScore =
    welfareHerds.length === 0
      ? processedWelfareScores.length === 0
        ? null
        : Math.min(...processedWelfareScores)
      : Math.round(
          welfareHerds.reduce(
            (total, herd) =>
              total + herdWelfare(state, herd).score * Math.max(1, herd.head),
            0,
          ) /
            welfareHerds.reduce(
              (total, herd) => total + Math.max(1, herd.head),
              0,
            ),
        );
  const welfareMultiplier =
    welfareScore === null ? 1 : welfarePremiumMultiplier(welfareScore);
  // Honey withdrawal is checked by the authoritative apiary sale block above.
  // Honey buyer/channel capacity: suspended standing blocks the sale;
  // every other band clears up to its channel cap. Residue violations
  // are what suspend a seller.
  let honeyGate:
    | {
        readonly allowed: boolean;
        readonly code: string;
        readonly saleableLb: number;
        readonly priceMultiplier: number;
        readonly note: string;
      }
    | undefined;
  let honeyBuyerPremiumPct: number | undefined;
  if (productId === 'honey_extracted') {
    const bands = state.apiary.flatMap((entry) =>
      entry.buyerStanding === undefined ? [] : [entry.buyerStanding.band],
    );
    const worst =
      bands.length === 0
        ? ('reliable' as const)
        : bands.includes('suspended')
          ? ('suspended' as const)
          : bands.includes('watch')
            ? ('watch' as const)
            : bands.includes('preferred') && !bands.includes('reliable')
              ? ('preferred' as const)
              : ('reliable' as const);
    // Buyer standing is authoritative from state. A persisted band can only
    // make terms worse (e.g. a recorded suspension), never upgrade a caller-
    // forged preferred band into the 2000 lb cap or the 6% premium.
    const stateBand = derivedApiaryBuyerStanding(state).band;
    const bandRank: Readonly<Record<string, number>> = {
      suspended: 0,
      watch: 1,
      reliable: 2,
      preferred: 3,
    };
    const authoritativeBand =
      (bandRank[stateBand] ?? 2) < (bandRank[worst] ?? 2) ? stateBand : worst;
    const channelCapacityLb =
      authoritativeBand === 'preferred'
        ? 2000
        : authoritativeBand === 'reliable'
          ? 500
          : 100;
    const buyerPremiumPct =
      bands.length === 0 ? 0 : buyerStandingPremiumPct(authoritativeBand);
    honeyBuyerPremiumPct = buyerPremiumPct;
    honeyGate = buyerChannelGate({
      band: authoritativeBand,
      quantityLb: quantity,
      channelCapacityLb,
      premiumPct: buyerPremiumPct,
    });
    if (!honeyGate.allowed) {
      return {
        state: preAuditState,
        code: honeyGate.code,
        data: {
          productId,
          quantity,
          band: authoritativeBand,
          reason: honeyGate.note,
        },
      };
    }
    if (honeyGate.saleableLb < quantity) {
      return {
        state: preAuditState,
        code: honeyGate.code,
        data: {
          productId,
          quantity,
          saleableLb: honeyGate.saleableLb,
          band: authoritativeBand,
          reason: honeyGate.note,
        },
      };
    }
  }
  let milkPricing:
    | {
        readonly fatPct: number;
        readonly proteinPct: number;
        readonly componentMultiplier: number;
        readonly sccDiscount: number;
        readonly netMultiplier: number;
        readonly grade: string;
      }
    | undefined;
  if (productId === 'milk') {
    const settled = settledMilkPricingFromLots(lots, quantity);
    if (settled !== undefined) {
      // Lot truth wins: quality was frozen at collection, so later herd SCC
      // movement or a caller-supplied grade cannot reprice this shipment. The
      // multiplier is blended over the lots actually sold, so one lot cannot
      // reprice another, and the frozen terms survive the last herd (FB-10-01).
      milkPricing = {
        fatPct: settled.fatPct,
        proteinPct: settled.proteinPct,
        componentMultiplier: 1,
        sccDiscount: 1,
        netMultiplier: settled.netMultiplier,
        grade: settled.grade,
      };
    } else if (welfareHerds.length > 0) {
      const totalHead = welfareHerds.reduce(
        (total, herd) => total + Math.max(1, herd.head),
        0,
      );
      const average = (pick: (herd: (typeof welfareHerds)[number]) => number) =>
        welfareHerds.reduce(
          (total, herd) => total + pick(herd) * Math.max(1, herd.head),
          0,
        ) / totalHead;
      const components = deriveMilkComponents({
        daysInMilk: average((herd) => herd.lactationDay ?? 0),
        scc: average((herd) => herd.scc ?? 100),
        mastitisCases: average((herd) => herd.mastitis ?? 0),
      });
      const componentsPriced = milkComponentPricing({
        ...components,
        scc: average((herd) => herd.scc ?? 100),
        antibioticScreenPositive: welfareHerds.some(
          (herd) => herd.antibioticScreenPositive === true,
        ),
      });
      if (componentsPriced.rejected) {
        return {
          state: preAuditState,
          code: 'ANTIBIOTIC_SCREEN_POSITIVE',
          data: {
            productId,
            reason: 'positive antibiotic screen: milk rejected, no receivable',
            enablingTool: 'manage_livestock action:milk_screen',
          },
        };
      }
      milkPricing = {
        ...componentsPriced,
        grade: milkGrade({
          fatPct: componentsPriced.fatPct,
          proteinPct: componentsPriced.proteinPct,
          scc: average((herd) => herd.scc ?? 100),
        }).grade,
      };
    }
  }
  // Settle the canonical per-unit quote, then apply the documented stages
  // once. The egg shell/housing stage is folded in here; the milk stage is
  // applied by the milk settlement block below.
  const settlementStageMultiplier =
    (1 + certificationPremiumPct / 100) *
    welfareMultiplier *
    (honeyGate?.priceMultiplier ?? 1) *
    (productId === 'eggs' ? shellQualityMultiplier * eggHousingPremium : 1);
  // Reported product-quality factor: canonical grade ratio times the
  // product-specific quality stage (egg shell). Settlement applies the same
  // terms through `settlementStageMultiplier`; this is a readout, not a base.
  const productQualityMultiplier = Math.max(
    0.25,
    Math.min(
      1.5,
      (settledUnitCents / Math.max(1, quotedBaseCentsPerUnit)) *
        shellQualityMultiplier,
    ),
  );
  const baseRevenueCents = Math.round(
    ((settledUnitCents * quantity) / unitsPerPriceUnit) *
      settlementStageMultiplier,
  );
  let revenueCents = baseRevenueCents;
  let milkSpoilageShareApplied = 0;
  let tankDumpShareApplied = 0;
  let milkNetMultiplierApplied: number | undefined;
  if (milkPricing !== undefined) {
    // One ceiling for the gate and the settlement: a settled multiplier can
    // never pay more than the outlet advertises.
    milkNetMultiplierApplied = Math.min(
      milkPricing.netMultiplier,
      milkPayableCeiling(milkOutlet),
    );
    revenueCents = milkSettlementValueCents(
      baseRevenueCents,
      milkNetMultiplierApplied,
    );
    const dairyHerds = welfareHerds.filter(
      (herd) => herd.speciesId === 'dairy_cow',
    );
    const tankTempC = milkTankTempC;
    const dumpShare = tankDumpShare(tankTempC);
    if (dumpShare >= 1) {
      return {
        state: preAuditState,
        code: 'COOLER_FAILURE',
        data: { productId, tankTempC, tankDumpShare: dumpShare },
      };
    }
    tankDumpShareApplied = dumpShare;
    revenueCents = Math.round(revenueCents * (1 - dumpShare));
    const lastMilkOrdinals = dairyHerds
      .filter((herd) => herd.lastMilkDay !== undefined)
      .map(
        (herd) =>
          (herd.lastMilkYear ?? state.clock.yearIndex) * 365 +
          (herd.lastMilkDay ?? 0),
      );
    const daysUncollected =
      lastMilkOrdinals.length === 0
        ? 0
        : Math.max(
            0,
            state.clock.yearIndex * 365 +
              state.clock.day -
              Math.max(...lastMilkOrdinals),
          );
    milkSpoilageShareApplied = milkSpoilageShare(
      tankTempC,
      daysUncollected * 24,
    );
    revenueCents = Math.round(revenueCents * (1 - milkSpoilageShareApplied));
  }
  if (!Number.isSafeInteger(revenueCents) || revenueCents <= 0) {
    return {
      state: preAuditState,
      code: 'INVALID_SALE',
      data: { productId, quantity, revenueCents },
    };
  }

  let remaining = quantity;
  let weanedPremiumCents = 0;
  let bookValueCents = 0;
  const inventory = state.inventory.map((lot) => {
    if (
      lot.productId !== productId ||
      lot.unit !== inventoryUnit ||
      remaining === 0
    ) {
      return lot;
    }
    const sold = Math.min(lot.quantity, remaining);
    const valueRemoved =
      sold === lot.quantity
        ? lot.valueCents
        : Math.round((lot.valueCents * sold) / lot.quantity);
    const weanedPremiumRemoved = weanedPremiumCentsFromLot(lot, sold);
    remaining -= sold;
    weanedPremiumCents += weanedPremiumRemoved;
    bookValueCents += valueRemoved;
    bookValueCents += weanedPremiumRemoved;
    return {
      ...lot,
      quantity: lot.quantity - sold,
      valueCents: lot.valueCents - valueRemoved,
      ...(lot.weanedPremiumCents === undefined
        ? {}
        : {
            weanedPremiumCents: lot.weanedPremiumCents - weanedPremiumRemoved,
          }),
    };
  });
  if (remaining !== 0 || !Number.isSafeInteger(bookValueCents)) {
    return {
      state: preAuditState,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, quantity, availableQuantity },
    };
  }

  const requestedHead = numberArg(
    input,
    'head',
    numberArg(input, 'headCount', 0),
  );
  const alreadyRemovedHead = lots.reduce(
    (total, lot) => total + headAlreadyRemovedFromLot(lot),
    0,
  );
  const headAlreadyRemoved = alreadyRemovedHead > 0 || weanedPremiumCents > 0;
  const weanedProduct = weanedPremiumCents > 0;
  const productSpecies = speciesForLivestockProduct(productId);
  const isMatchingCullProduct =
    productSpecies !== null &&
    CULL_PRODUCT_BY_SPECIES[productSpecies] === productId;
  if (
    requestedHead > 0 &&
    alreadyRemovedHead === 0 &&
    !weanedProduct &&
    !isMatchingCullProduct
  ) {
    return {
      state: preAuditState,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        field: 'head',
        reason:
          'live head can only be removed when selling the matching cull product',
        enablingTool: 'manage_livestock action:sell',
        alternativeTool: 'send_to_processing',
      },
    };
  }
  const ignoredHeadArgs = headAlreadyRemoved ? ['head', 'headCount'] : [];
  let headRemoved =
    headAlreadyRemoved || !isMatchingCullProduct
      ? 0
      : Number.isSafeInteger(requestedHead) && requestedHead > 0
        ? Math.min(requestedHead, quantity)
        : inventoryUnit === 'head'
          ? quantity
          : 0;
  const herdIndex =
    headRemoved > 0 && productSpecies !== null
      ? state.livestock.findIndex(
          (herd) =>
            herd.speciesId === productSpecies && herd.head >= headRemoved,
        )
      : -1;
  if (herdIndex < 0) headRemoved = 0;
  if (schedulePickup && headRemoved > 0 && herdIndex >= 0) {
    const herd = state.livestock[herdIndex];
    if (herd !== undefined) {
      const gate = livestockSaleGate(state, {
        herd,
        ordinal: state.clock.yearIndex * 365 + state.clock.day,
        currentTick: state.clock.ticks,
        // A booked pickup removes live head, so the broiler maturity gate
        // applies exactly as it does to a live sale.
      });
      if (!gate.allowed) {
        return {
          state: gate.state,
          code: gate.code,
          data: {
            productId,
            herdId: herd.id,
            head: headRemoved,
            reason: gate.reason,
            enablingTool: gate.enablingTool,
            ...(gate.code === 'STANDSTILL_BLOCK'
              ? { daysRemaining: gate.daysRemaining }
              : {}),
            ...(gate.code === 'QUARANTINE_BLOCK'
              ? { pathogen: gate.pathogen }
              : {}),
            withdrawalTicksRemaining: gate.withdrawalTicksRemaining,
            blockingTreatmentId: gate.blockingTreatmentId,
            blockedIds: gate.blockedIds,
            ...(gate.withdrawalTicksRemaining > 0 &&
            gate.code.includes('WITHDRAWAL')
              ? {
                  withdrawalCause: withdrawalCauseView(
                    herd,
                    gate.withdrawalTicksRemaining,
                    gate.blockingTreatmentId,
                  ),
                }
              : {}),
            ...(gate.evasionFinePosted
              ? { evasionFineCents: gate.evasionFineCents }
              : {}),
          },
        };
      }
      state = gate.state;
    }
  }
  const effectivePickupDay =
    pickupDayArg !== 0 ? requestedPickupOrdinal : state.clock.day + 14;
  const pickupItem = schedulePickup
    ? processorPickupFromSale({
        herdId: state.livestock[herdIndex]?.id ?? productId,
        species: productSpecies ?? productId,
        head: headRemoved > 0 ? headRemoved : quantity,
        amountCents: revenueCents,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        scheduledCount: state.scheduled.length,
        pickupDay: effectivePickupDay,
        ...(headRemoved > 0 && herdIndex >= 0
          ? {
              sourceHerdId: state.livestock[herdIndex]?.id ?? productId,
              headAlreadyRemoved: headRemoved,
            }
          : {}),
      })
    : null;
  let livestock = state.livestock;
  let livestockBookValueCents = 0;
  if (pickupItem !== null && headRemoved > 0 && herdIndex >= 0) {
    const herd = state.livestock[herdIndex];
    if (herd !== undefined) {
      const removal = removeHeadAndValue(herd, headRemoved, {
        status: 'sold',
      });
      livestockBookValueCents = removal.valueRemovedCents;
      livestock =
        removal.herd.head <= 0
          ? state.livestock.filter((_, index) => index !== herdIndex)
          : state.livestock.map((candidate, index) =>
              index === herdIndex
                ? appendHerdMovement(removal.herd, {
                    kind: 'sale',
                    head: headRemoved,
                    yearIndex: state.clock.yearIndex,
                    day: state.clock.day,
                    premisesId: removal.herd.premisesId ?? `PREM-${herd.id}`,
                    note: 'processor pickup for livestock product sale',
                    ...(removal.removedAnimalIds.length === 0
                      ? {}
                      : {
                          animalIds: removal.removedAnimalIds.slice(0, 500),
                        }),
                  })
                : candidate,
            );
    }
  }
  const entries = livestockSaleBookValueEntries(livestockBookValueCents, {
    proceedsCents: revenueCents,
    proceedsAccountId: pickupItem === null ? 'cash' : 'receivables',
    inventoryBookValueCents: bookValueCents,
  });
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Sell livestock product ${productId}${saleChannel ? ` via ${saleChannel}` : ''}`,
    entries,
  );
  return {
    state: recordSaleReputation(
      {
        ...state,
        finance: {
          ...state.finance,
          cashCents:
            pickupItem === null
              ? accountBalanceCents(ledger, 'cash')
              : state.finance.cashCents,
        },
        inventory,
        ledger,
        livestock,
        ...(pickupItem === null
          ? {}
          : { scheduled: [...state.scheduled, pickupItem] }),
      },
      'processor',
      revenueCents,
    ),
    code: 'OK',
    data: {
      productId,
      quantitySold: quantity,
      inventoryUnit,
      priceCentsPerUnit: settledUnitCents,
      priceUnit: product.base_price.unit,
      revenueCents,
      bookValueCents,
      ...(weanedPremiumCents > 0
        ? {
            weanedHeadPremiumCents: weanedPremiumCents,
            navCents: welfareHerds.reduce(
              (total, herd) => total + weanedHerdNavCents(herd),
              0,
            ),
          }
        : {}),
      productQualityMultiplier,
      ...(ignoredCallerArgs.length === 0
        ? {}
        : { ignoredCallerArgs: [...ignoredCallerArgs] }),
      ...(ignoredHeadArgs.length === 0
        ? {}
        : { ignoredArgs: [...ignoredHeadArgs] }),
      ...(honeyBuyerPremiumPct === undefined
        ? {}
        : {
            buyerStandingPremiumPct: honeyBuyerPremiumPct,
            honeyBuyerPriceMultiplier: honeyGate?.priceMultiplier ?? 1,
          }),
      ...(apiaryHoneyGrade === null
        ? {}
        : { honeyGradeMultiplier: gradeMultiplier(apiaryHoneyGrade) }),
      ...(productId === 'eggs'
        ? {
            eggShellQualityMultiplier: shellQualityMultiplier,
            eggHousingPremium: eggHousingPremium,
            ...(eggSourceHerd === undefined
              ? {}
              : { sourceHerdId: eggSourceHerd.id }),
          }
        : {}),
      ...(residueOutcome.tested
        ? {
            residueTested: true,
            lotId:
              testedLot === undefined ? null : traceabilityLotId(testedLot),
            residueTest: {
              passed: residueOutcome.passed,
              reason: residueOutcome.reason,
              results: residueOutcome.results.map((entry) => ({
                lotId: entry.lotId,
                ...entry.result,
              })),
            },
            lotLineage: lots
              .filter((lot) => lot.quantity > 0)
              .map((lot) => ({
                lotId: lot.id,
                sourceLotId:
                  (lot as { readonly processedFromLotId?: string })
                    .processedFromLotId ??
                  lot.seedLotId ??
                  null,
                sourceHerdIds: lotSourceHerdIds(lot, state.inventory),
              })),
          }
        : {}),
      ...(certificationPremiumPct > 0 ? { certificationPremiumPct } : {}),
      ...(certificationOutcome.fraudCaught
        ? { certificationFraudCaught: true }
        : {}),
      ...(certificationOutcome.premiumWithheldReason === null
        ? {}
        : {
            premiumWithheldReason: certificationOutcome.premiumWithheldReason,
            recordsIncompleteApplicationIds:
              certificationOutcome.recordsIncompleteApplicationIds,
            suspendedApplicationIds:
              certificationOutcome.suspendedApplicationIds,
            enablingTool: 'log_certification_record',
          }),
      ...(welfareScore === null ? {} : { welfareScore, welfareMultiplier }),
      ...(milkPricing === undefined
        ? {}
        : {
            milkFatPct: milkPricing.fatPct,
            milkProteinPct: milkPricing.proteinPct,
            milkComponentMultiplier: milkPricing.componentMultiplier,
            milkSccDiscount: milkPricing.sccDiscount,
            milkNetPriceMultiplier:
              milkNetMultiplierApplied ?? milkPricing.netMultiplier,
            milkSpoilageShare: milkSpoilageShareApplied,
            milkGrade: milkPricing.grade,
          }),
      ...(saleChannel.length > 0 ? { channel: saleChannel } : {}),
      ...(tankDumpShareApplied > 0
        ? { tankDumpShare: tankDumpShareApplied }
        : {}),
      ...(pickupItem === null
        ? {}
        : {
            channel: 'processor' as const,
            scheduledId: pickupItem.id,
            pickupDay: effectivePickupDay,
            dueDay: pickupItem.dueDay,
            dueYearIndex: pickupItem.dueYearIndex,
            headRemoved,
          }),
    },
  };
}

/**
 * Provisional herd capacity caps per species (head), the buy-side batch authority;
 * keep aligned with `HERD_HOUSING_CAPS` and the catalog `units` ranges.
 */
export const HERD_CAPACITY_CAPS: Readonly<Record<string, number>> = {
  layer: 1500,
  broiler: 2500,
  beef_cow_calf: 40,
  feedlot: 60,
  sheep: 80,
  swine: 100,
  dairy_cow: 40,
  guardian_dog: WORKING_DOG_CAP,
};

/**
 * Minimum purchase flock size per species, from the catalog `units` range
 * (sheep advertise 8-80, broilers 300-2500, dairy cows 6-40). A sub-minimum flock is rejected
 * before any state or ledger mutation so the advertised minimum is enforced
 * on the buy path; this is the buy-side authority for batch-size contracts.
 */
export const HERD_MIN_CAPACITY_CAPS: Readonly<Record<string, number>> = {
  sheep: 8,
  broiler: 300,
  beef_cow_calf: 6,
  dairy_cow: 6,
};

const PURCHASE_STARTER_RESERVE_DAYS = 3;

// @lat: [[livestock-systems#Livestock systems#Advanced reproduction]]
/** Maps a herd species to its breeding-species tag for gestation. */
export function breedingSpeciesForHerd(
  speciesId: string,
): BreedingSpecies | null {
  switch (speciesId) {
    case 'beef_cow_calf':
    case 'dairy_cow':
      return 'cow';
    case 'sheep':
      return 'ewe';
    case 'swine':
      return 'sow';
    default:
      return null;
  }
}

/** Canonical livestock species id shared by buy, ration and market lookups. */
export function canonicalSpeciesId(value: string): string {
  return normalizeLivestockSpeciesId(value);
}

export const BOUGHT_HERD_QUARANTINE_DAYS = 14;
export const MAX_BOUGHT_HERD_QUARANTINE_DAYS = 90;

export function quarantineHerd(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const herdId = stringArg(input, 'herdId') || stringArg(input, 'herd_id');
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  if (index < 0) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }
  const requested = numberArg(input, 'days', BOUGHT_HERD_QUARANTINE_DAYS);
  if (!Number.isSafeInteger(requested) || requested < 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, days: requested },
    };
  }
  const herd = state.livestock[index];
  if (herd === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }
  const days = Math.min(MAX_BOUGHT_HERD_QUARANTINE_DAYS, requested);
  const ordinal = state.clock.yearIndex * 365 + state.clock.day;
  const quarantineUntilDay = Math.max(
    ordinal + days,
    herd.quarantineUntilDay ?? 0,
  );
  const livestock = [...state.livestock];
  livestock[index] = { ...herd, quarantineUntilDay };
  return {
    state: { ...state, livestock },
    code: 'OK',
    data: {
      herdId,
      days,
      quarantineUntilDay,
      enablingTool: 'manage_livestock action:standstill_status',
    },
  };
}

/**
 * Carries a retired herd's health stamps onto its replacement record, re-keying
 * withdrawal courses; idempotent, so a retry migrates nothing twice.
 */
function migrateRetiredHerdStamps(
  retired: HerdState | undefined,
  replacement: HerdState,
  clock: {
    readonly currentTick: number;
    readonly clockOrdinal: number;
    readonly veterinaryCleared: boolean;
  },
): HerdState {
  if (retired === undefined || retired.id === replacement.id)
    return replacement;
  const outstanding = (retired.treatments ?? []).filter(
    (treatment) =>
      Number.isSafeInteger(treatment.startedTick) &&
      Number.isSafeInteger(treatment.withdrawalTicks) &&
      treatment.startedTick + treatment.withdrawalTicks > clock.currentTick,
  );
  const carried = new Set(
    (replacement.treatments ?? []).map(
      (treatment) =>
        `${treatment.startedTick}:${treatment.withdrawalTicks}:${treatment.product}`,
    ),
  );
  const quarantineUntilDay =
    retired.quarantineUntilDay !== undefined &&
    Number.isSafeInteger(retired.quarantineUntilDay) &&
    (retired.quarantineUntilDay as number) > clock.clockOrdinal
      ? (retired.quarantineUntilDay as number)
      : undefined;
  const alreadyCarried =
    outstanding.every((treatment) =>
      carried.has(
        `${treatment.startedTick}:${treatment.withdrawalTicks}:${treatment.product}`,
      ),
    ) &&
    (clock.veterinaryCleared ||
      retired.disease === undefined ||
      replacement.disease === retired.disease) &&
    (quarantineUntilDay === undefined ||
      replacement.quarantineUntilDay === quarantineUntilDay) &&
    (retired.evasionMarker === undefined ||
      replacement.evasionMarker === retired.evasionMarker) &&
    (retired.materialVectorEpisodeIds === undefined ||
      replacement.materialVectorEpisodeIds ===
        retired.materialVectorEpisodeIds);
  if (alreadyCarried) return replacement;
  // Re-key withdrawal ownership to the replacement id before migrating: the
  // sale gate reads treatments by owning group, so verbatim group ids from a
  // retired herd would be silently skipped at sale time.
  const rekeyed: HerdState = {
    ...retired,
    ...(retired.treatments === undefined
      ? {}
      : {
          treatments: retired.treatments.map((treatment) => {
            const prefix = `TRT-${retired.id}-${treatment.startedTick}`;
            const suffix = treatment.id.startsWith(prefix)
              ? treatment.id.slice(prefix.length)
              : '';
            return {
              ...treatment,
              id: `TRT-${replacement.id}-${treatment.startedTick}${suffix}`,
              groupId: replacement.id,
            };
          }),
        }),
  };
  return migrateHerdHealthStamps(rekeyed, replacement, {
    currentTick: clock.currentTick,
    clockOrdinal: clock.clockOrdinal,
    veterinaryCleared: clock.veterinaryCleared,
  });
}

// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
/** Buys a new herd or adds head to the livestock enterprise, enforcing housing caps. */
export function buyLivestock(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const requestedSpecies =
    stringArg(input, 'speciesId') || stringArg(input, 'species');
  const speciesId = canonicalSpeciesId(requestedSpecies);
  const head = numberArg(input, 'head', numberArg(input, 'headCount', 0));
  const animal = context?.catalog?.animals.animals.find(
    (candidate) => candidate.id === speciesId,
  );
  if (animal === undefined) {
    return { state, code: 'UNKNOWN_SPECIES', data: { speciesId } };
  }
  if (speciesId === 'bees') {
    return {
      state,
      code: 'USE_APIARY_TOOL',
      data: {
        reason: 'use manage_bees establish for colonies',
        enablingTool: 'manage_bees action=establish',
      },
    };
  }
  if (!Number.isSafeInteger(head) || head <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { head } };
  }
  const minHead = HERD_MIN_CAPACITY_CAPS[speciesId] ?? 1;
  if (head < minHead) {
    return {
      state,
      code: 'BATCH_BELOW_MINIMUM',
      data: {
        speciesId,
        head,
        min: minHead,
        reason: 'below minimum flock size',
      },
    };
  }
  // Housing choice: confined (default) or free-range. Range flocks gain a
  // small health bonus but face fox raids; confinement concentrates disease.
  const housingValue = stringArg(input, 'housing');
  const housing: 'confined' | 'range' =
    housingValue === 'range' ? 'range' : 'confined';
  if (
    housingValue !== '' &&
    housingValue !== 'confined' &&
    housingValue !== 'range'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { housing: housingValue, allowed: ['confined', 'range'] },
    };
  }
  const cap = HERD_CAPACITY_CAPS[speciesId] ?? 100;
  const currentHead = state.livestock
    .filter((herd) => herd.speciesId === speciesId)
    .reduce((totalHead, herd) => totalHead + herd.head, 0);
  const requestedHousingId =
    stringArg(input, 'housingId') ||
    state.livestock.find((herd) => herd.speciesId === speciesId)?.housingId ||
    '';
  const housingStruct = state.housings?.find(
    (item) => item.id === requestedHousingId,
  );
  // The species stocking cap is authoritative regardless of housing: a large
  // structure must never let a caller buy an unbounded flock. Check it first
  // and unconditionally, then layer the structure's own headroom on top.
  if (currentHead + head > cap) {
    // A working dog is a bounded, individually advertised resource, not a
    // flock: overrun gets its own code so an agent can distinguish the species
    // limit from a structure's headroom. No ledger or state has been touched.
    const code =
      speciesId === 'guardian_dog'
        ? 'WORKING_DOG_LIMIT_EXCEEDED'
        : 'HOUSING_CAP_EXCEEDED';
    return {
      state,
      code,
      data: { speciesId, cap, currentHead, requested: head },
    };
  }
  if (housingStruct !== undefined) {
    const assigned =
      housingOccupancy(state.housings ?? [], state.livestock).get(
        housingStruct.id,
      ) ?? 0;
    const capacity = checkHousingCapacity(housingStruct, assigned, head);
    if (!capacity.ok) {
      return {
        state,
        code: capacity.code,
        data: {
          housingId: housingStruct.id,
          assigned,
          requested: head,
          capacityHead: housingStruct.capacityHead,
        },
      };
    }
  }
  const breedingSpecies = breedingSpeciesForHerd(speciesId);
  const matureCattleAgeDays = BREEDING_WINDOWS['cow']?.minAgeDays ?? 450;
  const rawDaysBred = numberArg(input, 'daysBred', Number.NaN);
  const daysBred =
    Number.isFinite(rawDaysBred) && rawDaysBred >= 0
      ? Math.floor(rawDaysBred)
      : undefined;
  // A purchased female with a valid `daysBred` is bred stock: seed her breeding
  // status from it so `advanceHerdGestation` can actually run to calving. The
  // species must have a breeding window (a feedlot purchase stays not
  // breedable), and the value is echoed as ignored when it cannot be used.
  const bred = daysBred !== undefined && breedingSpecies !== null;
  const breedingDays = bred && daysBred !== undefined ? daysBred : 0;
  const ignoredPurchaseArgs = [
    'ageDays',
    'daysSinceBirth',
    'adult',
    'bred',
    'sows',
    'counterpartyId',
    'veterinaryCleared',
    'vetCleared',
    'veterinary_cleared',
    ...(bred ? [] : ['daysBred']),
  ].filter((key) => input[key] !== undefined);
  // Swine sow count is a purchase/breeding-role seam, not a caller lever: a
  // sow-role purchase carries the catalog's 0-8 sows band, capped here before
  // any state mutation so `assertLivestock` can guard the same bound.
  const sowHeadForPurchase =
    breedingSpecies === 'sow' ? Math.min(MAX_SOW_HEAD, head) : undefined;
  // Age comes from the purchase contract or a documented engine growth curve,
  // never from the caller; the fallback stays tied to SPECIES_GROWTH_CURVES.
  const catalogPurchaseAge = (animal as { purchase_age_days?: unknown })
    .purchase_age_days;
  const catalogAdult = (animal as { adult?: unknown }).adult === true;
  // A bought pullet starts at point of lay so lay-decline and spent-hen cull are
  // reachable by elapsed time; broilers are day-old stock that must grow through
  // the 63-day grow-out (`daysToMarket` is never purchase age; clock starts at 0).
  const curveMaturityDays =
    speciesId === 'layer'
      ? SPECIES_GROWTH_CURVES[speciesId]?.daysToMarket
      : speciesId === 'broiler'
        ? 0
        : undefined;
  // Feeder cattle are placed only after weaning; the purchase weight and the
  // published wean-age floor derive the starting age, never a caller flag.
  const feedlotPurchaseAgeDays =
    speciesId === 'feedlot'
      ? Math.max(
          WEAN_MIN_AGE_DAYS['feedlot'] ?? 0,
          ageFromWeightDays(speciesId, FEEDLOT_PURCHASE_WEIGHT_KG) ?? 0,
        )
      : undefined;
  const purchaseWeightKg =
    speciesId === 'feedlot' ? FEEDLOT_PURCHASE_WEIGHT_KG : undefined;
  const ageDays =
    Number.isSafeInteger(catalogPurchaseAge) &&
    (catalogPurchaseAge as number) >= 0 &&
    (catalogPurchaseAge as number) <= matureCattleAgeDays
      ? Math.floor(catalogPurchaseAge as number)
      : catalogAdult
        ? matureCattleAgeDays
        : Number.isSafeInteger(curveMaturityDays)
          ? curveMaturityDays
          : Number.isSafeInteger(feedlotPurchaseAgeDays)
            ? feedlotPurchaseAgeDays
            : undefined;
  const lactationDay = purchaseLactationDay({
    speciesId,
    lactating: input['lactating'] === true,
    lactationDay: numberArg(input, 'lactationDay', Number.NaN),
    ...(daysBred === undefined ? {} : { daysBred }),
  });
  const pricePerHead =
    (animal as { purchase_price_cents_per_head?: number })
      .purchase_price_cents_per_head ?? 10000;
  const costCents = pricePerHead * head;
  if (!Number.isSafeInteger(costCents) || costCents <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { costCents } };
  }
  const starterFeedKg =
    Math.round(
      head *
        animal.daily_feed_kg_per_head *
        PURCHASE_STARTER_RESERVE_DAYS *
        100,
    ) / 100;
  const starterWaterL =
    Math.round(
      head *
        animal.daily_water_l_per_head *
        PURCHASE_STARTER_RESERVE_DAYS *
        100,
    ) / 100;
  const starterFeedCostCents = Math.round(
    starterFeedKg * NOMINAL_FEED_VALUE_CENTS_PER_KG,
  );
  const totalCostCents = costCents + starterFeedCostCents;
  if (
    !Number.isFinite(starterFeedKg) ||
    !Number.isFinite(starterWaterL) ||
    !Number.isSafeInteger(starterFeedCostCents) ||
    starterFeedCostCents < 0 ||
    !Number.isSafeInteger(totalCostCents)
  ) {
    return { state, code: 'VALIDATION_ERROR', data: { totalCostCents } };
  }
  if (state.finance.cashCents < totalCostCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: totalCostCents,
        animalCostCents: costCents,
        starterFeedCostCents,
        cashCents: state.finance.cashCents,
      },
    };
  }
  // An optional catalog facility binds the pen to its published design
  // capacity and MMP classification before any cash or ledger mutation.
  const requestedFacilityId = stringArg(input, 'facilityId');
  const facility =
    requestedFacilityId.length > 0
      ? context?.catalog?.animals.manure_facilities.find(
          (candidate) =>
            candidate.id === requestedFacilityId &&
            candidate.species_id === speciesId,
        )
      : undefined;
  if (requestedFacilityId.length > 0 && facility === undefined) {
    return {
      state,
      code: 'UNKNOWN_ID',
      data: { facilityId: requestedFacilityId },
    };
  }
  if (
    facility !== undefined &&
    currentHead + head > facility.design_head_capacity
  ) {
    return {
      state,
      code: 'HOUSING_CAP_EXCEEDED',
      data: {
        speciesId,
        facilityId: facility.id,
        cap: facility.design_head_capacity,
        currentHead,
        requested: head,
      },
    };
  }
  const existingIndex = state.livestock.findIndex(
    (h) => h.speciesId === speciesId,
  );
  if (existingIndex >= 0) {
    ignoredPurchaseArgs.push(
      ...['lactating', 'lactationDay'].filter(
        (key) => input[key] !== undefined,
      ),
      // A restock joins shared herd state: it never rewrites the herd's
      // breeding clock, so a supplied daysBred is echoed instead of applied.
      ...(bred && input['daysBred'] !== undefined ? ['daysBred'] : []),
    );
  }
  // Only a brand-new herd row can carry the purchase's breeding state.
  const breedingApplied = bred && existingIndex < 0;
  // Herd replacement: an optional retired-herd id carries its active health
  // stamps onto the new replacement id. Withdrawals always carry (residue
  // cannot be cleared by paperwork); a veterinary clearance breaks only
  // disease/quarantine. Unknown or cross-species ids fail closed.
  const replacesHerdId = stringArgAny(
    input,
    'replacesHerdId',
    'retiredHerdId',
    'replacedHerdId',
    'replaces_herd_id',
  );
  const explicitlyReplaced =
    replacesHerdId === ''
      ? undefined
      : state.livestock.find((herd) => herd.id === replacesHerdId);
  if (replacesHerdId !== '' && explicitlyReplaced === undefined) {
    return {
      state,
      code: 'UNKNOWN_ID',
      data: { herdId: replacesHerdId, reason: 'replaces herd not found' },
    };
  }
  if (
    explicitlyReplaced !== undefined &&
    explicitlyReplaced.speciesId !== speciesId
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId: replacesHerdId,
        speciesId,
        retiredSpeciesId: explicitlyReplaced.speciesId,
        reason: 'replaces herd species mismatch',
      },
    };
  }
  const retiredHerd =
    explicitlyReplaced ??
    state.livestock.find((herd) => {
      if (herd.speciesId !== speciesId) return false;
      const movements = herd.movements ?? [];
      const lastMovement = movements[movements.length - 1];
      return herd.head <= 0 || lastMovement?.kind === 'death';
    });
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Buy ${head} ${speciesId}`,
    [
      { accountId: 'livestock', direction: 'debit', amountCents: costCents },
      ...(starterFeedCostCents > 0
        ? [
            {
              accountId: 'inventory',
              direction: 'debit' as const,
              amountCents: starterFeedCostCents,
            },
          ]
        : []),
      { accountId: 'cash', direction: 'credit', amountCents: totalCostCents },
    ],
  );
  let livestock: FarmState['livestock'];
  let herdId: string;
  let herdIdHighWater: number | undefined;
  const counterpartyId = 'breeding_stock';
  if (existingIndex >= 0) {
    const existingHerd = state.livestock[existingIndex];
    // Unreachable from tool input: `existingIndex` comes from findIndex over
    // this same array. This guards a broken local invariant only.
    if (existingHerd === undefined)
      throw new TypeError('herd index out of range');
    herdId = existingHerd.id;
    livestock = state.livestock.map((herd, herdIndex) =>
      herdIndex === existingIndex
        ? appendHerdMovement(
            {
              ...herd,
              head: herd.head + head,
              feedReserveKg: (herd.feedReserveKg ?? 0) + starterFeedKg,
              feedReserveValueCents:
                (herd.feedReserveValueCents ?? 0) + starterFeedCostCents,
              waterReserveL: (herd.waterReserveL ?? 0) + starterWaterL,
              ...(sowHeadForPurchase === undefined
                ? {}
                : {
                    sowHead: Math.min(
                      MAX_SOW_HEAD,
                      (herd.sowHead ?? 0) + sowHeadForPurchase,
                    ),
                  }),
              valueCents: (herd.valueCents ?? 0) + costCents,
              ...(purchaseWeightKg === undefined ||
              herd.avgWeightKg !== undefined
                ? {}
                : { avgWeightKg: purchaseWeightKg }),
              premisesId: defaultPremisesId(herd),
            },
            {
              kind: 'purchase',
              head,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              counterpartyId,
              premisesId: defaultPremisesId(herd),
              note: 'livestock purchase',
            },
          )
        : herd,
    );
  } else {
    const allocation = allocateHerdId(state);
    herdId = allocation.id;
    herdIdHighWater = allocation.highWater;
    const newHerd = {
      id: herdId,
      speciesId,
      head,
      ...(sowHeadForPurchase === undefined
        ? {}
        : { sowHead: sowHeadForPurchase }),
      valueCents: costCents,
      feedReserveKg: starterFeedKg,
      feedReserveValueCents: Math.round(
        starterFeedKg * NOMINAL_FEED_VALUE_CENTS_PER_KG,
      ),
      waterReserveL: starterWaterL,
      healthPct: 100,
      productUnits: 0,
      manureKg: 0,
      housing,
      // Working-animal identity and yard siting come from the purchase contract,
      // never the catalog `cycle` or a caller flag. A confined yard is the secured,
      // sheltered siting guardian walks require, with all three flags needed for full deterrence and water at the starter reserve.
      ...(speciesId === 'guardian_dog'
        ? {
            workingAnimal: true,
            yardSiting: {
              secured: housing === 'confined',
              sheltered: housing === 'confined' || housingStruct !== undefined,
              water: starterWaterL > 0,
            },
          }
        : {}),
      ...(purchaseWeightKg === undefined
        ? {}
        : { avgWeightKg: purchaseWeightKg }),
      ...(housingStruct === undefined ? {} : { housingId: housingStruct.id }),
      ...(facility === undefined ? {} : { facilityId: facility.id }),
      ...(ageDays === undefined ? {} : { daysSinceBirth: ageDays }),
      ...(speciesId === 'dairy_cow' && lactationDay > 0
        ? { lactationDay }
        : {}),
      ...(breedingApplied && breedingSpecies !== null
        ? {
            breeding: {
              status: 'bred' as const,
              daysBred: breedingDays,
              species: breedingSpecies,
            },
          }
        : {}),
      premisesId: `PREM-${herdId}`,
    };
    livestock = [
      ...state.livestock,
      appendHerdMovement(newHerd, {
        kind: 'purchase',
        head,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        counterpartyId,
        premisesId: `PREM-${herdId}`,
        note: 'livestock purchase',
      }),
    ];
  }
  // Restocked enterprises inherit the retired herd's stamps on the id the new
  // stock joins (existing herd or fresh replacement id), so a herd swap cannot
  // shed an active quarantine, withdrawal or disease hold. Same-herd restocks
  // are vacuous; the helper's idempotency guard makes retries no-ops.
  const replacementIndex = livestock.findIndex((herd) => herd.id === herdId);
  const replacementHerd = livestock[replacementIndex];
  if (
    retiredHerd !== undefined &&
    replacementHerd !== undefined &&
    replacementHerd.id !== retiredHerd.id
  ) {
    const retiredSource = retiredHerd;
    const migratedTo = replacementHerd;
    livestock = livestock.map((herd, position) =>
      position === replacementIndex
        ? migrateRetiredHerdStamps(retiredSource, migratedTo, {
            currentTick: state.clock.ticks,
            clockOrdinal: state.clock.yearIndex * 365 + state.clock.day,
            veterinaryCleared: false,
          })
        : herd,
    );
  }
  let genetics = state.genetics;
  const { bornYearIndex, bornDay } = purchaseBirthDate(
    state.clock,
    ageDays ?? 0,
  );
  // A purchase-sequence segment keeps ids unique when the same herd is bought
  // again on the same day; the invariant hub now actually rejects duplicates.
  const purchasePrefix = `${herdId}-P${state.clock.yearIndex}-${state.clock.day}-`;
  const purchaseSeq = nextGeneticsRecordSequence(genetics, purchasePrefix);
  // Catalog reference EPDs travel with a purchased animal: production must be
  // able to read genetic merit from the ledger instead of a fixed peak. A dam
  // reference is preferred (purchased females), with any same-species animal as
  // the fallback; the catalog is the sole authority, never a caller argument.
  const speciesReferenceAnimals = (
    context?.catalog?.genetics?.reference_animals ?? []
  ).filter((animal) => animal.species_id === speciesId);
  const purchaseReference =
    speciesReferenceAnimals.find((animal) => animal.role === 'dam') ??
    speciesReferenceAnimals[0];
  // The record keeps EPD values, never catalog identity: a clone at this
  // writer boundary is marked detached so the commit guard accepts the
  // self-contained numbers while a real catalog alias still fails.
  const purchaseEpds =
    purchaseReference === undefined
      ? undefined
      : detachCatalogReferences(purchaseReference.epds, context?.catalog);
  for (let headIndex = 0; headIndex < head; headIndex += 1) {
    genetics = appendGeneticsRecord(genetics, {
      id: `${purchasePrefix}${purchaseSeq}-${headIndex + 1}`,
      herdId,
      speciesId,
      role: 'replacement',
      bornYearIndex,
      bornDay,
      status: 'active',
      ...(purchaseEpds === undefined ? {} : { epds: purchaseEpds }),
    });
  }
  // The forecast row is only meaningful when the purchase actually seeded the
  // breeding clock; an ignored daysBred must not advertise a due date.
  const parturitionItem =
    breedingApplied && daysBred !== undefined && breedingSpecies !== null
      ? (() => {
          const gestationDays =
            BREEDING_WINDOWS[breedingSpecies]?.gestationDays ?? 283;
          const dueOrdinal =
            state.clock.yearIndex * 365 +
            state.clock.day +
            Math.max(1, gestationDays - daysBred);
          return {
            id: `PART-${state.clock.yearIndex}-${state.clock.day}-${herdId}-${state.scheduled.length + 1}`,
            dueDay: ((dueOrdinal - 1) % 365) + 1,
            dueYearIndex: Math.floor((dueOrdinal - 1) / 365),
            kind: 'parturition',
            // Forecast only: real births are driven by `breeding.daysBred`
            // at Night. Resolving this row into a birth would double-count.
            forecastOnly: true as const,
            amountCents: 0,
            productId: speciesId,
            quantity: head,
            unit: 'head',
          };
        })()
      : null;
  const resultingLactationDay =
    livestock.find((herd) => herd.id === herdId)?.lactationDay ?? 0;
  return {
    state: {
      ...state,
      livestock,
      ledger,
      ...(genetics === undefined ? {} : { genetics }),
      ...(parturitionItem === null
        ? {}
        : { scheduled: [...state.scheduled, parturitionItem] }),
      ...(herdIdHighWater === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              herdIdHighWater,
            },
          }),
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: {
      herdId,
      speciesId,
      requestedSpecies,
      head,
      costCents,
      starterFeedKg,
      starterFeedCostCents,
      starterWaterL,
      totalCostCents,
      pricePerHead,
      housing,
      ageDays: ageDays ?? null,
      lactationDay: resultingLactationDay,
      bred: breedingApplied,
      ...(parturitionItem === null
        ? {}
        : {
            parturitionId: parturitionItem.id,
            parturitionDueDay: parturitionItem.dueDay,
          }),
      ...(ignoredPurchaseArgs.length === 0
        ? {}
        : { ignoredArgs: [...ignoredPurchaseArgs] }),
    },
  };
}
