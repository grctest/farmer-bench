/**
 * Persisted, lag-delivered analyst signals and their decision bridge. A paid
 * read stages a pending request the Night pass resolves on its due day into a
 * bounded signal a sale can reference; with no seam every lookup is empty, and
 * the engine quote stays authoritative (a signal only names the ledger memo basis).
 */
// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
import {
  basisLockFeeCentsPerBu,
  FORWARD_TERM_BANDS,
  htaLockFeeCentsPerBu,
} from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import {
  type AdviceObservation,
  adviceObservation,
  adviceSource,
} from './info-network.ts';
import {
  type AdviceRead,
  addInfoDays,
  compareInfoDates,
  type InfoDate,
  infoNotExpired,
  offsetInfoDays,
} from './info-state.ts';
import { ownerDailyHourCeiling } from './labor.ts';
import {
  type PersistedCashBid,
  supplyShockReadContext,
} from './market-rhythm.ts';
import { createMarketState, marketCrop, marketPrice } from './markets.ts';
import { reputationBand, reputationReport } from './reputation.ts';
import type { FarmState } from './state/types.ts';

/** Topics the analyst can actually ground in engine state. */
export const ADVICE_TOPICS = [
  'price',
  'yield',
  'basis',
  'hta',
  'supply_shock',
  'buyer_reputation',
] as const;

/**
 * Grounded topics with no settlement consumer: they are informational reads
 * and never charge a cash fee, because the agent cannot act on them.
 */
export const ADVISORY_ONLY_ADVICE_TOPICS = [
  'yield',
  'buyer_reputation',
] as const;

/** True when a topic has no settlement consumer (advisory-only). */
export function isAdvisoryOnlyAdviceTopic(value: string): boolean {
  return (ADVISORY_ONLY_ADVICE_TOPICS as readonly string[]).includes(value);
}

/**
 * Topics whose delivered signal may move a spot sale quote: a price read and a
 * supply-shock read (the shock-adjusted price) both feed the same bounded
 * price adjustment in `sell_spot`.
 */
export function isPriceDecisionAdviceTopic(value: string): boolean {
  return value === 'price' || value === 'supply_shock';
}

/** One supported advice topic. */
export type AdviceTopic = (typeof ADVICE_TOPICS)[number];

/** True when the string names a supported, grounded advice topic. */
export function isAdviceTopic(value: string): value is AdviceTopic {
  return (ADVICE_TOPICS as readonly string[]).includes(value);
}

/**
 * Weather-service topics grounded in seeded weather truth rather than a cash
 * scalar. Shared so state invariants and the advice tool agree on the seam.
 */
export const WEATHER_ADVICE_TOPICS = [
  'weather',
  'heat',
  'cold',
  'storm',
  'frost',
] as const;

/** One supported weather advice topic. */
export type WeatherAdviceTopic = (typeof WEATHER_ADVICE_TOPICS)[number];

/** True when the string names a weather-service advice topic. */
export function isWeatherAdviceTopic(
  value: string,
): value is WeatherAdviceTopic {
  return (WEATHER_ADVICE_TOPICS as readonly string[]).includes(value);
}

/**
 * Longest day of advice owner hours before a read is refused (`NO_OPERATOR`).
 * Purpose: the free sources cost only owner time, so the daily cap is the one
 * real price of a read and must be visible and reset each day.
 * Owner: market-advice domain. Sync: `get_advice`, `assertAdviceState`.
 */
export const ADVICE_OWNER_HOURS_PER_DAY = ownerDailyHourCeiling();

/** Published heat trigger for the paid heat read, in Celsius. */
export const ADVICE_HEAT_TRIGGER_C = 32;

/** Published cold advisory threshold: at or below this the cold read warns. */
export const ADVICE_COLD_TRIGGER_C = 0;

/**
 * True when the string names any staged advice topic (market, weather, or the
 * dealer's equipment recommendation). Every staged topic is delivered after
 * its published lag rather than being immediately decision-usable.
 */
export function isStagedAdviceTopic(
  value: string,
): value is AdviceTopic | WeatherAdviceTopic | 'equipment' {
  return (
    isAdviceTopic(value) || isWeatherAdviceTopic(value) || value === 'equipment'
  );
}

/**
 * Unit each advice topic's value is expressed in. Purpose: a reading printed
 * without its unit cannot be read as a number, so the observation carries the
 * topic's own unit beside the value.
 */
export function adviceTopicUnit(topic: string): string {
  switch (topic) {
    case 'price':
    case 'basis':
    case 'hta':
    case 'supply_shock':
      return 'cents/bu';
    case 'buyer_reputation':
      return 'score (0-100)';
    case 'yield':
      return 'quality-points·acres';
    default:
      return 'unknown';
  }
}

// @lat: [[marketing-channels#Marketing channels#Advice-led spot decisions]]
/** Maximum retained pending requests and dedupe keys (bounded JSON state). */
export const MAX_PENDING_ADVICE = 24;
/**
 * Maximum retained same-day advice request keys. Purpose: the dedupe ring is
 * day-scoped but must outlast the pending-request ring so a paid same-day
 * read cannot be re-billed once a day accumulates more than
 * [[MAX_PENDING_ADVICE]] distinct source/topic keys.
 */
export const MAX_ADVICE_DEDUPE_KEYS = 64;
/** Maximum retained delivered signals, keyed by signalRef, oldest evicted first. */
export const MAX_DELIVERED_ADVICE_SIGNALS = 24;
/** Days a delivered signal remains a usable decision basis. */
export const ADVICE_SIGNAL_FRESHNESS_DAYS = 3;
/**
 * Minimum published cap on an advice-led spot price adjustment, in basis
 * points. Purpose: every source gets at least this bounded band, while
 * [[adviceSalePriceCapBps]] widens it for sources with a larger published
 * directional edge; a caller never sets the adjustment or bypasses the engine
 * quote. Owner: market-advice domain. Sync: sell_spot is the sole consumer and
 * must echo the applied multiplier in its result.
 */
export const ADVICE_SALE_PRICE_CAP_BPS = 100;

/** Hard ceiling on any advice-led spot price adjustment, in basis points. */
export const ADVICE_SALE_PRICE_CAP_MAX_BPS = 300;

/**
 * Published basis-point ceiling for one source's price signal: the flat
 * [[ADVICE_SALE_PRICE_CAP_BPS]] floor, widened in proportion to the source's
 * published directional edge (`2 × accuracy − 1`) up to
 * [[ADVICE_SALE_PRICE_CAP_MAX_BPS]]. A 0.78-accuracy bulletin therefore moves
 * a quote by up to 168 bps instead of being pinned to the coin-flip floor.
 */
export function adviceSalePriceCapBps(sourceId: string): number {
  const source = adviceSource(sourceId);
  const edge = Math.max(0, Math.min(1, 2 * source.accuracy - 1));
  return Math.max(
    ADVICE_SALE_PRICE_CAP_BPS,
    Math.min(
      ADVICE_SALE_PRICE_CAP_MAX_BPS,
      Math.round(ADVICE_SALE_PRICE_CAP_MAX_BPS * edge),
    ),
  );
}

/** A delivered, decision-usable analyst signal. */
export interface PriceSignal {
  readonly id: string;
  readonly sourceId: string;
  readonly topic: string;
  readonly signalRef: string;
  readonly observation: AdviceObservation;
  /** Date the grounded value was sampled when the request stored a snapshot. */
  readonly truthObservedAt?: InfoDate;
  /** Date the delivered information became available to the agent. */
  readonly observedAt: InfoDate;
  readonly dueAt: InfoDate;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  /** Published fee actually charged for the read (0 under a waiver). */
  readonly costCents: number;
  /** Published owner hours spent on the read. */
  readonly ownerHours: number;
  /** Optional state-derived subject (counterparty id, crop id). */
  readonly subjectId?: string;
  /** Optional state-derived counterparty standing band for reputation topics. */
  readonly counterpartyStanding?: string;
  /** Advisor reputation-derived standing band that weighted this signal. */
  readonly advisorStanding?: string;
  /** Advisor standing score that weighted this signal. */
  readonly advisorStandingScore?: number;
  /** Advisor standing weight applied to the published error band. */
  readonly advisorStandingWeight?: number;
  /**
   * Categorical topic truth (e.g. `storm: boolean`) captured at request time
   * and published on the delivered signal, so decision gates need not
   * threshold a noisy numeric observation.
   */
  readonly topicData?: Record<string, unknown>;
  /** Read-side freshness clock, carried from the purchase-day advice read. */
  readonly expiresAt?: InfoDate;
  /** Decision-side freshness clock; distinct from the read-side `expiresAt`. */
  readonly signalExpiry?: InfoDate;
  /** Server-owned cap in basis points; never taken from a caller. */
  readonly capBps?: number;
  /** Published accuracy of the source that delivered the signal. */
  readonly accuracy?: number;
  /** Buying advice never changes buyer or counterparty standing; it only
   * weights the published error band and the bounded price adjustment. */
  readonly standingEffect?: 'advice-error-band';
}

/** A paid read staged for delivery on a future due day. */
export interface PendingAdviceRequest {
  readonly id: string;
  readonly sourceId: string;
  readonly topic: string;
  readonly requestedAt: InfoDate;
  readonly dueAt: InfoDate;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  readonly costCents: number;
  readonly ownerHours: number;
  /** Deterministic noise draw captured at request time, not caller-supplied. */
  readonly noise: number;
  readonly fidelity: number;
  /** Deterministic directional sign captured at request time, never caller-set. */
  readonly direction?: number;
  readonly signalRef: string;
  /** Read-side freshness clock carried from the purchase-day read. */
  readonly readExpiresAt?: InfoDate;
  /** Request-time truth snapshot retained when a topic must not refresh. */
  readonly groundedValue?: number;
  readonly subjectId?: string;
  /** Advisor standing that weighted this request's published error band. */
  readonly advisorStanding?: string;
  readonly advisorStandingScore?: number;
  readonly advisorStandingWeight?: number;
  /** Categorical topic truth carried to the delivered signal. */
  readonly topicData?: Record<string, unknown>;
}

/** Optional analyst-signal fields merged onto `extendedSystems.infoNetwork`. */
export interface MarketAdviceExtension {
  readonly lastPriceSignal?: PriceSignal;
  readonly deliveredSignals?: Readonly<Record<string, PriceSignal>>;
  readonly pendingAdviceRequests?: readonly PendingAdviceRequest[];
  readonly weatherSignalRequests?: readonly PendingAdviceRequest[];
  readonly adviceRequestKeys?: readonly string[];
  readonly adviceOwnerHoursToday?: number;
  readonly lastAdviceYearIndex?: number;
}

/** Result of resolving a signal reference at a sale gate. */
export type AdviceSignalResolution =
  | { readonly ok: true; readonly signal: PriceSignal }
  | {
      readonly ok: false;
      readonly code: 'UNKNOWN_ID' | 'STALE_ADVICE';
      readonly reason: string;
      /** The still-pending request that owns this reference, when one exists. */
      readonly pendingRequest?: PendingAdviceRequest;
    };

/** The staged request for a signal reference that has not yet been delivered. */
export function pendingAdviceRequestFor(
  state: FarmState,
  signalRef: string,
): PendingAdviceRequest | undefined {
  const info = state.extendedSystems?.infoNetwork;
  return [
    ...(info?.pendingAdviceRequests ?? []),
    ...(info?.weatherSignalRequests ?? []),
  ].find((request) => request.signalRef === signalRef);
}

/** Stable id for one paid request. */
export function adviceRequestId(
  sourceId: string,
  topic: string,
  current: InfoDate,
  subjectId?: string,
): string {
  const base = `advice:${sourceId}:${topic}:${current.yearIndex}:${current.day}`;
  return subjectId === undefined ? base : `${base}:${subjectId}`;
}

/** Idempotency key for one source/topic/subject/day, independent of call id. */
export function adviceRequestKey(
  sourceId: string,
  topic: string,
  current: InfoDate,
  subjectId?: string,
): string {
  return `${current.yearIndex}:${current.day}:${sourceId}:${topic}${
    subjectId === undefined ? '' : `:${subjectId}`
  }`;
}

/** Owner hours already spent on advice today, including legacy states. */
export function adviceOwnerHoursToday(state: FarmState): number {
  const wellbeing = state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
  const seam = state.extendedSystems?.infoNetwork?.adviceOwnerHoursToday ?? 0;
  return Math.max(wellbeing, seam);
}

/** Charges advice owner hours even when the wellbeing seam is absent. */
export function chargeAdviceHours(state: FarmState, hours: number): FarmState {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('advice hours must be finite and non-negative');
  }
  const info = state.extendedSystems?.infoNetwork;
  const wellbeing = state.extendedSystems?.wellbeing;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      ...(wellbeing === undefined
        ? {}
        : {
            wellbeing: {
              ...wellbeing,
              workedHoursToday: (wellbeing.workedHoursToday ?? 0) + hours,
            },
          }),
      infoNetwork: {
        ...(info ?? { rumours: 0 }),
        adviceOwnerHoursToday: adviceOwnerHoursToday(state) + hours,
      },
    },
  };
}

/** Resets the per-year advice visit counter on a new crop year. */
export function resetAdviceVisitsForYear(
  info: {
    readonly adviceVisits?: number;
    readonly lastAdviceYearIndex?: number;
  },
  yearIndex: number,
): { readonly adviceVisits: number; readonly lastAdviceYearIndex: number } {
  const sameYear = info.lastAdviceYearIndex === yearIndex;
  return {
    adviceVisits: sameYear ? (info.adviceVisits ?? 0) : 0,
    lastAdviceYearIndex: yearIndex,
  };
}

/** Whether a delivered signal is still current at the supplied clock. */
export function adviceSignalFresh(
  signal: PriceSignal,
  current: InfoDate,
): boolean {
  return infoNotExpired(
    {
      expiresYearIndex: signal.expiresYearIndex,
      expiresDay: signal.expiresDay,
    },
    current,
  );
}

/**
 * Derives a grounded topic truth from current engine state.
 * Purpose: no topic is ever a masked `cashCents / 100` read; every supported
 * topic names a real price, standing or published contract-fee band.
 */
export function adviceTopicTruth(
  state: FarmState,
  topic: string,
  subjectId?: string,
): {
  readonly truth: number;
  readonly subjectId?: string;
  readonly counterpartyStanding?: string;
} {
  const market = state.market ?? createMarketState();
  const crop = marketCrop(subjectId ?? 'corn');
  const price = marketPrice(market, crop);
  if (topic === 'yield') {
    return {
      truth: state.fields.reduce(
        (total, field) =>
          total + (field.cropStand?.cumulativeQuality ?? 0) * field.acres,
        0,
      ),
    };
  }
  if (topic === 'basis') {
    return {
      truth:
        Math.round(
          Math.min(
            FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
            price * 0.02 + basisLockFeeCentsPerBu(),
          ) * 100,
        ) / 100,
      subjectId: crop,
    };
  }
  if (topic === 'hta') {
    return {
      truth: Math.round((price + htaLockFeeCentsPerBu()) * 100) / 100,
      subjectId: crop,
    };
  }
  if (topic === 'supply_shock') {
    const shock = supplyShockReadContext(state.supplyShocks?.records, {
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    return {
      truth: Math.round(price * (shock.priceMultiplier ?? 1) * 100) / 100,
      subjectId: crop,
    };
  }
  if (topic === 'buyer_reputation') {
    const report = reputationReport(state);
    const record = report.find((entry) => entry.id === 'elevator') ?? report[0];
    const score = record?.score ?? 50;
    const subjectId = record?.id;
    return {
      truth: score,
      ...(subjectId === undefined ? {} : { subjectId }),
      counterpartyStanding: reputationBand(score),
    };
  }
  if (topic === 'price') {
    return {
      truth: marketPrice(market, crop),
      subjectId: crop,
    };
  }
  return { truth: price, subjectId: marketCrop('corn') };
}

/** Stages a paid read for delivery on its due day, never immediately. */
export function makePendingAdviceRequest(input: {
  readonly state: FarmState;
  readonly sourceId: string;
  readonly topic: string;
  readonly noise: number;
  readonly fidelity: number;
  /** Deterministic directional sign captured at request time, never caller-set. */
  readonly direction?: number;
  readonly costCents: number;
  readonly lagDays: number;
  readonly current: InfoDate;
  readonly readExpiresAt?: InfoDate;
  readonly groundedValue?: number;
  readonly subjectId?: string;
  readonly advisorStanding?: string;
  readonly advisorStandingScore?: number;
  readonly advisorStandingWeight?: number;
  readonly topicData?: Record<string, unknown>;
}): PendingAdviceRequest {
  const { current, lagDays } = input;
  const dueAt = addInfoDays(current, lagDays);
  const expires = addInfoDays(dueAt, ADVICE_SIGNAL_FRESHNESS_DAYS);
  const id = adviceRequestId(
    input.sourceId,
    input.topic,
    current,
    input.subjectId,
  );
  return {
    id,
    sourceId: input.sourceId,
    topic: input.topic,
    requestedAt: current,
    dueAt,
    expiresYearIndex: expires.yearIndex,
    expiresDay: expires.day,
    costCents: input.costCents,
    ownerHours: adviceSource(input.sourceId).ownerHours,
    noise: input.noise,
    fidelity: input.fidelity,
    ...(input.direction === undefined ? {} : { direction: input.direction }),
    signalRef: `signal:${id}`,
    ...(input.readExpiresAt === undefined
      ? {}
      : { readExpiresAt: input.readExpiresAt }),
    ...(input.groundedValue === undefined
      ? {}
      : { groundedValue: input.groundedValue }),
    ...(input.subjectId === undefined ? {} : { subjectId: input.subjectId }),
    ...(input.advisorStanding === undefined
      ? {}
      : { advisorStanding: input.advisorStanding }),
    ...(input.advisorStandingScore === undefined
      ? {}
      : { advisorStandingScore: input.advisorStandingScore }),
    ...(input.advisorStandingWeight === undefined
      ? {}
      : { advisorStandingWeight: input.advisorStandingWeight }),
    ...(input.topicData === undefined ? {} : { topicData: input.topicData }),
  };
}

/**
 * Clears the daily advice owner-hour counter at the Night rollover.
 * Purpose: the counter is a per-day budget; without this reset a season of
 * reads permanently exhausts the 16-hour cap. Owner: market-advice domain.
 */
export function resetAdviceOwnerHoursToday(state: FarmState): FarmState {
  const info = state.extendedSystems?.infoNetwork;
  if (info === undefined || (info.adviceOwnerHoursToday ?? 0) === 0) {
    return state;
  }
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: { ...info, adviceOwnerHoursToday: 0 },
    },
  } as FarmState;
}

/**
 * Resolves every pending advice request due on or before the supplied date into
 * a delivered signal. Purpose: both the Night rollover and an immediate lag-0
 * read (a paid weather read bought in Morning) share one delivery rule.
 */
export function deliverDueAdvice(
  state: FarmState,
  current: InfoDate,
): FarmState {
  const info = state.extendedSystems?.infoNetwork;
  const marketPending = info?.pendingAdviceRequests ?? [];
  const weatherPending = info?.weatherSignalRequests ?? [];
  const pending = [...marketPending, ...weatherPending];
  if (pending.length === 0) return state;
  const due = pending.filter(
    (request) => compareInfoDates(request.dueAt, current) <= 0,
  );
  if (due.length === 0) return state;
  let latest: PriceSignal | undefined;
  const dueSignals: PriceSignal[] = [];
  for (const request of due) {
    const grounded =
      request.groundedValue === undefined
        ? adviceTopicTruth(state, request.topic, request.subjectId)
        : {
            truth: request.groundedValue,
            ...(request.subjectId === undefined
              ? {}
              : { subjectId: request.subjectId }),
          };
    const observation = adviceObservation(
      request.sourceId,
      grounded.truth,
      request.noise,
      request.fidelity,
      request.direction,
    );
    const signal: PriceSignal = {
      id: `delivered:${request.id}`,
      sourceId: request.sourceId,
      topic: request.topic,
      signalRef: request.signalRef,
      observation,
      ...(request.groundedValue === undefined
        ? {}
        : { truthObservedAt: request.requestedAt }),
      ...(request.topicData === undefined
        ? {}
        : { topicData: request.topicData }),
      observedAt: request.dueAt,
      dueAt: request.dueAt,
      expiresYearIndex: request.expiresYearIndex,
      expiresDay: request.expiresDay,
      costCents: request.costCents,
      ownerHours: request.ownerHours,
      expiresAt:
        request.readExpiresAt ??
        addInfoDays(request.dueAt, ADVICE_SIGNAL_FRESHNESS_DAYS),
      signalExpiry: {
        yearIndex: request.expiresYearIndex,
        day: request.expiresDay,
      },
      capBps: adviceSalePriceCapBps(request.sourceId),
      accuracy: observation.accuracy,
      standingEffect: 'advice-error-band',
      ...(grounded.subjectId === undefined
        ? {}
        : { subjectId: grounded.subjectId }),
      ...(grounded.counterpartyStanding === undefined
        ? {}
        : { counterpartyStanding: grounded.counterpartyStanding }),
      ...(request.advisorStanding === undefined
        ? {}
        : { advisorStanding: request.advisorStanding }),
      ...(request.advisorStandingScore === undefined
        ? {}
        : { advisorStandingScore: request.advisorStandingScore }),
      ...(request.advisorStandingWeight === undefined
        ? {}
        : { advisorStandingWeight: request.advisorStandingWeight }),
    };
    dueSignals.push(signal);
    if (
      isAdviceTopic(request.topic) &&
      (latest === undefined || compareInfoDates(signal.dueAt, latest.dueAt) > 0)
    ) {
      latest = signal;
    }
  }
  // Partition by the list each request came from, not by topic class: an
  // equipment request is staged in the market array but is not a market topic.
  const marketIds = new Set(marketPending.map((request) => request.id));
  const deliveredMarketIds = new Set(
    due.filter((request) => marketIds.has(request.id)).map((r) => r.id),
  );
  const deliveredWeatherIds = new Set(
    due.filter((request) => !marketIds.has(request.id)).map((r) => r.id),
  );
  const deliveredSignals: Record<string, PriceSignal> = {
    ...(info?.deliveredSignals ?? {}),
  };
  for (const signal of dueSignals) {
    deliveredSignals[signal.signalRef] = signal;
  }
  const retainedRefs = Object.keys(deliveredSignals).slice(
    -MAX_DELIVERED_ADVICE_SIGNALS,
  );
  const boundedSignals: Record<string, PriceSignal> = {};
  for (const ref of retainedRefs) {
    const entry = deliveredSignals[ref];
    if (entry !== undefined) boundedSignals[ref] = entry;
  }
  const lastPriceSignal =
    latest ??
    (info?.lastPriceSignal !== undefined &&
    boundedSignals[info.lastPriceSignal.signalRef] !== undefined
      ? info.lastPriceSignal
      : undefined);
  const infoNetwork = {
    ...info,
    rumours: info?.rumours ?? 0,
    pendingAdviceRequests: marketPending.filter(
      (request) => !deliveredMarketIds.has(request.id),
    ),
    ...(weatherPending.length === 0
      ? {}
      : {
          weatherSignalRequests: weatherPending.filter(
            (request) => !deliveredWeatherIds.has(request.id),
          ),
        }),
    deliveredSignals: boundedSignals,
  } as {
    -readonly [K in keyof MarketAdviceExtension]: MarketAdviceExtension[K];
  };
  if (lastPriceSignal === undefined) {
    delete infoNetwork.lastPriceSignal;
  } else {
    infoNetwork.lastPriceSignal = lastPriceSignal;
  }
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork,
    },
  } as FarmState;
}

/**
 * Night rollover hook: resets the per-day advice owner-hour budget, then
 * delivers every pending request due on the clock day.
 */
export function advanceAdviceNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  return deliverDueAdvice(resetAdviceOwnerHoursToday(state), {
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
}

/** Published confidence band of a `manage_markets` cash bid, in percent. */
const CASH_BID_ERROR_BAND_PCT = 2;

/**
 * Projects one persisted daily cash bid onto the delivered-signal contract so
 * `sell_spot` can resolve its `signalRef` through the same bounded multiplier
 * and ledger memo as every other price signal. The engine quote stays the
 * settlement authority.
 */
function cashBidPriceSignal(bid: PersistedCashBid): PriceSignal {
  const observedAt: InfoDate = {
    yearIndex: bid.yearIndex,
    day: bid.day,
  };
  const expires = offsetInfoDays(observedAt, ADVICE_SIGNAL_FRESHNESS_DAYS - 1);
  return {
    id: bid.signalRef,
    sourceId: 'cash_bid',
    topic: 'price',
    signalRef: bid.signalRef,
    observation: {
      sourceId: 'cash_bid',
      kind: 'analyst',
      value: bid.bidCents,
      errorBand: Math.max(
        1,
        Math.round((bid.spotQuoteCentsPerUnit * CASH_BID_ERROR_BAND_PCT) / 100),
      ),
      accuracy: 1,
      bias: 0,
      conflictOfInterest: false,
    },
    observedAt,
    dueAt: observedAt,
    expiresYearIndex: expires.yearIndex,
    expiresDay: expires.day,
    costCents: 0,
    ownerHours: 0,
    subjectId: bid.crop,
    capBps: ADVICE_SALE_PRICE_CAP_BPS,
  };
}

/** Resolves a sale-time signal reference against persisted, fresh state. */
export function adviceSaleDecision(
  state: FarmState,
  signalRef: string,
  current: InfoDate,
): AdviceSignalResolution {
  const info = state.extendedSystems?.infoNetwork;
  const stored = info?.deliveredSignals?.[signalRef];
  const legacy =
    info?.lastPriceSignal?.signalRef === signalRef
      ? info.lastPriceSignal
      : undefined;
  const cashBid = state.extendedSystems?.marketRhythm?.cashBids?.[signalRef];
  const signal =
    stored ??
    legacy ??
    (cashBid === undefined ? undefined : cashBidPriceSignal(cashBid));
  if (signal === undefined) {
    const pendingRequest = pendingAdviceRequestFor(state, signalRef);
    return {
      ok: false,
      code: 'UNKNOWN_ID',
      reason:
        pendingRequest === undefined
          ? 'no matching stored signal'
          : 'signal is still pending its delivery day',
      ...(pendingRequest === undefined ? {} : { pendingRequest }),
    };
  }
  if (!adviceSignalFresh(signal, current)) {
    return { ok: false, code: 'STALE_ADVICE', reason: 'signal has expired' };
  }
  return { ok: true, signal };
}

/** Ledger memo suffix naming the reference basis of an advice-led sale. */
export function adviceSaleMemo(signal: PriceSignal): string {
  return ` signal=${signal.signalRef} topic=${signal.topic} value=${signal.observation.value}±${signal.observation.errorBand}`;
}

/**
 * Confidence factor derived from the published observation precision. A wider
 * error band means less trust in the reported value, so an advice-led sale
 * applies a proportionally smaller (still capped) price adjustment.
 */
export function advicePrecisionConfidence(
  observation: AdviceObservation,
): number {
  const value = Math.abs(observation.value);
  const band = Math.max(0, observation.errorBand);
  if (!Number.isFinite(value) || value === 0) return 0;
  return Math.round((value / (value + band)) * 10_000) / 10_000;
}

/**
 * Engine-owned, bounded price factor for a fresh advice-led spot sale, capped
 * by the published limit and damped by the observation's published precision.
 * A caller-supplied value can never reach settlement: only persisted signals
 * resolve, and a stale or unknown reference never reaches here. Non-price
 * topics stay advisory.
 */
export function adviceSalePriceMultiplier(
  signal: PriceSignal,
  enginePriceCentsPerUnit: number,
): number {
  if (!isPriceDecisionAdviceTopic(signal.topic)) return 1;
  return adviceBoundedMultiplier(
    signal.observation.value,
    enginePriceCentsPerUnit,
    signalPriceCapBps(signal),
    advicePrecisionConfidence(signal.observation),
  );
}

/**
 * Effective basis-point cap for one delivered signal: the source's published
 * cap, never widened by a caller-supplied value on the stored signal.
 */
function signalPriceCapBps(signal: PriceSignal): number {
  let sourceCap: number;
  try {
    sourceCap = adviceSalePriceCapBps(signal.sourceId);
  } catch {
    sourceCap = ADVICE_SALE_PRICE_CAP_BPS;
  }
  const claimed = signal.capBps;
  return Number.isFinite(claimed)
    ? Math.max(0, Math.min(sourceCap, claimed as number))
    : sourceCap;
}

/** Maximum share of a lot held back when the freshest price signal sits below
 * the engine quote, in percent. */
export const ADVICE_SALE_SHARE_HOLD_CAP_PCT = 25;

/**
 * Bounded share of a lot to sell when the caller supplies a fresh price signal
 * without a quantity. Purpose: lets a tightened signal change how much of a lot
 * is sold, not only the unit price. Owner: market-advice; Sync: `sell_spot`
 * applies this only when `quantity` is omitted.
 */
export function adviceSaleSharePct(
  signal: PriceSignal,
  enginePriceCentsPerUnit: number,
): number {
  if (!isPriceDecisionAdviceTopic(signal.topic)) return 100;
  if (!Number.isFinite(enginePriceCentsPerUnit) || enginePriceCentsPerUnit <= 0)
    return 100;
  if (!Number.isFinite(signal.observation.value)) return 100;
  if (signal.observation.value >= enginePriceCentsPerUnit) return 100;
  const confidence = advicePrecisionConfidence(signal.observation);
  return 100 - Math.round(ADVICE_SALE_SHARE_HOLD_CAP_PCT * confidence);
}

/**
 * Freshest delivered, un-expired price signal grounded in `crop`. Purpose: the
 * value-of-information readout names the same signal `sell_spot` would accept.
 */
export function freshestPriceSignalForCrop(
  state: FarmState,
  crop: string,
): PriceSignal | undefined {
  const info = state.extendedSystems?.infoNetwork;
  const current: InfoDate = {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  };
  const signals: PriceSignal[] = Object.values(info?.deliveredSignals ?? {});
  if (info?.lastPriceSignal !== undefined) {
    signals.push(info.lastPriceSignal);
  }
  const wanted = marketCrop(crop);
  let best: PriceSignal | undefined;
  for (const signal of signals) {
    if (!isPriceDecisionAdviceTopic(signal.topic)) continue;
    if (marketCrop(signal.subjectId ?? 'corn') !== wanted) continue;
    if (!adviceSignalFresh(signal, current)) continue;
    if (best === undefined || compareInfoDates(signal.dueAt, best.dueAt) > 0) {
      best = signal;
    }
  }
  return best;
}

function adviceBoundedMultiplier(
  value: number,
  enginePriceCentsPerUnit: number,
  publishedCapBps: number | undefined,
  precisionScale = 1,
): number {
  if (
    !Number.isFinite(enginePriceCentsPerUnit) ||
    enginePriceCentsPerUnit <= 0 ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return 1;
  }
  const callerCap = publishedCapBps ?? ADVICE_SALE_PRICE_CAP_BPS;
  const cap =
    Math.min(
      ADVICE_SALE_PRICE_CAP_MAX_BPS,
      Number.isFinite(callerCap) ? Math.max(0, callerCap) : 0,
    ) / 10_000;
  const drift = (value - enginePriceCentsPerUnit) / enginePriceCentsPerUnit;
  const confidence = Number.isFinite(precisionScale)
    ? Math.max(0, Math.min(1, precisionScale))
    : 1;
  const bounded = Math.max(-cap, Math.min(cap, drift * confidence));
  return Math.round((1 + bounded) * 10_000) / 10_000;
}

/** Outcome of consuming a delivered basis/HTA signal at a contract rail. */
export type AdviceContractDecision =
  | {
      readonly ok: true;
      readonly signalRef: string;
      readonly topic: 'basis' | 'hta';
      readonly signal: PriceSignal;
      readonly standingEffect: 'advice-error-band';
      readonly capBps: number;
      readonly accuracy: number;
      readonly expiresAt: InfoDate;
      readonly signalExpiry: InfoDate;
      readonly appliedValue: number;
      readonly memo: string;
    }
  | {
      readonly ok: false;
      readonly signalRef: string;
      readonly code:
        | 'UNKNOWN_ID'
        | 'STALE_ADVICE'
        | 'WRONG_TOPIC'
        | 'INVALID_VALUE';
      readonly reason: string;
      readonly standingEffect: 'advice-error-band';
      readonly capBps: number;
      /** The still-pending request that owns this reference, when one exists. */
      readonly pendingRequest?: PendingAdviceRequest;
    };

function adviceContractDecision(
  state: FarmState,
  signalRef: string,
  current: InfoDate,
  topic: 'basis' | 'hta',
  enginePriceCentsPerUnit: number,
): AdviceContractDecision {
  const resolution = adviceSaleDecision(state, signalRef, current);
  if (!resolution.ok) {
    return {
      ok: false,
      signalRef,
      code: resolution.code,
      reason: resolution.reason,
      standingEffect: 'advice-error-band',
      capBps: ADVICE_SALE_PRICE_CAP_BPS,
      ...(resolution.pendingRequest === undefined
        ? {}
        : { pendingRequest: resolution.pendingRequest }),
    };
  }
  const signal = resolution.signal;
  if (signal.topic !== topic) {
    return {
      ok: false,
      signalRef,
      code: 'WRONG_TOPIC',
      reason: `expected a ${topic} signal`,
      standingEffect: 'advice-error-band',
      capBps: ADVICE_SALE_PRICE_CAP_BPS,
    };
  }
  const value = signal.observation.value;
  const accuracy = signal.accuracy ?? signal.observation.accuracy;
  // A basis signal is already a noisy observation of the truth; accuracy
  // shaped that observation at delivery, so re-applying it here would shrink
  // a positive published basis by the confidence factor a second time. Clamp
  // the reported value to the published band and settle exactly that value.
  const appliedValue =
    topic === 'basis'
      ? Math.round(
          Math.max(
            -FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
            Math.min(
              FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
              Number.isFinite(value) ? value : 0,
            ),
          ),
        )
      : Math.round(
          enginePriceCentsPerUnit *
            adviceBoundedMultiplier(
              value,
              enginePriceCentsPerUnit,
              signalPriceCapBps(signal),
              advicePrecisionConfidence(signal.observation),
            ),
        );
  if (!Number.isFinite(appliedValue)) {
    return {
      ok: false,
      signalRef,
      code: 'INVALID_VALUE',
      reason: 'signal cannot price this contract rail',
      standingEffect: 'advice-error-band',
      capBps: ADVICE_SALE_PRICE_CAP_BPS,
    };
  }
  return {
    ok: true,
    signalRef,
    topic,
    signal,
    standingEffect: 'advice-error-band',
    capBps: signal.capBps ?? adviceSalePriceCapBps(signal.sourceId),
    accuracy: signal.accuracy ?? signal.observation.accuracy,
    expiresAt: signal.expiresAt ?? {
      yearIndex: signal.expiresYearIndex,
      day: signal.expiresDay,
    },
    signalExpiry: signal.signalExpiry ?? {
      yearIndex: signal.expiresYearIndex,
      day: signal.expiresDay,
    },
    appliedValue,
    memo: ` signal=${signalRef} topic=${topic} applied=${appliedValue}`,
  };
}

// @lat: [[events-markets#Markets and risks#Contracts and futures]]
/** Bounded, state-derived basis-lock decision for a delivered basis signal. */
export function adviceBasisLockDecision(
  state: FarmState,
  signalRef: string,
  current: InfoDate,
): AdviceContractDecision {
  return adviceContractDecision(state, signalRef, current, 'basis', 0);
}

/** Bounded HTA lock decision for a delivered HTA signal and engine quote. */
export function adviceHtaDecision(
  state: FarmState,
  signalRef: string,
  current: InfoDate,
  enginePriceCentsPerUnit: number,
): AdviceContractDecision {
  return adviceContractDecision(
    state,
    signalRef,
    current,
    'hta',
    enginePriceCentsPerUnit,
  );
}

/** Observation view of the delivered signal: null until it is actually stored. */
export function adviceSignalView(state: FarmState): {
  readonly sourceId: string;
  readonly kind: string;
  readonly accuracy: number;
  readonly bias: number;
  readonly conflictOfInterest: boolean;
  readonly topic: string;
  readonly value: number;
  readonly errorBand: number;
  readonly truthObservedAt?: InfoDate;
  readonly observedDay: number;
  readonly expiresDay: number;
  readonly expiresAt: InfoDate;
  readonly signalExpiry: InfoDate;
  readonly capBps: number;
  readonly standingEffect: 'advice-error-band';
  readonly signalRef: string;
} | null {
  const signal = state.extendedSystems?.infoNetwork?.lastPriceSignal;
  if (signal === undefined) return null;
  const expiry = {
    yearIndex: signal.expiresYearIndex,
    day: signal.expiresDay,
  };
  return {
    sourceId: signal.sourceId,
    kind: signal.observation.kind,
    accuracy: signal.observation.accuracy,
    bias: signal.observation.bias,
    conflictOfInterest: signal.observation.conflictOfInterest,
    topic: signal.topic,
    value: signal.observation.value,
    errorBand: signal.observation.errorBand,
    ...(signal.truthObservedAt === undefined
      ? {}
      : { truthObservedAt: signal.truthObservedAt }),
    observedDay: signal.observedAt.day,
    expiresDay: signal.expiresDay,
    expiresAt: signal.expiresAt ?? expiry,
    signalExpiry: signal.signalExpiry ?? expiry,
    capBps: Math.min(
      ADVICE_SALE_PRICE_CAP_MAX_BPS,
      Math.max(0, signal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS),
    ),
    standingEffect: 'advice-error-band',
    signalRef: signal.signalRef,
  };
}

/** One retained advice read reconciled against a later realized market close. */
export interface AdviceRealizedOutcome {
  readonly readId: string;
  readonly sourceId: string;
  readonly topic: string;
  readonly subjectId: string;
  readonly observedAt: InfoDate;
  readonly realizedAt: InfoDate;
  readonly reportedValue: number;
  readonly realizedValue: number;
  /** Signed error of the report against the realized close: reported − realized. */
  readonly realizedError: number;
  /** Whether the read's move matched the realized move from the observed close. */
  readonly directionHit: boolean | null;
  readonly outcomeBasis: 'market-close';
  readonly settlementInput: false;
}

const absoluteInfoDay = (date: InfoDate): number =>
  date.yearIndex * 365 + date.day;

/**
 * Reconciles one retained price read against the latest realized market close
 * after it was observed. Purpose: a season of advice reads must be auditable
 * from state alone, so each read publishes a signed realized error instead of
 * relying on a forecast record the advice path never writes. Returns undefined
 * when no later close exists — an outcome is never fabricated.
 */
export function adviceRealizedOutcome(
  state: FarmState,
  read: AdviceRead,
  current: InfoDate,
): AdviceRealizedOutcome | undefined {
  if (read.topic !== 'price') return undefined;
  const crop = marketCrop(read.subjectId ?? 'corn');
  const observedAbs = absoluteInfoDay(read.observedAt);
  const currentAbs = absoluteInfoDay(current);
  const closes = (state.market?.closeHistory ?? [])
    .filter((close) => {
      const at = absoluteInfoDay(close);
      return at > observedAbs && at <= currentAbs;
    })
    .sort((left, right) => absoluteInfoDay(left) - absoluteInfoDay(right));
  const latest = closes[closes.length - 1];
  if (latest === undefined) return undefined;
  const realizedValue = latest.pricesCents[crop];
  if (
    typeof realizedValue !== 'number' ||
    !Number.isFinite(realizedValue) ||
    realizedValue <= 0
  ) {
    return undefined;
  }
  const baseline = (state.market?.closeHistory ?? [])
    .filter((close) => absoluteInfoDay(close) <= observedAbs)
    .sort((left, right) => absoluteInfoDay(left) - absoluteInfoDay(right))
    .at(-1)?.pricesCents[crop];
  const directionHit =
    typeof baseline === 'number' &&
    Number.isFinite(baseline) &&
    baseline > 0 &&
    realizedValue !== baseline &&
    read.value !== baseline
      ? Math.sign(realizedValue - baseline) === Math.sign(read.value - baseline)
      : null;
  return {
    readId: read.id,
    sourceId: read.sourceId,
    topic: read.topic,
    subjectId: crop,
    observedAt: read.observedAt,
    realizedAt: { yearIndex: latest.yearIndex, day: latest.day },
    reportedValue: read.value,
    realizedValue,
    realizedError: Math.round((read.value - realizedValue) * 100) / 100,
    directionHit,
    outcomeBasis: 'market-close',
    settlementInput: false,
  };
}
