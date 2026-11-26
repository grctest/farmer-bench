/** Livestock acquisition and product-sale handlers (split from registry-livestock for file-size limits). */

import { createId, nextSequenceNumber } from '../../core/ids.ts';
import {
  buyerChannelGate,
  buyerStandingPremiumPct,
  honeyGradeFromHiveState,
} from '../../engine/apiary-quality.ts';
import { derivedApiaryBuyerStanding } from '../../engine/bees.ts';
import { calibratedPeakYieldKg } from '../../engine/calibrated-livestock.ts';
import {
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  deriveMilkComponents,
  milkAndBlock,
  milkComponentPricing,
  milkGrade,
  milkSettlementValueCents,
  milkSpoilageShare,
  purchaseLactationDay,
  TANK_TEMP_SAFE_MAX_C,
  tankDumpShare,
} from '../../engine/dairy-operations.ts';
import { traceabilityLotId } from '../../engine/food-safety.ts';
import {
  checkHousingCapacity,
  housingOccupancy,
} from '../../engine/housing.ts';
import {
  accountBalanceCents,
  type LedgerEntry,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import {
  BREEDING_WINDOWS,
  type BreedingSpecies,
} from '../../engine/livestock-breeding.ts';
import {
  appendGeneticsRecord,
  purchaseBirthDate,
} from '../../engine/livestock-cohorts.ts';
import {
  weanedCalfProductId,
  weanedHeadPremiumCents,
} from '../../engine/livestock-growth.ts';
import { checkLivestockSaleAllowed } from '../../engine/livestock-health.ts';
import {
  appendHerdMovement,
  defaultPremisesId,
} from '../../engine/livestock-movements.ts';
import { processorPickupFromSale } from '../../engine/livestock-processing.ts';
import { NOMINAL_FEED_VALUE_CENTS_PER_KG } from '../../engine/livestock-reserves.ts';
import {
  livestockResidueTest,
  livestockSaleGate,
  lotFoodSafetyBlock,
} from '../../engine/livestock-sale-gate.ts';
import {
  headAlreadyRemovedFromLot,
  removeHeadAndValue,
  weanedHerdNavCents,
} from '../../engine/livestock-value.ts';
import {
  herdWelfare,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import { recordSaleReputation } from '../../engine/reputation.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { honeyTradeBlocked } from './registry-apiary-harvest.ts';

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
      return 'swine';
    case 'beef-calf':
    case 'cull-cow':
      return 'beef_cow_calf';
    case 'graded-carcass':
      return 'feedlot';
    case 'meat-chicken':
      return 'broiler';
    case 'weaned_calf':
      return 'beef_cow_calf';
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
    case 'weaned_calf':
      return ['beef_cow_calf', 'dairy_cow'];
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

/** Live head is already written off at weaning; these lots never remove head again. */
export const WEANED_LIVESTOCK_PRODUCTS: ReadonlySet<string> = new Set([
  'weaned_calf',
  'weaned_lamb',
  'weaned_piglet',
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
]);

/**
 * Worst honey grade multiplier derived from persisted hive-health/care state.
 * A caller-declared `honeyGrade` label is never trusted: it may only lower the
 * state-derived grade (a conservative declaration), never upgrade it.
 */
function honeyQualityMultiplier(state: FarmState): number | null {
  const multipliers = state.apiary.flatMap((entry) => {
    const stateGrade = honeyGradeFromHiveState({
      honeyMoisturePct: entry.honeyMoisturePct,
      honeyFloralPurityPct: entry.honeyFloralPurityPct,
      chemicalResidueViolation: entry.colony.chemicalResidueViolation,
      smokeTaintPct: entry.smokeTaintPct,
      healthPct: entry.colony.healthPct,
    }).grade;
    const declared = entry.honeyGrade;
    const grade =
      declared !== undefined &&
      gradeMultiplier(declared) <= gradeMultiplier(stateGrade)
        ? declared
        : stateGrade;
    return [gradeMultiplier(grade)];
  });
  return multipliers.length === 0 ? null : Math.min(...multipliers);
}

/** Egg grade multiplier from the active laying flock's shell quality. */
export function eggShellQualityMultiplier(state: FarmState): number {
  const flocks = state.livestock.flatMap((herd) =>
    (herd.poultryCycle?.batches ?? [])
      .filter((batch) => batch.phase === 'laying' && batch.birdCount > 0)
      .map((batch) => ({
        birds: batch.birdCount,
        shell: batch.shellQualityPct ?? 96,
      })),
  );
  if (flocks.length === 0) return 1;
  const birds = flocks.reduce((sum, flock) => sum + flock.birds, 0);
  const average =
    birds > 0
      ? flocks.reduce((sum, flock) => sum + flock.shell * flock.birds, 0) /
        birds
      : 96;
  return Math.max(0.5, Math.min(1, average / 100));
}

/** Structural gate readout for every product outlet, before any penalty posts. */
function livestockProductGateBlock(
  state: FarmState,
  productId: string,
  species: readonly string[],
  herds: readonly HerdState[],
): ToolInvocationResult | null {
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
        enablingTool: gate.enablingTool,
        ...(gate.code === 'STANDSTILL_BLOCK'
          ? { daysRemaining: gate.daysRemaining }
          : {}),
        ...(gate.code === 'QUARANTINE_BLOCK'
          ? { pathogen: gate.pathogen }
          : {}),
        withdrawalTicksRemaining: gate.withdrawalTicksRemaining,
        blockedIds: gate.blockedIds,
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
  const ignoredCallerArgs: string[] = [];
  for (const key of [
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
  ]) {
    if (input[key] !== undefined) ignoredCallerArgs.push(key);
  }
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
  if (product.id === 'honey_extracted') {
    const honeyBlock = honeyTradeBlocked(state, product.id);
    if (honeyBlock !== null) return honeyBlock;
  }
  const channel = stringArg(input, 'channel');
  const schedulePickup =
    input['schedulePickup'] === true || channel === 'processor';
  const pickupDayArg = numberArg(input, 'pickupDay', 0);
  if (
    schedulePickup &&
    (!Number.isSafeInteger(pickupDayArg) ||
      (pickupDayArg !== 0 && pickupDayArg < state.clock.day))
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { pickupDay: pickupDayArg, earliestDay: state.clock.day },
    };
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
  const availableQuantity = lots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  // Product quality is state-owned: honey grade rides the apiary colonies and
  // other product lots (lamb, wool, spent hens, eggs) carry their settled
  // grade. The multiplier reaches cash rather than only the observation.
  const apiaryHoneyMultiplier =
    productId === 'honey_extracted' ? honeyQualityMultiplier(state) : null;
  const shellQualityMultiplier =
    productId === 'eggs' ? eggShellQualityMultiplier(state) : 1;
  const lotQualityMultiplier = lots.reduce(
    (minimum, lot) =>
      Math.min(
        minimum,
        gradeMultiplier(
          typeof (lot as { grade?: unknown }).grade === 'string'
            ? ((lot as { grade?: string }).grade as string)
            : typeof (lot as { qualityGrade?: unknown }).qualityGrade ===
                'string'
              ? ((lot as { qualityGrade?: string }).qualityGrade as string)
              : null,
        ),
      ),
    1,
  );
  const productQualityMultiplier = Math.max(
    0.25,
    Math.min(
      1.5,
      (apiaryHoneyMultiplier ?? 1) *
        lotQualityMultiplier *
        shellQualityMultiplier,
    ),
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
  const productSpeciesIds = speciesIdsForLivestockProduct(productId);
  const welfareHerds = state.livestock.filter((herd) =>
    productSpeciesIds.includes(herd.speciesId),
  );
  const gateBlock = livestockProductGateBlock(
    state,
    productId,
    productSpeciesIds,
    welfareHerds,
  );
  if (gateBlock !== null) return gateBlock;
  // Sale-side residue and foreign-matter testing. Treated animals/eggs remain
  // sellable; a seeded buyer test may reject the lot, fine the farm and
  // record a violation. Egg/milk withdrawal already blocks production.
  const testedLot = lots[0];
  const residueTest = livestockResidueTest({
    state,
    productId,
    lots,
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
  });
  if (residueTest.tested && !residueTest.passed) {
    const prior = state.extendedSystems?.marketSalePaths;
    const buyerStanding =
      prior?.counterpartyStanding?.['livestock_buyer'] ?? 70;
    const rejected = recordViolation(state, { kind: 'residue_test' });
    const fineCents = Number.isSafeInteger(residueTest.fineCents)
      ? Math.max(0, residueTest.fineCents)
      : 0;
    const fined =
      fineCents > 0 && rejected.finance.cashCents >= fineCents
        ? postLedgerEntry(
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
          )
        : null;
    const finedState =
      fined === null
        ? rejected
        : {
            ...rejected,
            ledger: fined,
            finance: {
              ...rejected.finance,
              cashCents: accountBalanceCents(fined, 'cash'),
            },
          };
    return {
      state: {
        ...finedState,
        extendedSystems: {
          ...finedState.extendedSystems,
          marketSalePaths: {
            contracts: prior?.contracts ?? 0,
            ...prior,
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
        reason: residueTest.reason,
        riskPct: residueTest.riskPct,
        fineCents,
        finePosted: fined !== null,
        lotId: testedLot === undefined ? null : traceabilityLotId(testedLot),
        buyerStanding: Math.max(0, buyerStanding - 10),
      },
    };
  }
  const certificationDefinitions: readonly CertificationDefinition[] =
    context?.catalog?.certifications.certifications ?? [];
  const certificationOutcome = resolveCertificationSale({
    state,
    definitions: certificationDefinitions,
    cropId: productId,
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    clock: state.clock,
    recordViolation,
  });
  state = certificationOutcome.state;
  const certificationPremiumPct = certificationOutcome.premiumPct;
  // Unified milking gate: withdrawal-active or high-SCC milk cannot be sold
  // (identical thresholds to collect: withdrawal WITHDRAWAL_BLOCKED, SCC>400
  // dump, warm-tank cooler block). The cold chain is derived only from the
  // persisted bulk-tank state the tick maintains; a caller-supplied tankTempC
  // is reported in ignoredCallerArgs and can never downgrade a warm load.
  const milkHeadTotal = welfareHerds.reduce(
    (total, herd) => total + Math.max(1, herd.head),
    0,
  );
  const milkTankTempC =
    welfareHerds.length === 0
      ? 3
      : welfareHerds.reduce(
          (total, herd) =>
            total + (herd.tankTempC ?? 3) * Math.max(1, herd.head),
          0,
        ) / milkHeadTotal;
  if (productId === 'milk' && welfareHerds.length > 0) {
    const totalHead = milkHeadTotal;
    const average = (pick: (herd: (typeof welfareHerds)[number]) => number) =>
      welfareHerds.reduce(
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
    const block = milkAndBlock(
      {
        id: 'milk-sale',
        daysInMilk: average((herd) => herd.lactationDay ?? 0),
        peakYieldKg: calibratedPeakYieldKg(),
        somaticCellCount: average((herd) => herd.scc ?? 100),
        mastitisCases: average((herd) => herd.mastitis ?? 0),
      },
      {
        withdrawalActive,
        tankTempC: Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C),
        sccLimit: 400,
      },
    );
    if (block.saleBlocked) {
      return {
        state,
        code:
          block.blockReason === 'WITHDRAWAL'
            ? 'WITHDRAWAL_BLOCKED'
            : block.blockReason === 'SCC'
              ? 'SCC_DUMPED'
              : 'COOLER_FAILURE',
        data: {
          productId,
          blockReason: block.blockReason,
          ...(block.blockReason === 'SCC'
            ? {
                scc: average((herd) => herd.scc ?? 100),
                reason: 'SCC above 400: milk dumped, treat mastitis',
              }
            : {}),
        },
      };
    }
  }
  const welfareScore =
    welfareHerds.length === 0
      ? null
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
        state,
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
        state,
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
  if (productId === 'milk' && welfareHerds.length > 0) {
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
    });
    milkPricing = {
      ...componentsPriced,
      grade: milkGrade({
        fatPct: componentsPriced.fatPct,
        proteinPct: componentsPriced.proteinPct,
        scc: average((herd) => herd.scc ?? 100),
      }).grade,
    };
  }
  const baseRevenueCents = Math.round(
    ((product.base_price.amount_cents * quantity) / unitsPerPriceUnit) *
      (1 + certificationPremiumPct / 100) *
      welfareMultiplier *
      (honeyGate?.priceMultiplier ?? 1) *
      productQualityMultiplier,
  );
  let revenueCents = baseRevenueCents;
  let milkSpoilageShareApplied = 0;
  let tankDumpShareApplied = 0;
  if (milkPricing !== undefined) {
    revenueCents = milkSettlementValueCents(
      baseRevenueCents,
      milkPricing.netMultiplier,
    );
    const dairyHerds = welfareHerds.filter(
      (herd) => herd.speciesId === 'dairy_cow',
    );
    const tankTempC = milkTankTempC;
    const dumpShare = tankDumpShare(tankTempC);
    if (dumpShare >= 1) {
      return {
        state,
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
      state,
      code: 'INVALID_SALE',
      data: { productId, quantity, revenueCents },
    };
  }

  let remaining = quantity;
  // Weaned-head premium is recognised once, from the herd that produced the
  // weaned product; the same authority feeds the sale value and the NAV helper.
  const weanedPremiumCents = welfareHerds.reduce(
    (total, herd) =>
      total +
      (weanedCalfProductId(herd.speciesId) === productId
        ? weanedHeadPremiumCents(
            herd.speciesId,
            Math.min(herd.weanedHead ?? 0, herd.head),
          )
        : 0),
    0,
  );
  let bookValueCents = weanedPremiumCents;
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
    remaining -= sold;
    bookValueCents += valueRemoved;
    return {
      ...lot,
      quantity: lot.quantity - sold,
      valueCents: lot.valueCents - valueRemoved,
    };
  });
  if (remaining !== 0 || !Number.isSafeInteger(bookValueCents)) {
    return {
      state,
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
  const weanedProduct =
    WEANED_LIVESTOCK_PRODUCTS.has(productId) || weanedPremiumCents > 0;
  const ignoredHeadArgs =
    alreadyRemovedHead > 0 || weanedProduct ? ['head', 'headCount'] : [];
  let headRemoved =
    alreadyRemovedHead > 0 || weanedProduct
      ? 0
      : Number.isSafeInteger(requestedHead) && requestedHead > 0
        ? Math.min(requestedHead, quantity)
        : inventoryUnit === 'head'
          ? quantity
          : 0;
  const productSpecies = speciesForLivestockProduct(productId);
  const herdIndex =
    headRemoved > 0 && productSpecies !== null
      ? state.livestock.findIndex(
          (herd) =>
            herd.speciesId === productSpecies && herd.head >= headRemoved,
        )
      : -1;
  if (herdIndex < 0) headRemoved = 0;
  const effectivePickupDay =
    pickupDayArg !== 0 ? pickupDayArg : state.clock.day + 14;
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
  if (pickupItem !== null && headRemoved > 0 && herdIndex >= 0) {
    const herd = state.livestock[herdIndex];
    if (herd !== undefined) {
      const removal = removeHeadAndValue(herd, headRemoved);
      livestock =
        removal.herd.head <= 0
          ? state.livestock.filter((_, index) => index !== herdIndex)
          : state.livestock.map((candidate, index) =>
              index === herdIndex ? removal.herd : candidate,
            );
    }
  }
  const entries: LedgerEntry[] = [
    {
      accountId: pickupItem === null ? 'cash' : 'receivables',
      direction: 'debit',
      amountCents: revenueCents,
    },
  ];
  if (bookValueCents > 0) {
    entries.push({
      accountId: 'inventory',
      direction: 'credit',
      amountCents: bookValueCents,
    });
  }
  if (revenueCents > bookValueCents) {
    entries.push({
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: revenueCents - bookValueCents,
    });
  } else if (bookValueCents > revenueCents) {
    entries.push({
      accountId: 'livestock_sales',
      direction: 'debit',
      amountCents: bookValueCents - revenueCents,
    });
  }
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
      priceCentsPerUnit: product.base_price.amount_cents,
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
      ...(apiaryHoneyMultiplier === null
        ? {}
        : { honeyGradeMultiplier: apiaryHoneyMultiplier }),
      ...(productId === 'eggs'
        ? { eggShellQualityMultiplier: shellQualityMultiplier }
        : {}),
      ...(residueTest.tested
        ? {
            residueTested: true,
            lotId:
              testedLot === undefined ? null : traceabilityLotId(testedLot),
          }
        : {}),
      ...(certificationPremiumPct > 0 ? { certificationPremiumPct } : {}),
      ...(certificationOutcome.fraudCaught
        ? { certificationFraudCaught: true }
        : {}),
      ...(welfareScore === null ? {} : { welfareScore, welfareMultiplier }),
      ...(milkPricing === undefined
        ? {}
        : {
            milkFatPct: milkPricing.fatPct,
            milkProteinPct: milkPricing.proteinPct,
            milkComponentMultiplier: milkPricing.componentMultiplier,
            milkSccDiscount: milkPricing.sccDiscount,
            milkNetPriceMultiplier: milkPricing.netMultiplier,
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

/** Herd capacity caps per species (head; bees handled separately). Provisional. */
export const HERD_CAPACITY_CAPS: Readonly<Record<string, number>> = {
  layer: 1500,
  broiler: 2500,
  beef_cow_calf: 40,
  feedlot: 60,
  sheep: 80,
  swine: 100,
  dairy_cow: 40,
};

const PURCHASE_STARTER_RESERVE_DAYS = 3;

/** Maps a herd species to its breeding-species tag for gestation. */
export function breedingSpeciesForHerd(
  speciesId: string,
): BreedingSpecies | null {
  switch (speciesId) {
    case 'beef_cow_calf':
    case 'feedlot':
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
  const key = value.trim().toLowerCase();
  switch (key) {
    case 'pig':
    case 'hog':
    case 'swine_finish':
    case 'swine':
      return 'swine';
    case 'beef':
    case 'cow':
    case 'beef_cow':
    case 'beef_cow_calf':
      return 'beef_cow_calf';
    case 'dairy':
    case 'dairy_cow':
      return 'dairy_cow';
    case 'layer':
    case 'layers':
    case 'hen':
      return 'layer';
    case 'broiler':
    case 'chicken':
    case 'meat_chicken':
      return 'broiler';
    case 'ewe':
    case 'lamb':
    case 'sheep':
      return 'sheep';
    case 'dog':
      return 'guardian_dog';
    case 'bee':
    case 'bees':
      return 'bees';
    default:
      return value;
  }
}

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
      code: 'VALIDATION_ERROR',
      data: { reason: 'use manage_bees establish for colonies' },
    };
  }
  if (!Number.isSafeInteger(head) || head <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { head } };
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
  } else if (currentHead + head > cap) {
    return {
      state,
      code: 'HOUSING_CAP_EXCEEDED',
      data: { speciesId, cap, currentHead, requested: head },
    };
  }
  const breedingSpecies = breedingSpeciesForHerd(speciesId);
  const matureCattleAgeDays = BREEDING_WINDOWS['cow']?.minAgeDays ?? 450;
  const rawDaysBred = numberArg(input, 'daysBred', Number.NaN);
  const daysBred =
    Number.isFinite(rawDaysBred) && rawDaysBred >= 0
      ? Math.floor(rawDaysBred)
      : undefined;
  const ignoredPurchaseArgs = [
    'ageDays',
    'daysSinceBirth',
    'adult',
    'bred',
    ...(daysBred === undefined ? ['daysBred'] : []),
  ].filter((key) => input[key] !== undefined);
  // Age comes from the purchase contract (or a bounded catalog flag), never
  // from the caller. A purchased animal starts open; a caller `daysBred` only
  // schedules an observable parturition, it never sets a bred status.
  const catalogPurchaseAge = (animal as { purchase_age_days?: unknown })
    .purchase_age_days;
  const catalogAdult = (animal as { adult?: unknown }).adult === true;
  const ageDays =
    Number.isSafeInteger(catalogPurchaseAge) &&
    (catalogPurchaseAge as number) >= 0 &&
    (catalogPurchaseAge as number) <= matureCattleAgeDays
      ? Math.floor(catalogPurchaseAge as number)
      : catalogAdult
        ? matureCattleAgeDays
        : undefined;
  const bred = false;
  const breedingDays = 0;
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
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: costCents, cashCents: state.finance.cashCents },
    };
  }
  const existingIndex = state.livestock.findIndex(
    (h) => h.speciesId === speciesId,
  );
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Buy ${head} ${speciesId}`,
    [
      { accountId: 'livestock', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  let livestock: FarmState['livestock'];
  let herdId: string;
  const counterpartyId = stringArg(input, 'counterpartyId') || 'breeding_stock';
  if (existingIndex >= 0) {
    const existingHerd = state.livestock[existingIndex];
    if (existingHerd === undefined)
      throw new TypeError('herd index out of range');
    herdId = existingHerd.id;
    livestock = state.livestock.map((herd, herdIndex) =>
      herdIndex === existingIndex
        ? appendHerdMovement(
            {
              ...herd,
              head: herd.head + head,
              valueCents: (herd.valueCents ?? 0) + costCents,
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
    herdId = createId('herd', nextSequenceNumber('herd', state.livestock));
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
    const newHerd = {
      id: herdId,
      speciesId,
      head,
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
      ...(housingStruct === undefined ? {} : { housingId: housingStruct.id }),
      ...(ageDays === undefined ? {} : { daysSinceBirth: ageDays }),
      ...(speciesId === 'dairy_cow' && lactationDay > 0
        ? { lactationDay }
        : {}),
      ...(bred && breedingSpecies !== null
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
  let genetics = state.genetics;
  const { bornYearIndex, bornDay } = purchaseBirthDate(
    state.clock,
    ageDays ?? 0,
  );
  for (let headIndex = 0; headIndex < head; headIndex += 1) {
    genetics = appendGeneticsRecord(genetics, {
      id: `${herdId}-P${state.clock.yearIndex}-${state.clock.day}-${headIndex + 1}`,
      herdId,
      speciesId,
      role: 'replacement',
      bornYearIndex,
      bornDay,
      status: 'active',
    });
  }
  const parturitionItem =
    daysBred !== undefined && breedingSpecies !== null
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
            amountCents: 0,
            productId: speciesId,
            quantity: head,
            unit: 'head',
          };
        })()
      : null;
  return {
    state: {
      ...state,
      livestock,
      ledger,
      ...(genetics === undefined ? {} : { genetics }),
      ...(parturitionItem === null
        ? {}
        : { scheduled: [...state.scheduled, parturitionItem] }),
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
      pricePerHead,
      housing,
      ageDays: ageDays ?? null,
      lactationDay,
      bred,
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
