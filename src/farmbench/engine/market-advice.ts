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
  minimumPricePremiumCentsPerBu,
  minimumPriceServiceFeeCentsPerBu,
} from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import {
  type AdviceObservation,
  adviceObservation,
  adviceSource,
} from './info-network.ts';
import {
  addInfoDays,
  compareInfoDates,
  type InfoDate,
  infoNotExpired,
} from './info-state.ts';
import { supplyShockReadContext } from './market-rhythm.ts';
import { createMarketState, marketCrop, marketPrice } from './markets.ts';
import { reputationBand, reputationReport } from './reputation.ts';
import type { FarmState } from './state/types.ts';

/** Topics the analyst can actually ground in engine state. */
export const ADVICE_TOPICS = [
  'price',
  'yield',
  'basis',
  'hta',
  'options',
  'supply_shock',
  'buyer_reputation',
] as const;

/** One supported advice topic. */
export type AdviceTopic = (typeof ADVICE_TOPICS)[number];

/** True when the string names a supported, grounded advice topic. */
export function isAdviceTopic(value: string): value is AdviceTopic {
  return (ADVICE_TOPICS as readonly string[]).includes(value);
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
    case 'options':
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
/** Maximum retained delivered signals, keyed by signalRef, oldest evicted first. */
export const MAX_DELIVERED_ADVICE_SIGNALS = 24;
/** Days a delivered signal remains a usable decision basis. */
export const ADVICE_SIGNAL_FRESHNESS_DAYS = 3;
/**
 * Published cap on an advice-led spot price adjustment, in basis points.
 * Purpose: the delivered price signal can move a settled sale, but only inside
 * a bounded, engine-owned band; a caller never sets the adjustment or bypasses
 * the engine quote. Owner: market-advice domain. Sync: sell_spot is the sole
 * consumer and must echo the applied multiplier in its result.
 */
export const ADVICE_SALE_PRICE_CAP_BPS = 100;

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
    };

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
  if (topic === 'options') {
    return {
      truth:
        Math.round(
          (price +
            minimumPricePremiumCentsPerBu() +
            minimumPriceServiceFeeCentsPerBu()) *
            100,
        ) / 100,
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

/** Resolves every pending request due on or before the clock day. */
export function advanceAdviceNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const info = state.extendedSystems?.infoNetwork;
  const marketPending = info?.pendingAdviceRequests ?? [];
  const weatherPending = info?.weatherSignalRequests ?? [];
  const pending = [...marketPending, ...weatherPending];
  if (pending.length === 0) return state;
  const current = { yearIndex: clock.yearIndex, day: clock.day };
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
      capBps: ADVICE_SALE_PRICE_CAP_BPS,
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
  const deliveredMarketIds = new Set(
    due.filter((request) => isAdviceTopic(request.topic)).map((r) => r.id),
  );
  const deliveredWeatherIds = new Set(
    due.filter((request) => !isAdviceTopic(request.topic)).map((r) => r.id),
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
  const signal = stored ?? legacy;
  if (signal === undefined) {
    return {
      ok: false,
      code: 'UNKNOWN_ID',
      reason: 'no matching stored signal',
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
  if (signal.topic !== 'price') return 1;
  return adviceBoundedMultiplier(
    signal.observation.value,
    enginePriceCentsPerUnit,
    signal.capBps,
    advicePrecisionConfidence(signal.observation),
  );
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
      ADVICE_SALE_PRICE_CAP_BPS,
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
  const appliedValue =
    topic === 'basis'
      ? Math.round(
          Math.max(
            -FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
            Math.min(
              FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
              Number.isFinite(value) ? value : 0,
            ),
          ) * accuracy,
        )
      : Math.round(
          enginePriceCentsPerUnit *
            adviceBoundedMultiplier(
              value,
              enginePriceCentsPerUnit,
              signal.capBps,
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
    capBps: ADVICE_SALE_PRICE_CAP_BPS,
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
      ADVICE_SALE_PRICE_CAP_BPS,
      Math.max(0, signal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS),
    ),
    standingEffect: 'advice-error-band',
    signalRef: signal.signalRef,
  };
}
