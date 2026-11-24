/** Livestock depth actions split from registry-livestock for file-size limits. */

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { CULL_PRODUCT_BY_SPECIES } from '../../engine/animal-enterprises.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { DEFAULT_CULL_WEIGHT_KG } from '../../engine/livestock-breeding.ts';
import { geneticsStatusForHerd } from '../../engine/livestock-cohorts.ts';
import { herdQuarantined } from '../../engine/livestock-disease.ts';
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
import { checkLivestockSaleAllowed } from '../../engine/livestock-health.ts';
import { arrivalStandstill } from '../../engine/livestock-husbandry.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import {
  AUCTION_BID_SPREAD_FRACTION,
  auctionBidsFromPrice,
  auctionFeeSchedule,
  auctionSale,
  DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
  processorDeliveryAcceptance,
  processorDeliverySlots,
} from '../../engine/livestock-processing.ts';
import { reserveQualityReport } from '../../engine/livestock-reserves.ts';
import {
  farmMeetsWelfareStandard,
  herdWelfare,
  transportWelfare,
  WELFARE_MINIMUM_STANDARD,
  welfareIndex,
} from '../../engine/livestock-welfare.ts';
import type { GeneticsRecordState } from '../../engine/state/advanced-systems-state.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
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
  const dailyCapacityHead = numberArg(
    input,
    'dailyCapacityHead',
    DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
  );
  const used =
    state.extendedSystems?.processorDeliveryUsage?.[processorUsageKey(state)] ??
    0;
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
      remainingToday: Math.max(0, dailyCapacityHead - used),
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
  return Math.max(
    1,
    Math.round(
      base * (1 + adjustment.premiumPct / 100 - adjustment.discountPct / 100),
    ),
  );
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]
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
    const report = reserveQualityReport({
      feedReserveKg: herd.feedReserveKg ?? 0,
      feedReserveValueCents: herd.feedReserveValueCents ?? 0,
      waterReserveL: herd.waterReserveL ?? 0,
      tMinC,
      heatedWater: input['heatedWater'] === true,
      dailyFeedKg: animal?.daily_feed_kg_per_head ?? 0,
      dailyWaterL: animal?.daily_water_l_per_head ?? 0,
      head: herd.head,
    });
    return { state, code: 'OK', data: { herdId, tMinC, ...report } };
  }

  if (action === 'genetics' || action === 'mating_plan') {
    const goal = DEFAULT_SELECTION_GOALS[herd.speciesId] ?? {
      traitWeights: { weaning_weight: 0.5, calving_ease: 0.5 },
    };
    const recommendations = matingRecommendations(state, herd, input, goal);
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
    const arrival = arrivalStandstill(
      herd.movements,
      state.clock.yearIndex * 365 + state.clock.day,
    );
    if (arrival.blocked) {
      return {
        state,
        code: arrival.code,
        data: {
          herdId,
          daysRemaining: arrival.daysRemaining,
          reason: arrival.note,
        },
      };
    }
    if (herdQuarantined(herd)) {
      return {
        state,
        code: 'QUARANTINE_BLOCK',
        data: { herdId, pathogen: herd.disease?.pathogen },
      };
    }
    const eligibility = checkLivestockSaleAllowed(
      herd.id,
      herd.treatments ?? [],
      state.clock.ticks,
    );
    if (!eligibility.allowed) {
      return {
        state,
        code: 'WITHDRAWAL_BLOCKED',
        data: {
          herdId,
          withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
          blockingTreatmentId: eligibility.blockingTreatmentId,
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
    const auctionEconomicsArgs = [
      'bidSpreadFraction',
      'reserveCentsPerHead',
      'commissionBps',
      'yardageCentsPerHead',
      'shrinkPct',
    ].filter((key) => input[key] !== undefined);
    const callerSpread = numberArg(
      input,
      'bidSpreadFraction',
      AUCTION_BID_SPREAD_FRACTION,
    );
    const spreadWithinBounds =
      Number.isFinite(callerSpread) &&
      callerSpread >= 0 &&
      callerSpread <= AUCTION_BID_SPREAD_FRACTION;
    const spreadFraction = Math.min(
      AUCTION_BID_SPREAD_FRACTION,
      Math.max(0, callerSpread),
    );
    // A bounded bidSpreadFraction is authoritative in the quote and reported as
    // applied. Only an out-of-range raw value is rejected (ignored) and clamped.
    const spreadApplied =
      input['bidSpreadFraction'] !== undefined && spreadWithinBounds;
    const auctionAppliedArgs = spreadApplied ? ['bidSpreadFraction'] : [];
    const auctionIgnoredArgs = auctionEconomicsArgs.filter(
      (key) =>
        key !== 'bidSpreadFraction' ||
        (input['bidSpreadFraction'] !== undefined && !spreadWithinBounds),
    );
    const reserveCentsPerHead = Math.round(
      baseCentsPerHead * AUCTION_RESERVE_FRACTION,
    );
    const result = auctionSale({
      head: headCount,
      bids: auctionBidsFromPrice({
        head: headCount,
        priceCentsPerHead: baseCentsPerHead,
        seedDraws: draws,
        spreadFraction,
      }),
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
    const remaining = herd.head - headCount;
    if (remaining <= 0) {
      livestock.splice(index, 1);
    } else {
      const remainingHerd = {
        ...herd,
        head: remaining,
        valueCents: Math.max(
          0,
          herd.valueCents -
            Math.round((herd.valueCents * headCount) / Math.max(1, herd.head)),
        ),
      };
      livestock[index] = appendHerdMovement(remainingHerd, {
        kind: 'sale',
        head: headCount,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        ...(result.buyerId === null ? {} : { counterpartyId: result.buyerId }),
        premisesId: remainingHerd.premisesId ?? `PREM-${herd.id}`,
        note: 'auction sale',
      });
    }
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Auction ${herd.speciesId} x${headCount}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: result.netCents },
        {
          accountId: 'livestock_sales',
          direction: 'credit',
          amountCents: result.netCents,
        },
      ],
    );
    return {
      state: {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        livestock,
      },
      code: 'OK',
      data: {
        herdId,
        ...result,
        geneticsPremiumPct: geneticsAdjustment.premiumPct,
        geneticsDiscountPct: geneticsAdjustment.discountPct,
        transportScore: transport.transportScore,
        appliedBidSpreadFraction: spreadFraction,
        feeSchedule,
        appliedFees: {
          commissionCents: result.commissionCents,
          shrinkCents: result.shrinkCents,
          yardageCents: feeSchedule.yardageCentsPerHead * headCount,
        },
        ...(auctionAppliedArgs.length === 0
          ? {}
          : { appliedArgs: auctionAppliedArgs }),
        ...(auctionIgnoredArgs.length === 0
          ? {}
          : { ignoredArgs: auctionIgnoredArgs }),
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
    const arrival = arrivalStandstill(
      herd.movements,
      state.clock.yearIndex * 365 + state.clock.day,
    );
    if (arrival.blocked) {
      return {
        state,
        code: arrival.code,
        data: {
          herdId,
          daysRemaining: arrival.daysRemaining,
          reason: arrival.note,
        },
      };
    }
    const welfare = herdWelfare(state, herd);
    const eligibility = checkLivestockSaleAllowed(
      herd.id,
      herd.treatments ?? [],
      state.clock.ticks,
    );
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
    const acceptance = processorDeliveryAcceptance({
      head: headCount,
      avgWeightKg: goalWeight,
      minWeightKg: numberArg(input, 'minWeightKg', 0),
      maxWeightKg: numberArg(input, 'maxWeightKg', 10_000),
      welfareScore: welfare.score,
      quarantined: herdQuarantined(herd),
      withdrawalActive: !eligibility.allowed,
      day: state.clock.day,
    });
    if (!acceptance.accepted) {
      return {
        state,
        code: 'DELIVERY_REJECTED',
        data: { herdId, ...acceptance },
      };
    }
    const dailyCapacityHead = numberArg(
      input,
      'dailyCapacityHead',
      DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
    );
    const usageKey = processorUsageKey(state);
    const used = state.extendedSystems?.processorDeliveryUsage?.[usageKey] ?? 0;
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
      dailyCapacityHead: Math.max(0, dailyCapacityHead - used),
    });
    const slot = plan.accepted[0];
    if (slot === undefined) {
      return {
        state,
        code: 'NO_DELIVERY_SLOT',
        data: { herdId, dailyCapacityHead, usedToday: used, ...plan },
      };
    }
    const baseCentsPerHead = auctionBookValueCentsPerHead(herd, context);
    const amountCents = Math.round(
      baseCentsPerHead * headCount * acceptance.priceMultiplier,
    );
    const livestock = [...state.livestock];
    const remaining = herd.head - headCount;
    if (remaining <= 0) {
      livestock.splice(index, 1);
    } else {
      const remainingHerd = {
        ...herd,
        head: remaining,
        valueCents: Math.max(
          0,
          herd.valueCents -
            Math.round((herd.valueCents * headCount) / Math.max(1, herd.head)),
        ),
      };
      livestock[index] = appendHerdMovement(remainingHerd, {
        kind: 'processing',
        head: headCount,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        premisesId: remainingHerd.premisesId ?? `PREM-${herd.id}`,
        note: 'processor delivery',
      });
    }
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Processor delivery: ${herd.speciesId} x${headCount}`,
      [
        {
          accountId: 'receivables',
          direction: 'debit',
          amountCents,
        },
        {
          accountId: 'livestock_sales',
          direction: 'credit',
          amountCents,
        },
      ],
    );
    const item = {
      id: `PROC-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
      dueDay: slot.slotDay > 365 ? slot.slotDay - 365 : slot.slotDay,
      dueYearIndex:
        slot.slotDay > 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex,
      kind: 'processing',
      amountCents,
      productId: herd.speciesId,
      quantity: headCount,
      unit: 'head',
    };
    const deliveredToday = slot.slotDay === state.clock.day ? headCount : 0;
    const usage =
      deliveredToday === 0
        ? state.extendedSystems?.processorDeliveryUsage
        : {
            ...(state.extendedSystems?.processorDeliveryUsage ?? {}),
            [usageKey]: used + deliveredToday,
          };
    return {
      state: {
        ...state,
        ledger,
        livestock,
        scheduled: [...state.scheduled, item],
        ...(usage === undefined
          ? {}
          : {
              extendedSystems: {
                ...state.extendedSystems,
                processorDeliveryUsage: usage,
              },
            }),
      },
      code: 'OK',
      data: {
        herdId,
        headCount,
        slotDay: slot.slotDay,
        amountCents,
        usedToday: used,
        welfareScore: welfareReport.score,
        farmMeetsWelfareStandard: farmCompliant,
        ...acceptance,
      },
    };
  }

  return null;
}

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
  const goal = DEFAULT_SELECTION_GOALS[herd.speciesId] ?? {
    traitWeights: { weaning_weight: 0.5, calving_ease: 0.5 },
  };
  const recommendations = matingRecommendations(state, herd, input, goal);
  const status = geneticsStatusForHerd(state.genetics, herd.id);
  const ledger = status.records;
  const replacement = replacementTargetForHerd({
    speciesId: herd.speciesId,
    head: herd.head,
    cullRate: numberArg(
      input,
      'cullRate',
      DEFAULT_REPLACEMENT_RATES[herd.speciesId] ?? 0,
    ),
    mortalityRate: numberArg(input, 'mortalityRate', 0),
    growthRate: numberArg(input, 'growthRate', 0),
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
): ReturnType<typeof selectMatings> {
  const status = geneticsStatusForHerd(state.genetics, herd.id);
  const parsed = parseBreedingCandidates(input, herd.speciesId);
  const candidates = ledgerBreedingCandidates({
    records: status.records,
    speciesId: herd.speciesId,
    clock: state.clock,
    overrides: { sires: parsed.sires, dams: parsed.dams },
  });
  if (candidates.sires.length === 0 || candidates.dams.length === 0) {
    return [];
  }
  return selectMatings({
    sires: candidates.sires,
    dams: candidates.dams,
    goal,
    maxPairs: numberArg(input, 'maxPairs', 5),
    inbreedingForPair: (sireId, damId) =>
      pedigreeInbreedingPct(status.records, sireId, damId),
  });
}

/** Parses optional sire/dam candidate arrays for the genetics action. */
function parseBreedingCandidates(
  input: Record<string, unknown>,
  speciesId: string,
): { sires: BreedingCandidate[]; dams: BreedingCandidate[] } {
  const parse = (value: unknown, role: 'sire' | 'dam'): BreedingCandidate[] =>
    Array.isArray(value)
      ? value.map((entry, index) => {
          const record = asRecord(entry);
          return {
            id: stringArg(record, 'id') || `${role}-${index + 1}`,
            role,
            speciesId: stringArg(record, 'speciesId') || speciesId,
            ageDays: numberArg(record, 'ageDays', 730),
            conditionScore: numberArg(record, 'conditionScore', 3),
            epds: asRecord(record['epds']),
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
