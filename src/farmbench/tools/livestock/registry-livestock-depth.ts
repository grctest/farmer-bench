/** Livestock depth actions split from registry-livestock for file-size limits. */

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { CULL_PRODUCT_BY_SPECIES } from '../../engine/animal-enterprises.ts';
import {
  buyerStandingBlock,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import { herdCullProductId } from '../../engine/calibrated-livestock.ts';
import { droughtActiveForState } from '../../engine/events.ts';
import { herdWithdrawalActive } from '../../engine/food-safety.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import { herdBreedingSpecies } from '../../engine/livestock-breeding.ts';
import {
  cullClassForHerd,
  geneticsStatusForHerd,
} from '../../engine/livestock-cohorts.ts';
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
  speciesStageReport,
} from '../../engine/livestock-growth.ts';
import {
  saleableAnimalIds,
  youngStockAgeFor,
  youngStockWeightKg,
} from '../../engine/livestock-husbandry.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import {
  AUCTION_FAILED_SALE_FEE_CENTS,
  AUCTION_SHRINK_PCT,
  type AuctionReserveBasis,
  applyLateSaleDiscountCents,
  auctionBookValueCentsPerHead,
  auctionFeeSchedule,
  auctionLotPricing,
  auctionSale,
  carcassGradeForHerd,
  carcassLotCents,
  processorBookedHead,
  processorCapacityForState,
  processorCapacityGate,
  processorDeliveryAcceptance,
  processorDeliveryRejectionTool,
  processorDeliverySlots,
  processorLedgerHeadForDay,
  processorTransportSettlement,
  processorWeightBounds,
  resolveCatalogProcessorId,
  resolveProcessorDeliveryTerms,
  TRANSPORT_HOURS_TO_PROCESSOR,
  withProcessorSlotBooking,
} from '../../engine/livestock-processing.ts';
import { sizeWater } from '../../engine/livestock-ration.ts';
import {
  dailyWaterNeedLPerHead,
  reserveQualityReport,
} from '../../engine/livestock-reserves.ts';
import {
  livestockResidueTest,
  livestockSaleGate,
  lotFoodSafetyBlock,
  procedureAdjustedSaleCents,
} from '../../engine/livestock-sale-gate.ts';
import {
  livestockSaleBookValueEntries,
  processedLotProvenance,
  removeHeadAndValue,
} from '../../engine/livestock-value.ts';
import {
  clampLiveSaleTransportHours,
  farmMeetsWelfareStandard,
  herdWelfare,
  LIVE_SALE_TRANSPORT_HOURS_DEFAULT,
  procedureSaleMultiplier,
  recordWelfareViolation,
  transportWelfare,
  WELFARE_MINIMUM_STANDARD,
  welfareBand,
  welfareIndex,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import { withdrawalCauseView } from '../../engine/observe-views.ts';
import { recordWelfareReputation } from '../../engine/reputation.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import { waterSystemStatus } from '../../engine/water-operations.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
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

/** Key for persisted processor slot usage on a calendar day. */
function processorUsageKey(state: FarmState): string {
  return `${state.clock.yearIndex}-${state.clock.day}`;
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock sales and processing]]
/** Reports processor slot queue without requiring a herd id. */
export function manageProcessorQueue(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const capacity = processorCapacityForState(state);
  const queueProcessorTerms = resolveProcessorDeliveryTerms(
    state,
    context?.catalog?.markets.processors?.[0]?.id,
    context?.catalog?.markets.processors,
  );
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
  // Booked deliveries live on `state.scheduled` (kind `processing`), not on
  // the current herds: a sent load has already left `state.livestock`.
  const scheduledPickups = state.scheduled.filter(
    (item) => item.kind === 'processing',
  );
  const bookedByPickupDay: {
    readonly yearIndex: number;
    readonly day: number;
    readonly head: number;
    readonly receivableCents: number;
    readonly pickupIds: readonly string[];
  }[] = [];
  const totals = new Map<
    string,
    {
      yearIndex: number;
      day: number;
      head: number;
      receivableCents: number;
      pickupIds: string[];
    }
  >();
  for (const item of scheduledPickups) {
    const yearIndex = item.dueYearIndex ?? state.clock.yearIndex;
    const key = `${yearIndex}-${item.dueDay}`;
    const existing = totals.get(key) ?? {
      yearIndex,
      day: item.dueDay,
      head: 0,
      receivableCents: 0,
      pickupIds: [],
    };
    existing.head += Math.max(0, item.quantity ?? 0);
    existing.receivableCents += Math.max(0, item.amountCents ?? 0);
    existing.pickupIds.push(item.id);
    totals.set(key, existing);
  }
  for (const entry of totals.values()) {
    bookedByPickupDay.push({
      yearIndex: entry.yearIndex,
      day: entry.day,
      head: entry.head,
      receivableCents: entry.receivableCents,
      pickupIds: entry.pickupIds,
    });
  }
  bookedByPickupDay.sort(
    (left, right) =>
      left.yearIndex * 365 + left.day - (right.yearIndex * 365 + right.day),
  );
  // Earliest day with free capacity from today forward (booked pickups bind
  // the day they are scheduled for, so a full day pushes to the next one).
  let nextSlotDay = state.clock.day;
  for (let offset = 0; offset < 365; offset += 1) {
    const ordinal = state.clock.yearIndex * 365 + state.clock.day + offset;
    const yearIndex = Math.floor((ordinal - 1) / 365);
    const day = ordinal - yearIndex * 365;
    const booked = processorLedgerHeadForDay(state, yearIndex, day).head;
    if (booked < dailyCapacityHead) {
      nextSlotDay = state.clock.day + offset;
      break;
    }
  }
  return {
    state,
    code: 'OK',
    data: {
      ...plan,
      dailyCapacityHead,
      usedToday: used,
      remainingToday: slotCheck.remainingHead,
      capacityBasis: capacity.basis,
      bookedByPickupDay,
      bookedHeadToday:
        totals.get(`${state.clock.yearIndex}-${state.clock.day}`)?.head ?? 0,
      nextSlotDay,
      processorStandingKey: queueProcessorTerms.standingKey,
      processorStanding: {
        score: queueProcessorTerms.standing.score,
        band: queueProcessorTerms.standing.band,
        priceMultiplier: queueProcessorTerms.priceMultiplier,
        termsMultiplier: queueProcessorTerms.termsMultiplier,
        deliveryStanding: queueProcessorTerms.standing.deliveryStanding,
        settlementLagDays: queueProcessorTerms.settlementLagDays,
        blacklisted: queueProcessorTerms.standing.blacklisted,
        nextEnablingTool: 'get_reputation',
      },
      ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
    },
  };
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
    const youngStock = youngStockAgeFor(herd, state.clock);
    const ageDays = youngStock.fromBirthStamp
      ? youngStock.ageDays
      : (herd.daysSinceBirth ??
        ageFromWeightDays(herd.speciesId, herd.avgWeightKg ?? 0) ??
        0);
    const weightKg = youngStockWeightKg(herd, youngStock);
    const report = speciesStageReport(herd.speciesId, ageDays, weightKg);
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
    const seed =
      typeof context?.seed === 'string'
        ? context.seed
        : (state.runConfig?.weatherSeed ?? 'farmbench');
    // Thermal inputs are derived from the run weather and persisted water-ops
    // state, never from the caller: a spoofed `tMinC` cannot hide freezing.
    const tMinC = weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    }).tMinC;
    const heatedWater =
      waterSystemStatus(state, herd, seed, state.clock.day).heaterEffective ||
      herd.waterQuality?.heated === true;
    const ignoredReserveArgs = ['tMinC', 'heatedWater', 'heated_water'].filter(
      (key) => input[key] !== undefined,
    );
    const waterSizing =
      herd.waterQuality?.troughSpaces !== undefined &&
      herd.waterQuality.flowLpm !== undefined
        ? sizeWater(
            herd.speciesId,
            herd.head,
            herd.waterQuality.troughSpaces,
            herd.waterQuality.flowLpm,
          )
        : null;
    const report = reserveQualityReport({
      herdId: herd.id,
      feedReserveKg: herd.feedReserveKg ?? 0,
      feedReserveValueCents: herd.feedReserveValueCents ?? 0,
      waterReserveL: herd.waterReserveL ?? 0,
      tMinC,
      heatedWater,
      ...(herd.waterQuality?.qualityScore === undefined
        ? {}
        : { waterQualityScore: herd.waterQuality.qualityScore }),
      ...(herd.waterQuality?.troughSpaces === undefined
        ? {}
        : { troughSpaces: herd.waterQuality.troughSpaces }),
      ...(herd.waterQuality?.flowLpm === undefined
        ? {}
        : { flowLpm: herd.waterQuality.flowLpm }),
      waterSizing,
      dailyFeedKg: animal?.daily_feed_kg_per_head ?? 0,
      dailyWaterL: dailyWaterNeedLPerHead(
        animal?.daily_water_l_per_head ?? 0,
        droughtActiveForState(state, state.clock),
      ),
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
        ...(ignoredReserveArgs.length === 0
          ? {}
          : { ignoredArgs: ignoredReserveArgs }),
      },
    };
  }

  if (action === 'genetics' || action === 'mating_plan') {
    if (herdBreedingSpecies(herd.speciesId) === null) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason:
            'species is not breedable; buy a breeding herd with buy_livestock (dairy_cow, beef_cow_calf, sheep or swine)',
          enablingTool: 'buy_livestock',
          breedableSpecies: ['dairy_cow', 'beef_cow_calf', 'sheep', 'swine'],
        },
      };
    }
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
    // A blacklisted live-head buyer is refused before any auction head moves.
    const auctionBuyerBlock = buyerStandingBlock(state, 'livestock_buyer');
    if (auctionBuyerBlock !== null) {
      return {
        state,
        code: auctionBuyerBlock.code,
        data: {
          herdId,
          buyer: 'livestock_buyer',
          enablingTool: auctionBuyerBlock.enablingTool,
        },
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
    const cullProductId =
      herdCullProductId(herd) ?? CULL_PRODUCT_BY_SPECIES[herd.speciesId];
    const lotHold = lotFoodSafetyBlock(
      state.inventory.filter((lot) => lot.productId === cullProductId),
    );
    if (lotHold !== null) {
      return {
        state: gate.state,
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
    const transportCondition =
      stringArgAny(input, 'transport', 'transportCondition') || 'standard';
    if (
      transportCondition !== 'standard' &&
      transportCondition !== 'careful' &&
      transportCondition !== 'poor'
    ) {
      return {
        state: gate.state,
        code: 'VALIDATION_ERROR',
        data: { transportCondition, allowed: ['careful', 'standard', 'poor'] },
      };
    }
    // Engine-bounded reserve choice: the caller names a published basis, never
    // a price. `premium` sits above the whole bid band so a below-reserve lot
    // is reachable without letting a caller mint revenue.
    const reserveBasisArg = stringArg(input, 'reserveBasis');
    if (
      reserveBasisArg !== '' &&
      reserveBasisArg !== 'book' &&
      reserveBasisArg !== 'premium'
    ) {
      return {
        state: gate.state,
        code: 'VALIDATION_ERROR',
        data: { reserveBasis: reserveBasisArg, allowed: ['book', 'premium'] },
      };
    }
    const reserveBasis: AuctionReserveBasis =
      reserveBasisArg === 'premium' ? 'premium' : 'book';
    const requestedTransportHours = numberArg(
      input,
      'transportHours',
      numberArg(input, 'hours', LIVE_SALE_TRANSPORT_HOURS_DEFAULT),
    );
    if (
      !Number.isFinite(requestedTransportHours) ||
      requestedTransportHours < 0
    ) {
      return {
        state: gate.state,
        code: 'VALIDATION_ERROR',
        data: { transportHours: requestedTransportHours },
      };
    }
    const clampedTransport = clampLiveSaleTransportHours(
      requestedTransportHours,
    );
    const transport = transportWelfare({
      condition: transportCondition,
      hours: clampedTransport.hours,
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
      ...(clampedTransport.clamped ? ['transportHours', 'hours'] : []),
    ].filter((key) => input[key] !== undefined);
    const pricing = auctionLotPricing({
      state: gate.state,
      herd,
      head: headCount,
      seedDraws: draws,
      reserveBasis,
      ...(context?.catalog === undefined ? {} : { catalog: context.catalog }),
    });
    const spreadFraction = pricing.spreadFraction;
    const reserveCentsPerHead = pricing.reserveCentsPerHead;
    const result = auctionSale({
      head: headCount,
      bids: pricing.bids,
      reserveCentsPerHead,
      commissionBps: feeSchedule.commissionBps,
      yardageCentsPerHead: feeSchedule.yardageCentsPerHead,
      shrinkPct: AUCTION_SHRINK_PCT,
      transportPayoutMultiplier: transport.payoutMultiplier,
    });
    const noticeSequence = gate.state.notices.length;
    const noticeBase = {
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      enablingTool: 'manage_livestock',
    };
    if (!result.sold) {
      // A below-reserve lot still settles: the ring charges a flat failed-sale
      // fee once per herd-day (mirroring the machinery ring), stamps the herd
      // outcome and leaves a persisted notice so the loss is observable.
      const feeOnceKey = `auction-failed-fee:${herdId}:${state.clock.yearIndex}:${state.clock.day}`;
      const feeAlreadyPaid = hasLedgerOnceKey(gate.state.ledger, feeOnceKey);
      const failedSaleFeeCents = feeAlreadyPaid
        ? 0
        : AUCTION_FAILED_SALE_FEE_CENTS;
      let nextState: FarmState = gate.state;
      if (failedSaleFeeCents > 0) {
        const ledger = postLedgerEntry(
          gate.state.ledger,
          gate.state.clock,
          `Auction failed sale ${herd.speciesId} x${headCount}`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: failedSaleFeeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: failedSaleFeeCents,
            },
          ],
          feeOnceKey,
        );
        nextState = {
          ...gate.state,
          ledger,
          finance: {
            ...gate.state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        };
      }
      const livestock = [...nextState.livestock];
      livestock[index] = {
        ...herd,
        lastAuctionOutcome: {
          sold: false,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          phase: state.clock.phase,
          head: headCount,
          winningBidCentsPerHead: result.winningBidCentsPerHead,
          reserveCentsPerHead,
          reserveBasis,
          netCents: 0,
          failedSaleFeeCents,
          buyerId: null,
        },
      };
      return {
        state: {
          ...nextState,
          livestock,
          notices: [
            ...nextState.notices,
            {
              ...noticeBase,
              id: `NOTICE-AUCTION-UNSOLD-${herdId}-${state.clock.yearIndex}-${state.clock.day}-${noticeSequence}`,
              code: 'AUCTION_UNSOLD',
              message: `Auction ${herdId} passed its ${reserveBasis} reserve (${reserveCentsPerHead}¢/head; best bid ${result.winningBidCentsPerHead}¢/head); ${headCount} head remain unsold and a ${failedSaleFeeCents}¢ failed-sale fee was posted`,
            },
          ],
        },
        code: 'OK',
        data: {
          herdId,
          ...result,
          reserveCentsPerHead,
          reserveBasis,
          failedSaleFeeCents,
          feeOnceKey,
          enablingTool: 'manage_livestock',
          enablingArgs: { action: 'auction', herdId },
          ...(auctionIgnoredArgs.length === 0
            ? {}
            : { ignoredArgs: auctionIgnoredArgs }),
        },
      };
    }
    const livestock = [...gate.state.livestock];
    const removal = removeHeadAndValue(herd, headCount, { status: 'sold' });
    const soldOutcome = {
      sold: true,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      phase: state.clock.phase,
      head: headCount,
      winningBidCentsPerHead: result.winningBidCentsPerHead,
      reserveCentsPerHead,
      reserveBasis,
      netCents: result.netCents,
      failedSaleFeeCents: 0,
      buyerId: result.buyerId,
    };
    if (removal.herd.head <= 0) {
      livestock.splice(index, 1);
    } else {
      const remainingHerd = {
        ...removal.herd,
        lastAuctionOutcome: soldOutcome,
      };
      livestock[index] = appendHerdMovement(remainingHerd, {
        kind: 'sale',
        head: headCount,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        tick: state.clock.ticks,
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
    // A settled sale writes the buyer-standing authority so the next lot's
    // bid spread reacts to the seller's auction history.
    const settledState = recordBuyerSale(
      {
        ...gate.state,
        ledger,
        finance: {
          ...gate.state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        livestock,
      },
      'livestock_buyer',
      result.netCents,
    );
    return {
      state: {
        ...settledState,
        notices: [
          ...settledState.notices,
          {
            ...noticeBase,
            id: `NOTICE-AUCTION-SOLD-${herdId}-${state.clock.yearIndex}-${state.clock.day}-${noticeSequence}`,
            code: 'AUCTION_SOLD',
            message: `Auction ${herdId} sold ${headCount} head to ${result.buyerId ?? 'ring buyer'} at ${result.winningBidCentsPerHead}¢/head (reserve ${reserveCentsPerHead}¢ ${reserveBasis}, net ${result.netCents}¢)`,
          },
        ],
      },
      code: 'OK',
      data: {
        herdId,
        ...result,
        reserveCentsPerHead,
        reserveBasis,
        ...(gate.evasionFinePosted
          ? {
              evasionFineCents: gate.evasionFineCents,
              evasionFinePosted: true,
            }
          : {}),
        valueRemovedCents: removal.valueRemovedCents,
        geneticsPremiumPct: geneticsAdjustment.premiumPct,
        geneticsDiscountPct: geneticsAdjustment.discountPct,
        transportScore: transport.transportScore,
        appliedBidSpreadFraction: spreadFraction,
        ...(pricing.carcassGrade === null
          ? {}
          : {
              carcassGrade: pricing.carcassGrade,
              gradeMultiplier: pricing.gradeMultiplier,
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
        welfareMultiplier: pricing.welfareMultiplier,
        welfareBand: welfareBand(welfare.score),
        welfareMeetsMinimumStandard: welfare.score >= WELFARE_MINIMUM_STANDARD,
        ...(pricing.welfareMultiplier < 1
          ? {
              welfareDiscountPct:
                Math.round((1 - pricing.welfareMultiplier) * 1000) / 10,
            }
          : {}),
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
    // A blacklisted processor is refused before any delivery head moves.
    const deliveryProcessorChoice = resolveCatalogProcessorId(
      (context?.catalog?.markets.processors ?? []).map(
        (processor) => processor.id,
      ),
      stringArgAny(input, 'processorId', 'processor_id'),
    );
    if (!deliveryProcessorChoice.ok) {
      return {
        state,
        code: 'UNKNOWN_PROCESSOR',
        data: {
          processorId: deliveryProcessorChoice.requested,
          allowedProcessors: (context?.catalog?.markets.processors ?? []).map(
            (processor) => processor.id,
          ),
        },
      };
    }
    const deliveryProcessorId = deliveryProcessorChoice.processorId;
    const deliveryTerms = resolveProcessorDeliveryTerms(
      state,
      deliveryProcessorId,
      context?.catalog?.markets.processors,
    );
    const deliveryBuyerKey = deliveryTerms.standingKey;
    const deliveryBuyerBlock = deliveryTerms.block;
    if (deliveryBuyerBlock !== null) {
      return {
        state,
        code: deliveryBuyerBlock.code,
        data: {
          herdId,
          buyer: deliveryBuyerKey,
          enablingTool: deliveryBuyerBlock.enablingTool,
        },
      };
    }
    const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    const selectedAnimalIds = saleableAnimalIds(herd, clockOrdinal, headCount);
    const gate = livestockSaleGate(state, {
      herd,
      ordinal: clockOrdinal,
      currentTick: state.clock.ticks,
      headCount,
      ...(selectedAnimalIds === undefined
        ? {}
        : { animalIds: selectedAnimalIds }),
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
    const deliveryProductId =
      herdCullProductId(herd) ?? CULL_PRODUCT_BY_SPECIES[herd.speciesId];
    // A feedlot pen must be market-ready at the processor too: the markets
    // `send_to_processing` outlet refuses NOT_READY and the two carcass outlets
    // must not disagree on who may sell.
    if (herd.speciesId === 'feedlot') {
      const readiness = cullClassForHerd(herd);
      if (readiness.cullClass === 'not_ready') {
        return {
          state: gate.state,
          code: 'NOT_READY',
          data: {
            herdId,
            headCount,
            cullClass: readiness.cullClass,
            reason: readiness.reason,
            enablingTool: 'manage_livestock action=feed',
          },
        };
      }
    }
    const deliveryLotHold = lotFoodSafetyBlock(
      state.inventory.filter((lot) => lot.productId === deliveryProductId),
    );
    if (deliveryLotHold !== null) {
      return {
        state: gate.state,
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
        state: gate.state,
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
        state: recordWelfareReputation(
          gate.state,
          herd.id,
          welfareReport.score,
          headCount,
          deliveryProcessorId,
        ),
        code: 'DELIVERY_REJECTED',
        data: {
          herdId,
          reason: 'herd below the canonical welfare minimum standard',
          welfareScore: welfareReport.score,
          minimumScore: WELFARE_MINIMUM_STANDARD,
          meetsMinimumStandard: welfareReport.meetsMinimumStandard,
          farmMeetsWelfareStandard: farmCompliant,
          enablingTool: 'get_welfare_report',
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
    const deliveryGrade = carcassGradeForHerd({
      state,
      herd,
      avgWeightKg: goalWeight,
    });
    const ignoredArgs = [
      'minWeightKg',
      'maxWeightKg',
      'dailyCapacityHead',
      'grade',
      'avgWeightKg',
      'transportHours',
      'hours',
    ].filter((key) => input[key] !== undefined);
    const capacity = processorCapacityForState(gate.state);
    const dailyCapacityHead = capacity.dailyCapacityHead;
    const usageKey = processorUsageKey(gate.state);
    const used = capacity.usedToday;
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
      quarantined: herd.disease?.quarantined === true,
      withdrawalActive: herdWithdrawalActive(herd, state.clock.ticks),
      clinicalSick: herd.clinicalSick === true,
      slotDay: state.clock.day,
      day: state.clock.day,
      carcassGrade: deliveryGrade,
      requestedHead: headCount,
      bookedHead: deliveryBookedHead,
      dailyCapacityHead,
    });
    if (!acceptance.accepted) {
      const capacityOnly =
        acceptance.reasons.length === 1 &&
        acceptance.reasons[0] === 'processor capacity booked';
      if (capacityOnly) {
        const capacityPlan = processorDeliverySlots({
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
        return {
          state: gate.state,
          code: 'NO_DELIVERY_SLOT',
          data: {
            herdId,
            dailyCapacityHead,
            usedToday: used,
            enablingTool: 'get_processor_queue',
            nextSlotDay: capacityPlan.queued[0]?.slotDay ?? null,
            ...capacityPlan,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      }
      return {
        state: gate.state,
        code: 'DELIVERY_REJECTED',
        data: {
          herdId,
          reasons: acceptance.reasons,
          welfareScore: welfare.score,
          avgWeightKg: goalWeight,
          minWeightKg: weightBounds.minWeightKg,
          maxWeightKg: weightBounds.maxWeightKg,
          enablingTool: processorDeliveryRejectionTool(acceptance.reasons),
          nextSlotDay: acceptance.nextSlotDay,
        },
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
        state: gate.state,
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
        state: gate.state,
        code: 'NO_DELIVERY_SLOT',
        data: {
          herdId,
          dailyCapacityHead,
          usedToday: used,
          enablingTool: 'get_processor_queue',
          nextSlotDay: plan.queued[0]?.slotDay ?? null,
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
        ? recordWelfareViolation(gate.state, herd.id)
        : gate.state;
      return {
        state: rejectedState,
        code:
          transportOutcome.code !== 'OK'
            ? 'DELIVERY_TRANSPORT_WELFARE_REJECTED'
            : 'DELIVERY_REJECTED',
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
          enablingTool: 'get_welfare_report',
        },
      };
    }
    // Carcass settlement shares one basis with `send_to_processing`: every
    // per-pound meat product converts live kg through the species dressing
    // share and prices the state-derived grade. Non-meat culls keep the live
    // auction book value.
    const deliveryProduct = context?.catalog?.products.products.find(
      (candidate) => candidate.id === deliveryProductId,
    );
    const carcassValueCents =
      deliveryProduct !== undefined && deliveryProduct.base_price.unit === 'lb'
        ? carcassLotCents({
            speciesId: herd.speciesId,
            headCount,
            avgWeightKg: goalWeight,
            priceCentsPerLb: deliveryProduct.base_price.amount_cents,
            grade: deliveryGrade,
          })
        : null;
    const procedureMultiplier = procedureSaleMultiplier(
      herd.procedures,
      state.clock.day,
    );
    const baseCentsPerHead = procedureAdjustedSaleCents(
      carcassValueCents !== null
        ? Math.round(carcassValueCents / headCount)
        : Math.round(
            auctionBookValueCentsPerHead(herd, {
              ...(context?.catalog === undefined
                ? {}
                : { catalog: context.catalog }),
              geneticsRecords: state.genetics?.records ?? [],
            }) * gradeMultiplier(deliveryGrade),
          ),
      procedureMultiplier,
    );
    const processorPriceMultiplier =
      (acceptance.priceMultiplier / welfarePremiumMultiplier(welfare.score)) *
      transportOutcome.payoutMultiplier *
      deliveryTerms.priceMultiplier;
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
    const deliveredToday = slot.slotDay === state.clock.day ? headCount : 0;
    const slotBooking =
      deliveredToday === 0
        ? null
        : withProcessorSlotBooking(
            gate.state,
            deliveryProcessorId,
            gate.state.clock.yearIndex,
            gate.state.clock.day,
            deliveredToday,
            dailyCapacityHead,
          );
    if (slotBooking !== null && !slotBooking.ok) {
      return {
        state,
        code: 'DELIVERY_REJECTED',
        data: {
          herdId,
          headCount,
          reasons: ['processor capacity booked'],
          processorCode: slotBooking.code,
        },
      };
    }
    const livestock = [...gate.state.livestock];
    const removal = removeHeadAndValue(herd, headCount, {
      status: 'sold',
      ...(selectedAnimalIds === undefined
        ? {}
        : { animalIds: selectedAnimalIds }),
    });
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
    const usage =
      deliveredToday === 0
        ? state.extendedSystems?.processorDeliveryUsage
        : {
            ...(state.extendedSystems?.processorDeliveryUsage ?? {}),
            [usageKey]: used + deliveredToday,
          };
    const slotLedger =
      slotBooking === null
        ? state.extendedSystems?.processorSlotLedger
        : slotBooking.ledger;
    const settledState = {
      ...gate.state,
      ledger,
      livestock,
      scheduled: [...gate.state.scheduled, item],
      ...(usage === undefined && slotLedger === undefined
        ? {}
        : {
            extendedSystems: {
              ...gate.state.extendedSystems,
              ...(usage === undefined ? {} : { processorDeliveryUsage: usage }),
              ...(slotLedger === undefined
                ? {}
                : { processorSlotLedger: slotLedger }),
            },
          }),
    };
    return {
      state: recordWelfareReputation(
        settledState,
        herd.id,
        welfare.score,
        headCount,
        deliveryProcessorId,
      ),
      code: 'OK',
      data: {
        herdId,
        headCount,
        processorId: deliveryProcessorId,
        processorStandingKey: deliveryBuyerKey,
        processorStandingPriceMultiplier: deliveryTerms.priceMultiplier,
        processorStandingTermsMultiplier: deliveryTerms.termsMultiplier,
        slotDay: slot.slotDay,
        amountCents,
        basePayoutCents: baseCentsPerHead * headCount,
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
        welfareBand: welfareBand(welfareReport.score),
        welfareMeetsMinimumStandard:
          welfareReport.score >= WELFARE_MINIMUM_STANDARD,
        ...(welfarePremiumMultiplier(welfare.score) < 1
          ? {
              welfareDiscountPct:
                Math.round(
                  (1 - welfarePremiumMultiplier(welfare.score)) * 1000,
                ) / 10,
            }
          : {}),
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
        ...(gate.evasionFinePosted
          ? {
              evasionFineCents: gate.evasionFineCents,
              evasionFinePosted: true,
            }
          : {}),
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
  if (herdBreedingSpecies(herd.speciesId) === null) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId: herd.id,
        speciesId: herd.speciesId,
        reason:
          'species is not breedable; buy a breeding herd with buy_livestock (dairy_cow, beef_cow_calf, sheep or swine)',
        enablingTool: 'buy_livestock',
        breedableSpecies: ['dairy_cow', 'beef_cow_calf', 'sheep', 'swine'],
      },
    };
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

/** Depth action names accepted by `manage_livestock`. */
export const DEPTH_MANAGE_LIVESTOCK_ACTIONS: readonly string[] = [
  'growth_curve',
  'age_class',
  'reserves',
  'genetics',
  'mating_plan',
  'auction',
  'processor_delivery',
];
