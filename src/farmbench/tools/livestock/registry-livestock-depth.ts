/** Livestock depth actions split from registry-livestock for file-size limits. */

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { CULL_PRODUCT_BY_SPECIES } from '../../engine/animal-enterprises.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { DEFAULT_CULL_WEIGHT_KG } from '../../engine/livestock-breeding.ts';
import { geneticsStatusForHerd } from '../../engine/livestock-cohorts.ts';
import {
  type BreedingCandidate,
  DEFAULT_REPLACEMENT_RATES,
  DEFAULT_SELECTION_GOALS,
  geneticsBookValueAdjustment,
  ledgerBreedingCandidates,
  pedigreeInbreedingPct,
  replacementTargetForHerd,
  type SelectionGoal,
  selectMatings,
} from '../../engine/livestock-genetics.ts';
import {
  ageFromWeightDays,
  feedConversionAtWeight,
  speciesStageReport,
} from '../../engine/livestock-growth.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import {
  applyLateSaleDiscountCents,
  auctionBidsForState,
  auctionFeeSchedule,
  auctionSale,
  beefCarcassGradeForHerd,
  calfCullGrade,
  DEFAULT_PROCESSOR_ID,
  meatChickenGrade,
  processorBookedHead,
  processorCapacityForState,
  processorCapacityGate,
  processorDeliveryAcceptance,
  processorDeliverySlots,
  processorTransportSettlement,
  processorWeightBounds,
  sheepCarcassGradeForHerd,
  swineCarcassGradeForHerd,
  TRANSPORT_HOURS_TO_PROCESSOR,
  withProcessorSlotBooking,
} from '../../engine/livestock-processing.ts';
import {
  conditionScoreFromHealth,
  reserveQualityReport,
} from '../../engine/livestock-reserves.ts';
import {
  livestockResidueTest,
  livestockSaleGate,
  lotFoodSafetyBlock,
} from '../../engine/livestock-sale-gate.ts';
import {
  livestockSaleBookValueEntries,
  processedLotProvenance,
  removeHeadAndValue,
} from '../../engine/livestock-value.ts';
import {
  farmMeetsWelfareStandard,
  herdWelfare,
  recordWelfareViolation,
  transportWelfare,
  WELFARE_MINIMUM_STANDARD,
  welfareIndex,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import { withdrawalCauseView } from '../../engine/observe-views.ts';
import type { GeneticsRecordState } from '../../engine/state/advanced-systems-state.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import { waterSystemStatus } from '../../engine/water-operations.ts';
import { dailyWeather } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

declare module '../../engine/state/types.ts' {
  interface ExtendedSystemsState {
    readonly processorDeliveryUsage?: Readonly<Record<string, number>>;
  }
}

const AUCTION_SHRINK_PCT = 2.5;
const AUCTION_RESERVE_FRACTION = 0.85;

/** Key for persisted processor slot usage on a calendar day. */
function processorUsageKey(state: FarmState): string {
  return `${state.clock.yearIndex}-${state.clock.day}`;
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock sales and processing]]
/** Reports processor slot queue without requiring a herd id. */
export function manageProcessorQueue(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const capacity = processorCapacityForState(state);
  const dailyCapacityHead = capacity.dailyCapacityHead;
  const used = capacity.usedToday;
  const slotCheck = processorCapacityGate({
    requestedHead: 1,
    dailyCapacityHead: capacity.dailyCapacityHead,
    usedToday: used,
  });
  const ignoredArgs = ['dailyCapacityHead', 'usedToday'].filter(
    (key) => input[key] !== undefined,
  );
  const plan = processorDeliverySlots({
    entries: state.livestock.map((candidate) => ({
      id: candidate.id,
      speciesId: candidate.speciesId,
      head: candidate.head,
      readyDay: state.clock.day,
      welfareScore: herdWelfare(state, candidate).score,
    })),
    day: state.clock.day,
    dailyCapacityHead: Math.max(0, dailyCapacityHead - used),
    horizonDays: numberArg(input, 'horizonDays', 7),
  });
  return {
    state,
    code: 'OK',
    data: {
      ...plan,
      dailyCapacityHead,
      usedToday: used,
      remainingToday: slotCheck.remainingHead,
      capacityBasis: capacity.basis,
      ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
    },
  };
}

/** Book value per head from the catalog meat price, live weight and dressing share. */
function auctionBookValueCentsPerHead(
  herd: HerdState,
  context: ToolInvocationContext | undefined,
  records: readonly GeneticsRecordState[] = [],
): number {
  const fallback = Math.max(
    1,
    Math.round(herd.valueCents / Math.max(1, herd.head)),
  );
  const productId = CULL_PRODUCT_BY_SPECIES[herd.speciesId];
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  const weightLb =
    (herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 80) *
    2.20462;
  const pricePerLb =
    product === undefined
      ? 0
      : product.base_price.amount_cents /
        (product.base_price.unit === 'dozen' ? 12 : 1);
  const rawValue = Math.round(pricePerLb * weightLb * 0.74);
  const base =
    product !== undefined && Number.isSafeInteger(rawValue) && rawValue > 0
      ? rawValue
      : fallback;
  const adjustment = geneticsBookValueAdjustment(
    records,
    context?.catalog?.genetics,
    herd.speciesId,
  );
  const condition = Number.isFinite(herd.conditionScore)
    ? Math.max(1, Math.min(5, herd.conditionScore as number))
    : 3;
  const conditionFactor = 0.85 + ((condition - 1) / 4) * 0.3;
  return Math.max(
    1,
    Math.round(
      base *
        conditionFactor *
        (1 + adjustment.premiumPct / 100 - adjustment.discountPct / 100),
    ),
  );
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]
// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
/** Handles growth, reserves, genetics, auction and processor-delivery actions. */
export function manageLivestockDepth(
  state: FarmState,
  args: unknown,
  herd: HerdState,
  index: number,
  context?: ToolInvocationContext,
): ToolInvocationResult | null {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const herdId = herd.id;
  if (action === 'growth_curve' || action === 'age_class') {
    const ageDays =
      herd.daysSinceBirth ??
      ageFromWeightDays(herd.speciesId, herd.avgWeightKg ?? 0) ??
      0;
    const report = speciesStageReport(
      herd.speciesId,
      ageDays,
      herd.avgWeightKg ?? 0,
    );
    return {
      state,
      code: 'OK',
      data: { herdId, speciesId: herd.speciesId, ageDays, ...report },
    };
  }

  if (action === 'reserves') {
    const animal = context?.catalog?.animals.animals.find(
      (candidate) => candidate.id === herd.speciesId,
    );
    let tMinC = numberArg(input, 'tMinC', 10);
    if (input['tMinC'] === undefined) {
      try {
        tMinC = dailyWeather(
          typeof context?.seed === 'string' ? context.seed : 'farmbench',
          state.clock.day,
        ).tMinC;
      } catch {
        tMinC = 10;
      }
    }
    const seed =
      typeof context?.seed === 'string'
        ? context.seed
        : (state.runConfig?.weatherSeed ?? 'farmbench');
    const heatedWater = waterSystemStatus(
      state,
      herd,
      seed,
      state.clock.day,
    ).heaterEffective;
    const report = reserveQualityReport({
      feedReserveKg: herd.feedReserveKg ?? 0,
      feedReserveValueCents: herd.feedReserveValueCents ?? 0,
      waterReserveL: herd.waterReserveL ?? 0,
      tMinC,
      heatedWater,
      dailyFeedKg: animal?.daily_feed_kg_per_head ?? 0,
      dailyWaterL: animal?.daily_water_l_per_head ?? 0,
      head: herd.head,
    });
    return {
      state,
      code: 'OK',
      data: {
        herdId,
        tMinC,
        heatedWater,
        ...report,
        ...(input['heatedWater'] === undefined
          ? {}
          : { ignoredArgs: ['heatedWater'] }),
      },
    };
  }

  if (action === 'genetics' || action === 'mating_plan') {
    const goal = DEFAULT_SELECTION_GOALS[herd.speciesId] ?? {
      traitWeights: { weaning_weight: 0.5, calving_ease: 0.5 },
    };
    const recommendations = matingRecommendations(
      state,
      herd,
      input,
      goal,
      context,
    );
    if (recommendations.length === 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'genetics requires sire and dam candidates' },
      };
    }
    return {
      state,
      code: 'OK',
      data: { herdId, speciesId: herd.speciesId, goal, recommendations },
    };
  }

  if (action === 'auction') {
    const headCount = numberArg(
      input,
      'headCount',
      numberArg(input, 'head', 0),
    );
    if (!Number.isSafeInteger(headCount) || headCount <= 0) {
      return { state, code: 'VALIDATION_ERROR', data: { headCount } };
    }
    if (headCount > herd.head) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { herdId, headCount, available: herd.head },
      };
    }
    const gate = livestockSaleGate(state, {
      herd,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
      allowImmatureLiveSale: true,
    });
    if (!gate.allowed) {
      return {
        state: gate.state,
        code: gate.code,
        data: {
          herdId,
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
        },
      };
    }
    const cullProductId = CULL_PRODUCT_BY_SPECIES[herd.speciesId];
    const lotHold = lotFoodSafetyBlock(
      state.inventory.filter((lot) => lot.productId === cullProductId),
    );
    if (lotHold !== null) {
      return {
        state,
        code: lotHold.code,
        data: {
          herdId,
          ...lotHold,
          enablingTool: 'manage_livestock action:inspect',
        },
      };
    }
    const welfare = herdWelfare(state, herd);
    const geneticsRecords = state.genetics?.records ?? [];
    const geneticsAdjustment = geneticsBookValueAdjustment(
      geneticsRecords,
      context?.catalog?.genetics,
      herd.speciesId,
    );
    const baseCentsPerHead = auctionBookValueCentsPerHead(
      herd,
      context,
      geneticsRecords,
    );
    const transportCondition =
      stringArgAny(input, 'transport', 'transportCondition') || 'standard';
    if (
      transportCondition !== 'standard' &&
      transportCondition !== 'careful' &&
      transportCondition !== 'poor'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { transportCondition, allowed: ['careful', 'standard', 'poor'] },
      };
    }
    const transportHours = numberArg(
      input,
      'transportHours',
      numberArg(input, 'hours', 4),
    );
    const transport = transportWelfare({
      condition: transportCondition,
      hours: transportHours,
      head: headCount,
      welfareScore: welfare.score,
    });
    const seed = typeof context?.seed === 'string' ? context.seed : 'farmbench';
    const draws = [0, 1, 2].map((index) =>
      uniform(
        seed,
        'livestock',
        state.clock.day,
        rngPhaseCoordinate(
          state.clock.yearIndex,
          state.clock.phase,
          'auction',
          herd.id,
        ),
        index,
      ),
    );
    // Ring fees: repeat sellers (a settled sale on the movement record)
    // earn the loyalty commission; yardage prices handling per head.
    const feeSchedule = auctionFeeSchedule({
      head: headCount,
      repeatSeller: (herd.movements ?? []).some(
        (movement) =>
          movement.kind === 'sale' || movement.kind === 'processing',
      ),
      premiumChannel: input['premiumChannel'] === true,
    });
    const auctionIgnoredArgs = [
      'bidSpreadFraction',
      'reserveCentsPerHead',
      'commissionBps',
      'yardageCentsPerHead',
      'shrinkPct',
    ].filter((key) => input[key] !== undefined);
    // Sheep lots settle through the sheep-specific carcass grade, not the
    // generic ladder: a lame ewe grades below a prime animal at the ring.
    const sheepAuctionGrade =
      herd.speciesId === 'sheep' ? sheepCarcassGradeForHerd(herd) : null;
    const gradedAuctionBaseCentsPerHead =
      sheepAuctionGrade === null
        ? baseCentsPerHead
        : Math.round(baseCentsPerHead * gradeMultiplier(sheepAuctionGrade));
    const welfareMultiplier = welfarePremiumMultiplier(welfare.score);
    const welfareAdjustedAuctionBaseCentsPerHead = Math.round(
      gradedAuctionBaseCentsPerHead * welfareMultiplier,
    );
    const auctionLadder = auctionBidsForState(gate.state, {
      head: headCount,
      priceCentsPerHead: welfareAdjustedAuctionBaseCentsPerHead,
      seedDraws: draws,
    });
    const spreadFraction = auctionLadder.spreadFraction;
    const reserveCentsPerHead = Math.round(
      welfareAdjustedAuctionBaseCentsPerHead * AUCTION_RESERVE_FRACTION,
    );
    const result = auctionSale({
      head: headCount,
      bids: auctionLadder.bids,
      reserveCentsPerHead,
      commissionBps: feeSchedule.commissionBps,
      yardageCentsPerHead: feeSchedule.yardageCentsPerHead,
      shrinkPct: AUCTION_SHRINK_PCT,
      transportPayoutMultiplier: transport.payoutMultiplier,
    });
    if (!result.sold) {
      return {
        state,
        code: 'AUCTION_UNSOLD',
        data: result,
      };
    }
    const livestock = [...state.livestock];
    const removal = removeHeadAndValue(herd, headCount, { status: 'sold' });
    if (removal.herd.head <= 0) {
      livestock.splice(index, 1);
    } else {
      const remainingHerd = removal.herd;
      livestock[index] = appendHerdMovement(remainingHerd, {
        kind: 'sale',
        head: headCount,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        ...(result.buyerId === null ? {} : { counterpartyId: result.buyerId }),
        premisesId: remainingHerd.premisesId ?? `PREM-${herd.id}`,
        note: 'auction sale',
        ...(removal.removedAnimalIds.length === 0
          ? {}
          : { animalIds: removal.removedAnimalIds.slice(0, 500) }),
      });
    }
    const saleEntries = livestockSaleBookValueEntries(
      removal.valueRemovedCents,
      { proceedsCents: result.netCents, proceedsAccountId: 'cash' },
    );
    const ledger =
      saleEntries.length === 0
        ? gate.state.ledger
        : postLedgerEntry(
            gate.state.ledger,
            gate.state.clock,
            `Auction ${herd.speciesId} x${headCount}`,
            saleEntries,
          );
    return {
      state: {
        ...gate.state,
        ledger,
        finance: {
          ...gate.state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        livestock,
      },
      code: 'OK',
      data: {
        herdId,
        ...result,
        valueRemovedCents: removal.valueRemovedCents,
        geneticsPremiumPct: geneticsAdjustment.premiumPct,
        geneticsDiscountPct: geneticsAdjustment.discountPct,
        transportScore: transport.transportScore,
        appliedBidSpreadFraction: spreadFraction,
        ...(sheepAuctionGrade === null
          ? {}
          : {
              carcassGrade: sheepAuctionGrade,
              gradeMultiplier: gradeMultiplier(sheepAuctionGrade),
            }),
        feeSchedule,
        appliedFees: {
          commissionCents: result.commissionCents,
          shrinkCents: result.shrinkCents,
          yardageCents: feeSchedule.yardageCentsPerHead * headCount,
        },
        ...(auctionIgnoredArgs.length === 0
          ? {}
          : { ignoredArgs: auctionIgnoredArgs }),
        welfareScore: welfare.score,
        welfareMultiplier,
      },
    };
  }

  if (action === 'processor_delivery') {
    const headCount = numberArg(
      input,
      'headCount',
      numberArg(input, 'head', 0),
    );
    if (!Number.isSafeInteger(headCount) || headCount <= 0) {
      return { state, code: 'VALIDATION_ERROR', data: { headCount } };
    }
    if (headCount > herd.head) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { herdId, headCount, available: herd.head },
      };
    }
    const gate = livestockSaleGate(state, {
      herd,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
    });
    if (!gate.allowed) {
      return {
        state: gate.state,
        code: gate.code,
        data: {
          herdId,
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
        },
      };
    }
    const deliveryProductId = CULL_PRODUCT_BY_SPECIES[herd.speciesId];
    const deliveryLotHold = lotFoodSafetyBlock(
      state.inventory.filter((lot) => lot.productId === deliveryProductId),
    );
    if (deliveryLotHold !== null) {
      return {
        state,
        code: deliveryLotHold.code,
        data: {
          herdId,
          ...deliveryLotHold,
          enablingTool: 'manage_livestock action:inspect',
        },
      };
    }
    const deliveryResidue = livestockResidueTest({
      state,
      productId: deliveryProductId ?? herd.speciesId,
      lots: state.inventory.filter(
        (lot) => lot.productId === deliveryProductId,
      ),
      seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    });
    if (deliveryResidue.tested && !deliveryResidue.passed) {
      return {
        state,
        code: 'RESIDUE_REJECTED',
        data: {
          herdId,
          productId: deliveryProductId ?? herd.speciesId,
          reason: deliveryResidue.reason,
          riskPct: deliveryResidue.riskPct,
          fineCents: 0,
          enablingTool: 'manage_livestock action:standstill_status',
        },
      };
    }
    const welfare = herdWelfare(gate.state, herd);
    // One canonical welfare floor gates the processor path: the derived index
    // for this herd plus the farm-wide standard, both from livestock-welfare.
    const welfareReport = welfareIndex(state, herd);
    const farmCompliant = farmMeetsWelfareStandard(state);
    if (welfareReport.score < WELFARE_MINIMUM_STANDARD) {
      return {
        state,
        code: 'DELIVERY_REJECTED',
        data: {
          herdId,
          reason: 'herd below the canonical welfare minimum standard',
          welfareScore: welfareReport.score,
          minimumScore: WELFARE_MINIMUM_STANDARD,
          meetsMinimumStandard: welfareReport.meetsMinimumStandard,
          farmMeetsWelfareStandard: farmCompliant,
        },
      };
    }
    const goalWeight = herd.avgWeightKg ?? 0;
    const animalSpec = context?.catalog?.animals.animals.find(
      (candidate) => candidate.id === herd.speciesId,
    ) as
      | {
          readonly weight_kg?: number;
          readonly min_weight_kg?: number;
          readonly max_weight_kg?: number;
        }
      | undefined;
    const weightBounds = processorWeightBounds(animalSpec, goalWeight);
    // State-derived carcass grade shared with the other outlets; caller
    // grade and weight arguments are reported as ignored below.
    const conditionForGrade =
      herd.conditionScore ?? conditionScoreFromHealth(herd.healthPct ?? 100);
    const deliveryGrade =
      herd.speciesId === 'feedlot'
        ? beefCarcassGradeForHerd(herd)
        : herd.speciesId === 'broiler'
          ? meatChickenGrade({
              avgWeightKg: goalWeight,
              healthPct: herd.healthPct ?? 100,
              welfareScore: welfare.score,
              diseaseActive: herd.disease !== undefined,
              quarantined: herd.disease?.quarantined === true,
              feedConversionRatio: feedConversionAtWeight(
                herd.speciesId,
                goalWeight,
              ),
            })
          : herd.speciesId === 'swine'
            ? swineCarcassGradeForHerd(herd)
            : herd.speciesId === 'sheep'
              ? sheepCarcassGradeForHerd(herd)
              : calfCullGrade({
                  avgWeightKg: goalWeight,
                  conditionScore: conditionForGrade,
                  welfareScore: welfare.score,
                });
    const ignoredArgs = [
      'minWeightKg',
      'maxWeightKg',
      'dailyCapacityHead',
      'grade',
      'avgWeightKg',
    ].filter((key) => input[key] !== undefined);
    const capacity = processorCapacityForState(gate.state);
    const dailyCapacityHead = capacity.dailyCapacityHead;
    const usageKey = processorUsageKey(gate.state);
    const used = capacity.usedToday;
    const deliveryProcessorId =
      context?.catalog?.markets.processors?.[0]?.id ?? DEFAULT_PROCESSOR_ID;
    const deliveryBookedHead = processorBookedHead(
      gate.state,
      deliveryProcessorId,
      gate.state.clock.yearIndex,
      gate.state.clock.day,
    );
    const acceptance = processorDeliveryAcceptance({
      head: headCount,
      avgWeightKg: goalWeight,
      minWeightKg: weightBounds.minWeightKg,
      maxWeightKg: weightBounds.maxWeightKg,
      welfareScore: welfare.score,
      day: state.clock.day,
      carcassGrade: deliveryGrade,
    });
    if (!acceptance.accepted) {
      return {
        state,
        code: 'DELIVERY_REJECTED',
        data: { herdId, ...acceptance },
      };
    }
    const transportCondition =
      stringArgAny(input, 'transportCondition', 'transport') || 'standard';
    if (
      transportCondition !== 'careful' &&
      transportCondition !== 'standard' &&
      transportCondition !== 'poor'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          transportCondition,
          allowed: ['careful', 'standard', 'poor'],
        },
      };
    }
    // Transport duration is a published assumption, never a caller knob:
    // attesting more or fewer hours cannot move the welfare gate.
    const transportHours = TRANSPORT_HOURS_TO_PROCESSOR;
    const plan = processorDeliverySlots({
      entries: [
        {
          id: herd.id,
          speciesId: herd.speciesId,
          head: headCount,
          readyDay: state.clock.day,
          welfareScore: welfare.score,
        },
      ],
      day: state.clock.day,
      dailyCapacityHead: Math.max(
        0,
        dailyCapacityHead - Math.max(used, deliveryBookedHead),
      ),
    });
    const slot = plan.accepted[0];
    if (slot === undefined) {
      return {
        state,
        code: 'NO_DELIVERY_SLOT',
        data: {
          herdId,
          dailyCapacityHead,
          usedToday: used,
          ...plan,
          ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
        },
      };
    }
    const transportOutcome = processorTransportSettlement({
      condition: transportCondition,
      hours: transportHours,
      head: headCount,
      welfareScore: welfare.score,
    });
    if (transportOutcome.code !== 'OK' || transportOutcome.effectiveHead <= 0) {
      const rejectedState = transportOutcome.transport.violation
        ? recordWelfareViolation(state, herd.id)
        : state;
      return {
        state: rejectedState,
        code: 'DELIVERY_REJECTED',
        data: {
          herdId,
          headCount,
          reasons: [
            ...(transportOutcome.code !== 'OK'
              ? ['transport welfare below floor']
              : []),
            ...(transportOutcome.effectiveHead <= 0
              ? ['no deliverable head remains after transport']
              : []),
          ],
          welfareScore: welfare.score,
          transportCondition,
          transportHours,
          transportScore: transportOutcome.transport.transportScore,
          mortalityHead: transportOutcome.transport.mortalityHead,
        },
      };
    }
    const baseCentsPerHead = Math.round(
      auctionBookValueCentsPerHead(herd, context) *
        gradeMultiplier(deliveryGrade),
    );
    const processorPriceMultiplier =
      (acceptance.priceMultiplier / welfarePremiumMultiplier(welfare.score)) *
      transportOutcome.payoutMultiplier;
    const lateSaleDelivery = gate.lateSaleFeedWaste === true;
    // A transport mortality shortfall is a missed/short pickup: the full claim
    // is booked as a receivable and the difference is stamped on the row so
    // Night writes it off to `losses` once under the engine's stable
    // `PROCESSING-MISSED-PICKUP:${item.id}` key (never a second charge).
    const fullLateSaleDeliverySettlement = applyLateSaleDiscountCents(
      Math.round(baseCentsPerHead * headCount * processorPriceMultiplier),
      lateSaleDelivery,
    );
    const lateSaleDeliverySettlement = applyLateSaleDiscountCents(
      Math.round(
        baseCentsPerHead *
          transportOutcome.effectiveHead *
          processorPriceMultiplier,
      ),
      lateSaleDelivery,
    );
    const amountCents = lateSaleDeliverySettlement.netCents;
    const missedPickupCents = Math.max(
      0,
      fullLateSaleDeliverySettlement.netCents - amountCents,
    );
    const livestock = [...gate.state.livestock];
    const removal = removeHeadAndValue(herd, headCount, { status: 'sold' });
    if (removal.herd.head <= 0) {
      livestock.splice(index, 1);
    } else {
      const remainingHerd = removal.herd;
      livestock[index] = appendHerdMovement(remainingHerd, {
        kind: 'processing',
        head: headCount,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        premisesId: remainingHerd.premisesId ?? `PREM-${herd.id}`,
        note: 'processor delivery',
        ...(removal.removedAnimalIds.length === 0
          ? {}
          : { animalIds: removal.removedAnimalIds.slice(0, 500) }),
      });
    }
    const saleEntries = livestockSaleBookValueEntries(
      removal.valueRemovedCents,
      {
        // Book the full claim; Night collects the reduced amount and writes
        // off the stamped shortfall under one once-keyed `losses` posting.
        proceedsCents: fullLateSaleDeliverySettlement.netCents,
        proceedsAccountId: 'receivables',
      },
    );
    const ledger =
      saleEntries.length === 0
        ? gate.state.ledger
        : postLedgerEntry(
            gate.state.ledger,
            gate.state.clock,
            `Processor delivery: ${herd.speciesId} x${headCount}`,
            saleEntries,
          );
    const item = {
      id: `PROC-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
      dueDay: slot.slotDay > 365 ? slot.slotDay - 365 : slot.slotDay,
      dueYearIndex:
        slot.slotDay > 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex,
      kind: 'processing',
      amountCents,
      ...(missedPickupCents > 0 ? { missedPickupCents } : {}),
      productId: herd.speciesId,
      quantity: headCount,
      unit: 'head',
      ...processedLotProvenance(herd.id, removal.headRemoved),
    };
    const deliveredToday = slot.slotDay === state.clock.day ? headCount : 0;
    const usage =
      deliveredToday === 0
        ? state.extendedSystems?.processorDeliveryUsage
        : {
            ...(state.extendedSystems?.processorDeliveryUsage ?? {}),
            [usageKey]: used + deliveredToday,
          };
    const slotLedger =
      deliveredToday === 0
        ? state.extendedSystems?.processorSlotLedger
        : withProcessorSlotBooking(
            gate.state,
            deliveryProcessorId,
            gate.state.clock.yearIndex,
            gate.state.clock.day,
            deliveredToday,
          );
    return {
      state: {
        ...gate.state,
        ledger,
        livestock,
        scheduled: [...gate.state.scheduled, item],
        ...(usage === undefined && slotLedger === undefined
          ? {}
          : {
              extendedSystems: {
                ...gate.state.extendedSystems,
                ...(usage === undefined
                  ? {}
                  : { processorDeliveryUsage: usage }),
                ...(slotLedger === undefined
                  ? {}
                  : { processorSlotLedger: slotLedger }),
              },
            }),
      },
      code: 'OK',
      data: {
        herdId,
        headCount,
        slotDay: slot.slotDay,
        amountCents,
        ...(missedPickupCents > 0
          ? {
              missedPickupCents,
              bookedReceivableCents: fullLateSaleDeliverySettlement.netCents,
            }
          : {}),
        usedToday: used,
        welfareScore: welfareReport.score,
        farmMeetsWelfareStandard: farmCompliant,
        welfareMultiplier: welfarePremiumMultiplier(welfare.score),
        transportCondition,
        transportHours,
        transportScore: transportOutcome.transport.transportScore,
        mortalityHead: transportOutcome.transport.mortalityHead,
        effectiveHead: transportOutcome.effectiveHead,
        valueRemovedCents: removal.valueRemovedCents,
        carcassGrade: deliveryGrade,
        gradeMultiplier: gradeMultiplier(deliveryGrade),
        lateSaleFeedWaste: lateSaleDelivery,
        lateSaleDiscountCents: lateSaleDeliverySettlement.discountCents,
        ...acceptance,
        ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
      },
    };
  }

  return null;
}

// @lat: [[livestock-systems#Livestock systems#Genetics and breeding]]
/** Reads genetics/herd structure status for the get_genetics tool (B-12). */
export function getGeneticsStatus(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const herdId = stringArg(input, 'herdId');
  const herd =
    herdId.length > 0
      ? state.livestock.find((candidate) => candidate.id === herdId)
      : state.livestock[0];
  if (herd === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }
  const replacementRateDefaults = {
    cullRate: DEFAULT_REPLACEMENT_RATES[herd.speciesId] ?? 0,
    mortalityRate: 0,
    growthRate: 0,
  } as const;
  for (const [field, fallback] of Object.entries(replacementRateDefaults)) {
    const value = input[field];
    if (
      value !== undefined &&
      (typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 1)
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { field, value, minimum: 0, maximum: 1, default: fallback },
      };
    }
  }
  const projectionRate = (field: keyof typeof replacementRateDefaults) => {
    const value = input[field];
    return typeof value === 'number' ? value : replacementRateDefaults[field];
  };
  const goal = DEFAULT_SELECTION_GOALS[herd.speciesId] ?? {
    traitWeights: { weaning_weight: 0.5, calving_ease: 0.5 },
  };
  const recommendations = matingRecommendations(state, herd, input, goal);
  const status = geneticsStatusForHerd(state.genetics, herd.id);
  const ledger = status.records;
  const replacement = replacementTargetForHerd({
    speciesId: herd.speciesId,
    head: herd.head,
    cullRate: projectionRate('cullRate'),
    mortalityRate: projectionRate('mortalityRate'),
    growthRate: projectionRate('growthRate'),
  });
  const cursor = Math.max(0, Math.floor(numberArg(input, 'cursor', 0)));
  const limit = Math.max(
    1,
    Math.min(200, Math.floor(numberArg(input, 'limit', 50))),
  );
  const page = ledger.slice(cursor, cursor + limit);
  return {
    state,
    code: 'OK',
    data: {
      herdId: herd.id,
      speciesId: herd.speciesId,
      ageDays:
        herd.daysSinceBirth ??
        ageFromWeightDays(herd.speciesId, herd.avgWeightKg ?? 0) ??
        null,
      avgWeightKg: herd.avgWeightKg ?? null,
      goal,
      recommendations,
      ledger: page,
      ledgerTotal: ledger.length,
      ledgerCursor: cursor + limit < ledger.length ? cursor + limit : null,
      activeHead: ledger.filter(
        (ledgerRecord) => ledgerRecord.status === 'active',
      ).length,
      pedigreeDepthCap: status.pedigreeDepthCap,
      replacementRate: replacement.replacementRate,
      replacementTargetHead: replacement.replacementTargetHead,
      replacementDue: replacement.replacementDue,
    },
  };
}

function matingRecommendations(
  state: FarmState,
  herd: HerdState,
  input: Record<string, unknown>,
  goal: SelectionGoal,
  context?: ToolInvocationContext,
): ReturnType<typeof selectMatings> {
  const status = geneticsStatusForHerd(state.genetics, herd.id);
  const parsed = parseBreedingCandidates(input, herd.speciesId, context);
  const candidates = ledgerBreedingCandidates({
    records: status.records,
    speciesId: herd.speciesId,
    clock: state.clock,
    overrides: { sires: parsed.sires, dams: parsed.dams },
  });
  // A fresh farm has no ledger candidates: fall back to the caller-declared
  // (hypothetical) side so mate selection is usable before any records exist.
  // Caller EPDs are still discarded by parseBreedingCandidates.
  const sires =
    candidates.sires.length > 0
      ? candidates.sires
      : candidates.hypotheticalSires;
  const dams =
    candidates.dams.length > 0 ? candidates.dams : candidates.hypotheticalDams;
  if (sires.length === 0 || dams.length === 0) {
    return [];
  }
  return selectMatings({
    sires,
    dams,
    goal,
    maxPairs: numberArg(input, 'maxPairs', 5),
    inbreedingForPair: (sireId, damId) =>
      pedigreeInbreedingPct(status.records, sireId, damId),
  });
}

/**
 * Parses optional sire/dam candidate arrays for the genetics action. Caller
 * EPDs are deliberately discarded: the catalog reference animal named by the
 * candidate id is the only EPD authority, so a forged `epds` argument can
 * never move a mating recommendation.
 */
function parseBreedingCandidates(
  input: Record<string, unknown>,
  speciesId: string,
  context?: ToolInvocationContext,
): { sires: BreedingCandidate[]; dams: BreedingCandidate[] } {
  const referenceAnimals = context?.catalog?.genetics?.reference_animals ?? [];
  const parse = (value: unknown, role: 'sire' | 'dam'): BreedingCandidate[] =>
    Array.isArray(value)
      ? value.map((entry, index) => {
          const record = asRecord(entry);
          const id = stringArg(record, 'id') || `${role}-${index + 1}`;
          const candidateSpeciesId =
            stringArg(record, 'speciesId') || speciesId;
          const reference = referenceAnimals.find(
            (animal) =>
              animal.id === id && animal.species_id === candidateSpeciesId,
          );
          return {
            id,
            role,
            speciesId: candidateSpeciesId,
            ageDays: numberArg(record, 'ageDays', 730),
            conditionScore: numberArg(record, 'conditionScore', 3),
            epds: (reference?.epds ?? {}) as BreedingCandidate['epds'],
            ancestors: Array.isArray(record['ancestors'])
              ? record['ancestors'].filter(
                  (ancestor): ancestor is string =>
                    typeof ancestor === 'string',
                )
              : [],
            ...(typeof record['inbreedingPct'] === 'number'
              ? { inbreedingPct: record['inbreedingPct'] }
              : {}),
          };
        })
      : [];
  return {
    sires: parse(input['sires'] ?? input['sireCandidates'], 'sire'),
    dams: parse(input['dams'] ?? input['damCandidates'], 'dam'),
  };
}
