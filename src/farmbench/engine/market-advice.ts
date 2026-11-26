/**
 * Persisted, lag-delivered analyst signals and their decision bridge.
 *
 * A paid advice read stages a pending request; the Night pass resolves it on
 * its due day from current engine truth, producing a bounded signal that a sale
 * can reference. The engine quote stays authoritative: a referenced signal only
 * names the decision basis in the ledger memo. With no seam, every lookup is
 * empty. Owner: market-advice domain. Sync: topics, lag and freshness must stay
 * consistent with info-network.ts, info-state.ts and get_advice.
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

/** Maximum retained pending requests and dedupe keys (bounded JSON state). */
export const MAX_PENDING_ADVICE = 24;
/** Days a delivered signal remains a usable decision basis. */
export const ADVICE_SIGNAL_FRESHNESS_DAYS = 3;

/** A delivered, decision-usable analyst signal. */
export interface PriceSignal {
  readonly id: string;
  readonly sourceId: string;
  readonly topic: AdviceTopic;
  readonly signalRef: string;
  readonly observation: AdviceObservation;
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
  /** Optional state-derived standing band for reputation topics. */
  readonly standingBand?: string;
}

/** A paid read staged for delivery on a future due day. */
export interface PendingAdviceRequest {
  readonly id: string;
  readonly sourceId: string;
  readonly topic: AdviceTopic;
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
}

/** Optional analyst-signal fields merged onto `extendedSystems.infoNetwork`. */
export interface MarketAdviceExtension {
  readonly lastPriceSignal?: PriceSignal;
  readonly pendingAdviceRequests?: readonly PendingAdviceRequest[];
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
  topic: AdviceTopic,
  current: InfoDate,
): string {
  return `advice:${sourceId}:${topic}:${current.yearIndex}:${current.day}`;
}

/** Idempotency key for one source/topic/day, independent of call id. */
export function adviceRequestKey(
  sourceId: string,
  topic: AdviceTopic,
  current: InfoDate,
): string {
  return `${current.yearIndex}:${current.day}:${sourceId}:${topic}`;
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
  topic: AdviceTopic,
): {
  readonly truth: number;
  readonly subjectId?: string;
  readonly standingBand?: string;
} {
  const market = state.market ?? createMarketState();
  const price = marketPrice(market, marketCrop('corn'));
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
      subjectId: marketCrop('corn'),
    };
  }
  if (topic === 'hta') {
    return {
      truth: Math.round((price + htaLockFeeCentsPerBu()) * 100) / 100,
      subjectId: marketCrop('corn'),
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
      subjectId: marketCrop('corn'),
    };
  }
  if (topic === 'supply_shock') {
    const shock = supplyShockReadContext(state.supplyShocks?.records, {
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    return {
      truth: Math.round(price * (shock.priceMultiplier ?? 1) * 100) / 100,
      subjectId: marketCrop('corn'),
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
      standingBand: reputationBand(score),
    };
  }
  return { truth: price, subjectId: marketCrop('corn') };
}

/** Stages a paid read for delivery on its due day, never immediately. */
export function makePendingAdviceRequest(input: {
  readonly state: FarmState;
  readonly sourceId: string;
  readonly topic: AdviceTopic;
  readonly noise: number;
  readonly fidelity: number;
  readonly costCents: number;
  readonly lagDays: number;
  readonly current: InfoDate;
}): PendingAdviceRequest {
  const { current, lagDays } = input;
  const dueAt = addInfoDays(current, lagDays);
  const expires = addInfoDays(dueAt, ADVICE_SIGNAL_FRESHNESS_DAYS);
  const id = adviceRequestId(input.sourceId, input.topic, current);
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
  };
}

/** Resolves every pending request due on or before the clock day. */
export function advanceAdviceNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const info = state.extendedSystems?.infoNetwork;
  const pending = info?.pendingAdviceRequests ?? [];
  if (pending.length === 0) return state;
  const current = { yearIndex: clock.yearIndex, day: clock.day };
  const due = pending.filter(
    (request) => compareInfoDates(request.dueAt, current) <= 0,
  );
  if (due.length === 0) return state;
  let latest: PriceSignal | undefined;
  for (const request of due) {
    const grounded = adviceTopicTruth(state, request.topic);
    const observation = adviceObservation(
      request.sourceId,
      grounded.truth,
      request.noise,
    );
    const signal: PriceSignal = {
      id: `delivered:${request.id}`,
      sourceId: request.sourceId,
      topic: request.topic,
      signalRef: request.signalRef,
      observation,
      observedAt: request.dueAt,
      dueAt: request.dueAt,
      expiresYearIndex: request.expiresYearIndex,
      expiresDay: request.expiresDay,
      costCents: request.costCents,
      ownerHours: request.ownerHours,
      ...(grounded.subjectId === undefined
        ? {}
        : { subjectId: grounded.subjectId }),
      ...(grounded.standingBand === undefined
        ? {}
        : { standingBand: grounded.standingBand }),
    };
    if (
      latest === undefined ||
      compareInfoDates(signal.dueAt, latest.dueAt) > 0
    ) {
      latest = signal;
    }
  }
  const deliveredIds = new Set(due.map((request) => request.id));
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: {
        ...info,
        rumours: info?.rumours ?? 0,
        pendingAdviceRequests: pending.filter(
          (request) => !deliveredIds.has(request.id),
        ),
        ...(latest === undefined ? {} : { lastPriceSignal: latest }),
      },
    },
  };
}

/** Resolves a sale-time signal reference against persisted, fresh state. */
export function adviceSaleDecision(
  state: FarmState,
  signalRef: string,
  current: InfoDate,
): AdviceSignalResolution {
  const signal = state.extendedSystems?.infoNetwork?.lastPriceSignal;
  if (signal === undefined || signal.signalRef !== signalRef) {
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

/** Observation view of the delivered signal: null until it is actually stored. */
export function adviceSignalView(state: FarmState): {
  readonly sourceId: string;
  readonly kind: string;
  readonly accuracy: number;
  readonly bias: number;
  readonly conflictOfInterest: boolean;
  readonly topic: AdviceTopic;
  readonly value: number;
  readonly errorBand: number;
  readonly observedDay: number;
  readonly expiresDay: number;
  readonly signalRef: string;
} | null {
  const signal = state.extendedSystems?.infoNetwork?.lastPriceSignal;
  if (signal === undefined) return null;
  return {
    sourceId: signal.sourceId,
    kind: signal.observation.kind,
    accuracy: signal.observation.accuracy,
    bias: signal.observation.bias,
    conflictOfInterest: signal.observation.conflictOfInterest,
    topic: signal.topic,
    value: signal.observation.value,
    errorBand: signal.observation.errorBand,
    observedDay: signal.observedAt.day,
    expiresDay: signal.expiresDay,
    signalRef: signal.signalRef,
  };
}
