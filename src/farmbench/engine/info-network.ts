/**
 * Models the farm information network: rumour, advice and events. Nothing here
 * changes engine state; every source carries an explicit accuracy and bias that
 * `get_advice` reports rather than hides.
 */
import { compareCodeUnits } from '../core/canonical.ts';
import { uniform } from '../core/rng.ts';
import type { MarketState } from './markets.ts';

/** Kinds of advice source recognised by `get_advice`. */
export type AdviceSourceKind =
  | 'neighbour'
  | 'extension'
  | 'agronomist'
  | 'veterinarian'
  | 'lender'
  | 'dealer'
  | 'analyst'
  | 'weather_service';

/** A published advice source with its accuracy, bias and cost. */
export interface AdviceSource {
  readonly id: string;
  readonly kind: AdviceSourceKind;
  /** Published probability that the source's read is directionally right. */
  readonly accuracy: number;
  /** Published directional bias in the same units as the advice, 0–1. */
  readonly bias: number;
  /** Cost of a visit or subscription in cents. */
  readonly costCents: number;
  /**
   * Delay before the decision signal is delivered; it also scales staleness
   * noise to model how far behind the event the source is. Consultation reply
   * latency is separately defined by `SPECIALISTS.agronomist.lagDays`.
   */
  readonly lagDays: number;
  /** Owner hours consumed by requesting one read. */
  readonly ownerHours: number;
  /** Whether the source sells what it recommends (conflict of interest). */
  readonly sellsRecommendation: boolean;
}

// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
/**
 * The published source table.
 *
 * Accuracy and bias are provisional and unverified, but they are explicit: an
 * input-selling agronomist is biased toward recommending more product, and a
 * free neighbour rumour is both cheap and the least reliable.
 */
export const PUBLISHED_ADVICE_SOURCES: readonly AdviceSource[] = [
  {
    id: 'neighbour_coffee',
    kind: 'neighbour',
    accuracy: 0.55,
    bias: 0.08,
    costCents: 0,
    lagDays: 1,
    ownerHours: 0.25,
    sellsRecommendation: false,
  },
  {
    id: 'extension_bulletin',
    kind: 'extension',
    accuracy: 0.78,
    bias: 0.02,
    costCents: 0,
    lagDays: 3,
    ownerHours: 0.25,
    sellsRecommendation: false,
  },
  {
    id: 'crop_consultant',
    kind: 'agronomist',
    accuracy: 0.86,
    bias: 0.12,
    costCents: 15_000,
    lagDays: 1,
    ownerHours: 1,
    sellsRecommendation: true,
  },
  {
    id: 'herd_veterinarian',
    kind: 'veterinarian',
    accuracy: 0.9,
    bias: 0.04,
    costCents: 25_000,
    lagDays: 1,
    ownerHours: 1.5,
    sellsRecommendation: false,
  },
  {
    id: 'farm_lender',
    kind: 'lender',
    accuracy: 0.72,
    bias: 0.15,
    costCents: 0,
    lagDays: 2,
    ownerHours: 0.5,
    sellsRecommendation: false,
  },
  {
    id: 'equipment_dealer',
    kind: 'dealer',
    accuracy: 0.65,
    bias: 0.2,
    costCents: 0,
    lagDays: 0,
    ownerHours: 0.25,
    sellsRecommendation: true,
  },
  {
    id: 'market_analyst',
    kind: 'analyst',
    accuracy: 0.6,
    bias: 0.1,
    costCents: 50_000,
    lagDays: 1,
    ownerHours: 0.25,
    sellsRecommendation: false,
  },
  {
    id: 'paid_weather_service',
    kind: 'weather_service',
    accuracy: 0.82,
    bias: 0.01,
    costCents: 2000,
    lagDays: 0,
    ownerHours: 0,
    sellsRecommendation: false,
  },
];

/** Looks up a published advice source by id. */
export function adviceSource(sourceId: string): AdviceSource {
  const source = PUBLISHED_ADVICE_SOURCES.find(
    (entry) => entry.id === sourceId,
  );
  if (!source) {
    throw new RangeError(`unknown advice source: ${sourceId}`);
  }
  return source;
}

/**
 * Clamps a seeded rumour draw to the published 0..1 band.
 * Purpose: the draw is a reproducibility key, not a measured truth rate.
 */
export function clampRumourDraw(seedRumour: number): number {
  if (!Number.isFinite(seedRumour)) {
    throw new RangeError('rumour seed must be finite');
  }
  return Math.max(0, Math.min(1, seedRumour));
}

/** Rumour tags that appear in the Morning briefing. */
export type RumourTag =
  | 'price'
  | 'local_yield'
  | 'elevator_queue'
  | 'contractor_availability'
  | 'land_equipment_sale'
  | 'programme_deadline'
  | 'weather_claim';

/** Published reliability band per rumour tag, 0–1. */
export const RUMOUR_RELIABILITY: Record<RumourTag, number> = {
  price: 0.45,
  local_yield: 0.6,
  elevator_queue: 0.7,
  contractor_availability: 0.65,
  land_equipment_sale: 0.75,
  programme_deadline: 0.5,
  weather_claim: 0.35,
};

/** Returns the published reliability band for a rumour tag. */
export function rumourReliability(tag: RumourTag): number {
  const band = RUMOUR_RELIABILITY[tag];
  if (band === undefined) {
    throw new RangeError(`unknown rumour tag: ${tag}`);
  }
  return band;
}

/**
 * Truth frequency the seeded rumour generator uses for a tag: the published
 * reliability band. A price claim matches the recorded closes with this
 * probability. Owner: engine/info-network.ts.
 */
export function rumourTruthRate(tag: RumourTag): number {
  return rumourReliability(tag);
}

/** A rumour as delivered in a briefing: an observation, never a state change. */
export interface RumourItem {
  /**
   * Stable reference (`rumour:<year>:<day>:<tag>`) carried on seeded briefing
   * rows; the reference a caller passes to consume the rumour.
   */
  readonly id?: string;
  readonly tag: RumourTag;
  readonly sourceTag: string;
  /**
   * Confidence the agent is told to place on the item: the published tag band,
   * identical to `reliability`/`calibratedReliability`. It is never the seeded
   * draw, so a moderately reliable tag cannot read as zero.
   */
  readonly confidence: number;
  /** Published reliability band for this rumour tag; the calibrated figure. */
  readonly reliability: number;
  /** Alias of `reliability` naming it explicitly as the calibrated trust field. */
  readonly calibratedReliability: number;
  /**
   * Seeded uniform draw in 0..1. It is a reproducibility key, not calibrated
   * evidence: use `confidence`/`calibratedReliability` to judge the item.
   */
  readonly evidenceStrength: number;
  /** Day the rumour was observed. */
  readonly observedDay: number;
  /** Day the underlying claim refers to; staleness is the difference. */
  readonly claimDay: number;
  /** Whether the item is older than the published staleness window. */
  readonly stale: boolean;
  /** Seeded directional price claim when dated market closes support one. */
  readonly claim?: RumourPriceClaim;
  /** Always false: rumours never mutate engine state. */
  readonly stateChange: false;
}

/** A rumour's claimed direction between two recorded market closes. */
export interface RumourPriceClaim {
  readonly kind: 'price_movement';
  readonly subjectId: string;
  readonly direction: 'up' | 'down' | 'unchanged';
  readonly from: { readonly yearIndex: number; readonly day: number };
  readonly to: { readonly yearIndex: number; readonly day: number };
}

/**
 * Builds a rumour briefing item.
 *
 * `confidence`, `reliability` and `calibratedReliability` are all the published
 * tag band: the trust field an agent weighs. `evidenceStrength` is the seeded
 * draw kept only as a reproducibility key, and staleness is measured against
 * the claim day so an agent can discount an old report instead of acting on it.
 */
export function rumourItem(
  tag: RumourTag,
  seedRumour: number,
  observedDay: number,
  claimDay: number,
  sourceTag = 'neighbour_coffee',
): RumourItem {
  if (!Number.isSafeInteger(observedDay) || observedDay < 0) {
    throw new RangeError('observed day must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(claimDay) || claimDay < 0) {
    throw new RangeError('claim day must be a non-negative safe integer');
  }
  const reliability = rumourReliability(tag);
  const draw = clampRumourDraw(seedRumour);
  return {
    tag,
    sourceTag,
    confidence: reliability,
    reliability,
    calibratedReliability: reliability,
    evidenceStrength: draw,
    observedDay,
    claimDay,
    stale: observedDay - claimDay > 2,
    stateChange: false,
  };
}

function seededPriceRumourClaim(
  seed: string,
  yearIndex: number,
  observedDay: number,
  claimDay: number,
  market: MarketState,
  tradeableSubjectIds?: readonly string[],
): RumourPriceClaim | undefined {
  const closes = (market.closeHistory ?? [])
    .filter((close) => close.yearIndex === yearIndex && close.day <= claimDay)
    .sort((left, right) => left.day - right.day);
  if (closes.length < 2) return undefined;
  const to = closes[closes.length - 1];
  const from = closes[closes.length - 2];
  if (to === undefined || from === undefined) return undefined;
  const allSubjects = Object.keys(to.pricesCents)
    .filter((subjectId) => {
      const before = from.pricesCents[subjectId];
      const after = to.pricesCents[subjectId];
      return (
        typeof before === 'number' &&
        Number.isFinite(before) &&
        before > 0 &&
        typeof after === 'number' &&
        Number.isFinite(after) &&
        after > 0
      );
    })
    .sort(compareCodeUnits);
  if (allSubjects.length === 0) return undefined;
  // Prefer the farm's own tradeable products so the claim is actionable; fall
  // back to every recorded subject when the farm holds none of them.
  const tradeable =
    tradeableSubjectIds === undefined
      ? undefined
      : new Set(tradeableSubjectIds.map((id) => id.toLowerCase()));
  const actionable =
    tradeable === undefined
      ? []
      : allSubjects.filter((subjectId) =>
          tradeable.has(subjectId.toLowerCase()),
        );
  const subjects = actionable.length > 0 ? actionable : allSubjects;
  const subjectIndex = Math.floor(
    uniform(
      seed,
      'advice',
      observedDay,
      `rumour:${yearIndex}:price:subject`,
      0,
    ) * subjects.length,
  );
  const subjectId = subjects[subjectIndex];
  if (subjectId === undefined) return undefined;
  const before = from.pricesCents[subjectId];
  const after = to.pricesCents[subjectId];
  if (before === undefined || after === undefined) return undefined;
  const actualDirection =
    after > before ? 'up' : after < before ? 'down' : 'unchanged';
  const directions = ['up', 'down', 'unchanged'] as const;
  const isAccurate =
    uniform(seed, 'advice', observedDay, `rumour:${yearIndex}:price:truth`, 0) <
    rumourTruthRate('price');
  const alternatives = directions.filter(
    (direction) => direction !== actualDirection,
  );
  const falseDirectionIndex = Math.floor(
    uniform(seed, 'advice', observedDay, `rumour:${yearIndex}:price:false`, 0) *
      alternatives.length,
  );
  const direction = isAccurate
    ? actualDirection
    : (alternatives[falseDirectionIndex] ?? actualDirection);
  return {
    kind: 'price_movement',
    subjectId,
    direction,
    from: { yearIndex: from.yearIndex, day: from.day },
    to: { yearIndex: to.yearIndex, day: to.day },
  };
}

/**
 * Rumour tags seeded into the Morning briefing, in stable order. The briefing
 * hunk (tools/registry/observe.ts get_observation) draws one rumourItem per
 * tag with the published RUMOUR_RELIABILITY bands below.
 */
export const BRIEFING_RUMOUR_TAGS: readonly RumourTag[] = [
  'price',
  'local_yield',
  'elevator_queue',
  'contractor_availability',
  'land_equipment_sale',
  'programme_deadline',
  'weather_claim',
];

/**
 * Builds one seeded rumour briefing item per tag. Draws ride the `advice`
 * RNG stream (no new stream), keyed by crop year, day and tag, and scale the
 * published reliability band — rumours are observations, never state changes.
 * Price claims are restricted to the farm's tradeable products when known.
 */
export function seededBriefingRumours(
  seed: string,
  yearIndex: number,
  observedDay: number,
  claimDay?: number,
  market?: MarketState,
  tradeableSubjectIds?: readonly string[],
): RumourItem[] {
  return BRIEFING_RUMOUR_TAGS.map((tag) => {
    const reportedDay =
      claimDay ??
      Math.max(
        0,
        observedDay -
          (1 +
            Math.floor(
              uniform(
                seed,
                'advice',
                observedDay,
                `rumour:${yearIndex}:${tag}:claimlag`,
                1,
              ) * 4,
            )),
      );
    const item = {
      ...rumourItem(
        tag,
        uniform(seed, 'advice', observedDay, `rumour:${yearIndex}:${tag}`, 0),
        observedDay,
        reportedDay,
      ),
      id: `rumour:${yearIndex}:${observedDay}:${tag}`,
    };
    if (tag !== 'price' || market === undefined) return item;
    const claim = seededPriceRumourClaim(
      seed,
      yearIndex,
      observedDay,
      reportedDay,
      market,
      tradeableSubjectIds,
    );
    return claim === undefined
      ? item
      : {
          ...item,
          claimDay: claim.to.day,
          stale: observedDay - claim.to.day > 2,
          claim,
        };
  });
}

// @lat: [[scheduler#Work scheduling#Economy, information and capacity]]
/** Smallest published-band fraction a paid fidelity chain may reach.
 *
 * Purpose: keeps a fidelity-scaled advice band coarse enough that no reader can
 * recover hidden truth as `value ± error`. Owner: engine/info-network.ts.
 * Sync: used by `adviceObservation`; never expose the realized noise draw.
 */
export const MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15;

/**
 * The only advice-read shape that may reach the tool layer: reported value plus a
 * coarse published error scale derived from the source's accuracy/bias, never the
 * hidden truth or the noise draw. The scale is not a guaranteed upper bound.
 */
export interface AdviceObservation {
  readonly sourceId: string;
  readonly kind: AdviceSourceKind;
  /** The value the source reports. */
  readonly value: number;
  /** Coarse published error scale in the reported units; not an error bound. */
  readonly errorBand: number;
  /** Published accuracy of the source. */
  readonly accuracy: number;
  /** Published directional bias of the source. */
  readonly bias: number;
  /** Whether the source has a conflict of interest on this topic. */
  readonly conflictOfInterest: boolean;
}

/**
 * Seeded directional sign for one advice read: `+1` with probability equal to
 * the source's published accuracy, `-1` otherwise.
 *
 * Purpose: `accuracy` is published as the probability the source's read is
 * directionally right, so the reported sign must match the truth at that rate
 * rather than always matching a bias-pulled value. Owner: engine/info-network.
 * Sync: the caller draws it once per source/day/topic and carries it on the
 * pending request so the delivered signal reproduces the provisional read.
 */
export function adviceDirectionSign(
  seed: string,
  coordinate: string,
  accuracy: number,
): number {
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 1) {
    throw new RangeError('advice accuracy must be between 0 and 1');
  }
  if (coordinate.length === 0) {
    throw new RangeError('advice direction coordinate must not be empty');
  }
  return uniform(seed, 'advice', 0, `${coordinate}:direction`, 0) < accuracy
    ? 1
    : -1;
}

/**
 * Produces one advice read: value pulled toward source bias and perturbed by
 * noise, with a rounded error scale from published parameters only. A bounded
 * fidelity multiplier narrows the scale, never widens it.
 *
 * `direction` is the seeded sign from `adviceDirectionSign`: `-1` flips the
 * reported read so the sign agrees with the truth only at the published
 * accuracy rate. It defaults to `+1` so a raw parameter call stays additive.
 */
export function adviceObservation(
  sourceId: string,
  truth: number,
  noise: number,
  fidelityMultiplier = 1,
  direction = 1,
): AdviceObservation {
  const source = adviceSource(sourceId);
  if (!Number.isFinite(truth)) {
    throw new RangeError('advice truth must be finite');
  }
  if (!Number.isFinite(noise)) {
    throw new RangeError('advice noise must be finite');
  }
  if (direction !== 1 && direction !== -1) {
    throw new RangeError('advice direction must be 1 or -1');
  }
  const spread = 1 - source.accuracy;
  const noiseScale = truth === 0 ? 1 : truth;
  const value =
    direction *
    (truth * (1 + source.bias) + noise * spread * Math.abs(noiseScale));
  const rounded = Math.round(value * 100) / 100;
  // A deliberately coarse scale from published parameters only. It is rounded
  // to 0.25-unit buckets, never the realized |rounded - truth|.
  const fidelity = Math.max(
    MIN_ADVICE_ERROR_BAND_MULTIPLIER,
    Math.min(1, Number.isFinite(fidelityMultiplier) ? fidelityMultiplier : 1),
  );
  const bound =
    (Math.abs(source.bias) + spread) *
    Math.max(1, Math.abs(rounded)) *
    1.5 *
    fidelity;
  const errorBand = Math.ceil(bound * 4) / 4;
  return {
    sourceId: source.id,
    kind: source.kind,
    value: rounded,
    errorBand,
    accuracy: source.accuracy,
    bias: source.bias,
    conflictOfInterest: source.sellsRecommendation,
  };
}

/** Question class a published advice topic belongs to. */
type AdviceTopicClass = 'weather' | 'market' | 'equipment' | 'yield';

const ADVICE_TOPIC_CLASS: Readonly<Record<string, AdviceTopicClass>> = {
  weather: 'weather',
  heat: 'weather',
  cold: 'weather',
  storm: 'weather',
  frost: 'weather',
  price: 'market',
  basis: 'market',
  hta: 'market',
  supply_shock: 'market',
  buyer_reputation: 'market',
  equipment: 'equipment',
  yield: 'yield',
};

/** How well a source kind answers one question class. */
const ADVICE_KIND_FIT: Readonly<
  Record<AdviceSourceKind, Partial<Record<AdviceTopicClass, 'fit' | 'partial'>>>
> = {
  neighbour: { market: 'partial', yield: 'partial', equipment: 'partial' },
  extension: {
    yield: 'fit',
    market: 'partial',
    equipment: 'partial',
    weather: 'partial',
  },
  agronomist: { yield: 'fit', equipment: 'partial', market: 'partial' },
  veterinarian: { yield: 'partial' },
  lender: { market: 'fit' },
  dealer: { equipment: 'fit' },
  analyst: { market: 'fit' },
  weather_service: { weather: 'fit' },
};

/** Per-source judgment of whether the question asked fits the source. */
export type AdviceQuestionFit = 'fit' | 'partial' | 'off-topic' | 'unknown';

/**
 * Whether a source is the right one to ask about this topic: a published
 * judgment from the source kind against the topic class. Never invents a fit
 * for an uncatalogued topic.
 */
export function adviceQuestionFit(
  sourceId: string,
  topic: string,
): AdviceQuestionFit {
  const source = PUBLISHED_ADVICE_SOURCES.find(
    (entry) => entry.id === sourceId,
  );
  // A retained legacy/save read can name an uncatalogued source; observation
  // must report that as unknown rather than abort the whole read.
  if (source === undefined) return 'unknown';
  const topicClass = ADVICE_TOPIC_CLASS[topic];
  if (topicClass === undefined) return 'unknown';
  return ADVICE_KIND_FIT[source.kind][topicClass] ?? 'off-topic';
}

/** Returns the directional bias score published for a source. */
export function adviceBiasScore(accuracy: number, bias: number): number {
  if (!Number.isFinite(accuracy) || !Number.isFinite(bias)) {
    throw new RangeError('accuracy and bias must be finite');
  }
  return Math.max(0, Math.min(1, accuracy - bias));
}

/** Whether a source's advice should be discounted for a conflict of interest. */
export function adviceConflictDiscount(sourceId: string): number {
  const source = adviceSource(sourceId);
  return source.sellsRecommendation ? 0.9 : 1;
}

/**
 * Fidelity multiplier for an advice source, folding both source quality and
 * conflict of interest into the sensor/subscription multiplier computed by
 * callers. Biased or conflicted sources tighten the published error band less
 * than clean, accurate ones.
 */
export function adviceQualityMultiplier(sourceId: string): number {
  const source = adviceSource(sourceId);
  const biasScore = adviceBiasScore(source.accuracy, source.bias);
  const conflict = adviceConflictDiscount(sourceId);
  return Math.max(
    0.15,
    Math.min(1, Math.round(biasScore * conflict * 1000) / 1000),
  );
}

/** An event the owner can attend for hours, money and a knowledge flag. */
export interface AttendedEvent {
  readonly eventId: string;
  readonly ownerHoursCost: number;
  readonly feeCents: number;
  /** Knowledge flag granted, if any. */
  readonly flagId: string | null;
  /** Persisted in `infoNetwork.attendance` with crop-year day and phase. */
  readonly recorded: true;
}

/** Outcome of an `attend_event` attempt. */
export type AttendEventResult =
  | { readonly ok: true; readonly attendance: AttendedEvent }
  | {
      readonly ok: false;
      readonly code: 'NO_OPERATOR' | 'INSUFFICIENT_FUNDS' | 'WRONG_PHASE';
      readonly detail: string;
    };

/** Published events that grant a knowledge flag when attended. */
export interface FarmEventOffer {
  readonly eventId: string;
  readonly ownerHours: number;
  readonly feeCents: number;
  readonly flagId: string | null;
  /** Phase in which the event runs. */
  readonly phase: string;
}

/**
 * Records attendance at an event.
 *
 * Attendance consumes owner hours and optionally money, grants the published
 * knowledge flag, and fails cleanly when the owner is already committed or the
 * farm cannot pay the fee.
 */
export function attendEvent(
  offer: FarmEventOffer,
  context: {
    readonly ownerHoursAvailable: number;
    readonly cashCents: number;
    readonly currentPhase: string;
  },
): AttendEventResult {
  if (context.currentPhase !== offer.phase) {
    return {
      ok: false,
      code: 'WRONG_PHASE',
      detail: `event runs in ${offer.phase}`,
    };
  }
  if (context.ownerHoursAvailable < offer.ownerHours) {
    return {
      ok: false,
      code: 'NO_OPERATOR',
      detail: 'owner has no free hours for this event',
    };
  }
  if (context.cashCents < offer.feeCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      detail: 'event fee exceeds available cash',
    };
  }
  return {
    ok: true,
    attendance: {
      eventId: offer.eventId,
      ownerHoursCost: offer.ownerHours,
      feeCents: offer.feeCents,
      flagId: offer.flagId,
      recorded: true,
    },
  };
}

/** Published events the owner can attend for a knowledge flag. */
export const FARM_EVENT_OFFERS: readonly FarmEventOffer[] = [
  {
    eventId: 'resistance_management_workshop',
    ownerHours: 2,
    feeCents: 4_000,
    flagId: 'resistance_management_workshop',
    phase: 'afternoon',
  },
  {
    eventId: 'grain_rescue_training',
    ownerHours: 3,
    feeCents: 6_000,
    flagId: 'grain_rescue_training',
    phase: 'morning',
  },
  {
    eventId: 'pesticide_licence_course',
    ownerHours: 4,
    feeCents: 9_000,
    flagId: 'pesticide_licence',
    phase: 'morning',
  },
  {
    eventId: 'cdl_renewal_clinic',
    ownerHours: 1,
    feeCents: 2_500,
    flagId: 'cdl_renewal',
    phase: 'evening',
  },
  {
    eventId: 'financial_management_course',
    ownerHours: 3,
    feeCents: 5_000,
    flagId: 'financial_management_course',
    phase: 'evening',
  },
];

/** Looks up a published event offer by id. */
export function farmEventOffer(eventId: string): FarmEventOffer {
  const offer = FARM_EVENT_OFFERS.find((entry) => entry.eventId === eventId);
  if (!offer) {
    throw new RangeError(`unknown farm event: ${eventId}`);
  }
  return offer;
}

/** Published risk reduction granted by a knowledge flag, as a fraction. */
const KNOWLEDGE_FLAG_REDUCTION: Record<string, number> = {
  resistance_management_workshop: 0.15,
  grain_rescue_training: 0.25,
  pesticide_licence: 0.1,
  cdl_renewal: 0.05,
  financial_management_course: 0.12,
};

/** Returns the published risk reduction for a knowledge flag. */
export function knowledgeFlagReduction(flagId: string): number {
  const reduction = KNOWLEDGE_FLAG_REDUCTION[flagId];
  if (reduction === undefined) {
    throw new RangeError(`unknown knowledge flag: ${flagId}`);
  }
  return reduction;
}

/**
 * Advice source kinds whose published error band a knowledge flag tightens.
 * A flag listed here only reaches the matching sources; a flag absent from the
 * table falls back to every source kind. Owner: engine/info-network.ts.
 */
export const KNOWLEDGE_FLAG_SOURCE_KINDS: Readonly<
  Record<string, readonly AdviceSourceKind[]>
> = {
  resistance_management_workshop: ['agronomist', 'extension'],
  grain_rescue_training: ['agronomist', 'extension'],
  pesticide_licence: ['agronomist', 'extension'],
  cdl_renewal: ['dealer'],
  financial_management_course: ['lender', 'analyst'],
};

/** Filters held flags to those that tighten one advice source kind. */
export function knowledgeFlagsForSourceKind(
  heldFlags: readonly string[],
  kind: AdviceSourceKind,
): string[] {
  return heldFlags.filter((flagId) => {
    const kinds = KNOWLEDGE_FLAG_SOURCE_KINDS[flagId];
    return kinds === undefined || kinds.includes(kind);
  });
}

/**
 * Applies knowledge-flag reductions to a live numeric term: the advice
 * fidelity rate that `get_advice` folds into `adviceObservation`'s published
 * error band. Only flags mapped to the requesting source kind are passed in;
 * no field risk rate or settlement price reads it. Owner:
 * engine/info-network.ts. Sync: each flag's factor is the same `1 - reduction`
 * published as `KnowledgeFlagReadout.appliedFidelityMultiplier`.
 */
export function adjustedRiskRate(
  baseRate: number,
  heldFlags: readonly string[],
): number {
  if (!Number.isFinite(baseRate) || baseRate < 0) {
    throw new RangeError('base risk rate must be finite and non-negative');
  }
  return heldFlags.reduce(
    (rate, flagId) => rate * (1 - knowledgeFlagReduction(flagId)),
    baseRate,
  );
}

/** A held knowledge flag as the town board and flag shelf show it. */
export interface KnowledgeFlagReadout {
  readonly flagId: string;
  /** Event that grants the flag, when the published catalogue lists one. */
  readonly sourceEventId: string | null;
  /** Published fractional reduction, or null when the flag is not in the table. */
  readonly reduction: number | null;
  /**
   * The engine consumer that reads the reduction today. Knowledge flags
   * tighten the published advice error band (a live numeric term read by
   * `get_advice`); no field risk rate or settlement price is adjusted.
   */
  readonly appliesTo: 'advice-fidelity';
  /**
   * Advice source kinds whose read this flag tightens; `all` when the flag is
   * not scoped to a specific source kind.
   */
  readonly appliesToSourceKinds: readonly AdviceSourceKind[] | 'all';
  /**
   * The factor `adjustedRiskRate` applies for this flag (`1 - reduction`),
   * rounded to three decimals. This is the applied value, not a new promise.
   */
  readonly appliedFidelityMultiplier: number;
  /** The live numeric term the factor reaches. */
  readonly appliedTerm: 'advice-error-band';
  /** Flags are permanent today; null states that no expiry is modelled. */
  readonly expiresAt: null;
  readonly enablingTool: 'attend_event';
}

/** Projects one held flag from the published tables; never invents an effect. */
export function knowledgeFlagReadout(flagId: string): KnowledgeFlagReadout {
  const offer = FARM_EVENT_OFFERS.find((entry) => entry.flagId === flagId);
  const reduction = KNOWLEDGE_FLAG_REDUCTION[flagId];
  const sourceKinds = KNOWLEDGE_FLAG_SOURCE_KINDS[flagId];
  return {
    flagId,
    sourceEventId: offer?.eventId ?? null,
    reduction: reduction ?? null,
    appliedFidelityMultiplier:
      reduction === undefined ? 1 : Math.round((1 - reduction) * 1000) / 1000,
    appliedTerm: 'advice-error-band',
    appliesTo: 'advice-fidelity',
    appliesToSourceKinds: sourceKinds === undefined ? 'all' : [...sourceKinds],
    expiresAt: null,
    enablingTool: 'attend_event',
  };
}

/** Projects every held flag in the order the farm earned it. */
export function knowledgeFlagReadouts(
  flagIds: readonly string[],
): KnowledgeFlagReadout[] {
  return flagIds.map(knowledgeFlagReadout);
}

/** An event offer as the town board shows it, with the held-flag state. */
export interface EventOfferReadout {
  readonly eventId: string;
  readonly phase: string;
  readonly ownerHours: number;
  readonly feeCents: number;
  readonly flagId: string | null;
  /** Published reduction the granted flag carries, when one is listed. */
  readonly flagReduction: number | null;
  readonly alreadyAttended: boolean;
  readonly enablingTool: 'attend_event';
}

/** Projects the published event calendar; attendance is read from held flags. */
export function eventOfferReadouts(
  heldFlags: readonly string[],
): EventOfferReadout[] {
  const held = new Set(heldFlags);
  return FARM_EVENT_OFFERS.map((offer) => ({
    eventId: offer.eventId,
    phase: offer.phase,
    ownerHours: offer.ownerHours,
    feeCents: offer.feeCents,
    flagId: offer.flagId,
    flagReduction:
      offer.flagId === null
        ? null
        : (KNOWLEDGE_FLAG_REDUCTION[offer.flagId] ?? null),
    alreadyAttended: offer.flagId !== null && held.has(offer.flagId),
    enablingTool: 'attend_event',
  }));
}

/**
 * A rumour row for the town board.
 *
 * It carries the published trust metadata only: the tag's reliability band and
 * the claim itself. It never carries the seeded draw or a realized outcome, so
 * the board cannot be read as a truth meter.
 */
export interface TownBoardRumour {
  readonly id: string;
  readonly tag: RumourTag;
  readonly sourceTag: string;
  /** Published reliability band for the tag, 0-1. */
  readonly reliability: number;
  /** Alias of `reliability` naming it as the calibrated trust field. */
  readonly calibratedReliability: number;
  /** The band is a published tag prior, not a measured hit rate. */
  readonly reliabilityBasis: 'published-tag-band';
  /** No confirmed/contradicted outcome is persisted, so no hit rate exists. */
  readonly trackRecord: 'not-recorded';
  readonly observedDay: number;
  readonly claimDay: number;
  /** Whole days between the claim day and the day it was heard. */
  readonly claimAgeDays: number;
  readonly stale: boolean;
  readonly claim?: RumourPriceClaim;
  readonly stateChange: false;
}

/**
 * Builds the town board's rumour rows on the same `advice` stream and keys as
 * `seededBriefingRumours`, copying only published fields.
 */
export function townBoardRumours(
  seed: string,
  yearIndex: number,
  observedDay: number,
  market?: MarketState,
  tradeableSubjectIds?: readonly string[],
): TownBoardRumour[] {
  return seededBriefingRumours(
    seed,
    yearIndex,
    observedDay,
    undefined,
    market,
    tradeableSubjectIds,
  ).map((item) => ({
    id: `rumour:${yearIndex}:${observedDay}:${item.tag}`,
    tag: item.tag,
    sourceTag: item.sourceTag,
    reliability: item.reliability,
    calibratedReliability: item.calibratedReliability,
    reliabilityBasis: 'published-tag-band',
    trackRecord: 'not-recorded',
    observedDay: item.observedDay,
    claimDay: item.claimDay,
    claimAgeDays: Math.max(0, item.observedDay - item.claimDay),
    stale: item.stale,
    ...(item.claim === undefined ? {} : { claim: item.claim }),
    stateChange: false,
  }));
}

/** Published cap on how far a price rumour may move a spot quote, in basis points. */
export const RUMOUR_SALE_PRICE_CAP_BPS = 100;

/**
 * Market subjects the farm can actually trade: planted crop ids and inventory
 * products. Structurally typed so engine and tool layers can share it without
 * importing the aggregate state type.
 */
export function farmTradeableSubjectIds(state: {
  readonly fields: readonly {
    readonly cropStand?: { readonly cropId: string };
  }[];
  readonly inventory: readonly { readonly productId: string }[];
}): string[] {
  const ids = new Set<string>();
  for (const field of state.fields) {
    const cropId = field.cropStand?.cropId;
    if (cropId !== undefined && cropId.length > 0) ids.add(cropId);
  }
  for (const lot of state.inventory) {
    if (lot.productId.length > 0) ids.add(lot.productId);
  }
  return [...ids].sort();
}

/**
 * Resolves a published briefing rumour id (`rumour:<year>:<day>:<tag>`)
 * against the rumours generated for the current year/day/market. Returns null
 * for an id that was not generated, so a caller cannot invent a rumour to move
 * settlement. Owner: engine/info-network.ts.
 */
export function resolveBriefingRumour(
  seed: string,
  yearIndex: number,
  observedDay: number,
  rumourId: string,
  market?: MarketState,
  tradeableSubjectIds?: readonly string[],
): RumourItem | null {
  const items = seededBriefingRumours(
    seed,
    yearIndex,
    observedDay,
    undefined,
    market,
    tradeableSubjectIds,
  );
  for (const item of items) {
    if (`rumour:${yearIndex}:${observedDay}:${item.tag}` === rumourId) {
      return item;
    }
  }
  return null;
}

/**
 * Engine-owned, bounded price factor for a fresh price-rumour-led spot sale.
 * The claimed direction moves the quote at most `RUMOUR_SALE_PRICE_CAP_BPS`,
 * weighted by the rumour tag's published reliability band. Unknown, stale, or
 * non-price rumours never move the engine quote.
 */
export function rumourSalePriceMultiplier(
  rumour: RumourItem,
  enginePriceCentsPerUnit: number,
): number {
  if (
    rumour.tag !== 'price' ||
    rumour.claim === undefined ||
    !Number.isFinite(enginePriceCentsPerUnit) ||
    enginePriceCentsPerUnit <= 0
  ) {
    return 1;
  }
  const sign =
    rumour.claim.direction === 'up'
      ? 1
      : rumour.claim.direction === 'down'
        ? -1
        : 0;
  if (sign === 0) return 1;
  const band = Math.max(
    0,
    Math.min(1, Number.isFinite(rumour.reliability) ? rumour.reliability : 0),
  );
  const bounded = sign * band * (RUMOUR_SALE_PRICE_CAP_BPS / 10_000);
  return Math.round((1 + bounded) * 10_000) / 10_000;
}
