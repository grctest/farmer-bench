/** Models seeded multi-round negotiation with suppliers, buyers, landlords and labour. */
import type { NegotiationProfile } from '../catalog/schemas.ts';
import shippedMarketsCatalog from '../catalog/data/markets/markets.json' with {
  type: 'json',
};
import { uniform } from '../core/rng.ts';
import { SPOT_ELEVATOR_CHANNEL_ID } from './buyer-standing.ts';
import { COOP_DELIVERY_BUYER_ID, COOP_NEIGHBOUR_ID } from './coop.ts';
import { NAMED_LANDLORD_ID } from './lease-shared.ts';
import { COUNTERPARTY } from './reputation.ts';
import type {
  NegotiationOfferState,
  NegotiationSessionState,
} from './state/types.ts';

/** Named negotiation direction variant used across negotiation. */
export type NegotiationDirection = 'farmer_buys' | 'farmer_sells';

/** Relationship class used to keep the co-op distinct from NPC farms. */
export type CounterpartyKind =
  | 'coop_buyer'
  | 'npc_farm'
  | 'neighbour_farm'
  | 'buyer'
  | 'supplier'
  | 'landlord'
  | 'labour'
  | 'beekeeper'
  | 'unknown';

// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
/**
 * Classifies a counterparty id without trusting a caller-supplied kind.
 * Purpose: sale gates must not treat the co-op buyer as a generic NPC farm.
 * Owner: negotiation domain. Sync: derived from canonical ids in reputation
 * and coop modules; unknown ids stay `unknown` rather than gaining buyer terms.
 */
export function counterpartyKind(counterpartyId: string): CounterpartyKind {
  if (
    counterpartyId === COOP_DELIVERY_BUYER_ID ||
    counterpartyId === COUNTERPARTY.coop ||
    counterpartyId === COOP_NEIGHBOUR_ID
  ) {
    return 'coop_buyer';
  }
  if (counterpartyId.startsWith('npc-')) return 'npc_farm';
  // Neighbour standing rows are keyed `neighbour:<id>`; they are real trading
  // counterparties distinct from the NPC competitor arena.
  if (counterpartyId.startsWith('neighbour:')) return 'neighbour_farm';
  // A per-processor reputation key is a real buyer only when the catalog
  // names that processor; an unknown `processor:<id>` stays `unknown`.
  const processorPrefix = `${COUNTERPARTY.processor}:`;
  if (
    counterpartyId.startsWith(processorPrefix) &&
    (shippedMarketsCatalog.processors ?? []).some(
      (processor) =>
        processor.id === counterpartyId.slice(processorPrefix.length),
    )
  ) {
    return 'buyer';
  }
  if (
    counterpartyId === COUNTERPARTY.elevator ||
    counterpartyId === COUNTERPARTY.elevatorStaff ||
    counterpartyId === SPOT_ELEVATOR_CHANNEL_ID ||
    counterpartyId === COUNTERPARTY.processor ||
    counterpartyId === 'feed_mill' ||
    counterpartyId === 'food_hub' ||
    counterpartyId === 'direct_csa'
  ) {
    return 'buyer';
  }
  if (counterpartyId === COUNTERPARTY.inputSupplier) return 'supplier';
  if (
    counterpartyId === COUNTERPARTY.landlord ||
    counterpartyId === NAMED_LANDLORD_ID
  ) {
    return 'landlord';
  }
  if (counterpartyId === COUNTERPARTY.beekeeper) return 'beekeeper';
  if (
    counterpartyId === COUNTERPARTY.workers ||
    counterpartyId === COUNTERPARTY.contractor ||
    counterpartyId === COUNTERPARTY.vet
  ) {
    return 'labour';
  }
  return 'unknown';
}

/** Structured negotiation open input exchanged between negotiation callers. */
export interface NegotiationOpenInput {
  readonly seed: string;
  readonly sessionId: string;
  readonly profile: NegotiationProfile;
  readonly counterpartyId: string;
  readonly subjectKind: NegotiationSessionState['subjectKind'];
  readonly subjectId?: string;
  readonly fairPriceCents: number;
  readonly relationshipScore?: number;
  readonly openedYearIndex: number;
  readonly openedDay: number;
}

/** Structured negotiation round input exchanged between negotiation callers. */
export interface NegotiationRoundInput {
  readonly session: NegotiationSessionState;
  readonly profile: NegotiationProfile;
  readonly fairPriceCents: number;
  readonly priceCents: number;
  readonly quantity?: number;
  readonly unit?: string;
  readonly terms?: Readonly<Record<string, string | number | boolean>>;
  readonly yearIndex: number;
  readonly day: number;
  /** A fresh clear contract review gives a bounded legal-leverage concession. */
  readonly legalReviewClear?: boolean;
}

/** Structured negotiation round result exchanged between negotiation callers. */
export interface NegotiationRoundResult {
  readonly session: NegotiationSessionState;
  readonly code: 'ACCEPTED' | 'COUNTERED' | 'REFUSED' | 'EXPIRED' | 'INVALID';
  readonly counterOfferCents?: number;
}

/** Session with the caller-independent price and run seed persisted at open. */
export interface PersistedNegotiationSession extends NegotiationSessionState {
  readonly fairPriceCents?: number;
  /** Resolved engine mark (grade-adjusted spot quote when a lot is subject). */
  readonly markCents?: number;
  readonly runSeed?: string;
  /** Catalog-derived relationship factor resolved at open; never caller-set. */
  readonly relationshipFactor?: number;
  /**
   * The active catalog negotiation profile's published terms, persisted at open
   * so observation publishes the concession schedule and reservation spread the
   * counterparty actually plays. The seeded reservation price stays hidden.
   */
  readonly profileTerms?: NegotiationProfileTerms;
}

/** Published terms of the negotiation profile a session was opened against. */
export interface NegotiationProfileTerms {
  readonly maxRounds: number;
  readonly initialConcessionPct: number;
  readonly perRoundConcessionPct: number;
  readonly relationshipWeightPct: number;
  readonly reservationSpreadPct: number;
  readonly expiryDays: number;
}

/** Max multiple of the engine mark allowed when a negotiated sale settles. */
const NEGOTIATED_SALE_MAX_PRICE_MULTIPLE = 2;
/** Min multiple of the engine mark allowed when a negotiated sale settles. */
const NEGOTIATED_SALE_MIN_PRICE_MULTIPLE = 0.5;

/** Published settlement band around the engine mark for a negotiated sale. */
export interface NegotiatedSaleBand {
  readonly minCents: number;
  readonly maxCents: number;
  readonly minMultiple: number;
  readonly maxMultiple: number;
}

/**
 * Returns the published settlement band around a positive engine mark.
 * Purpose: the desk and the settlement gate read one band instead of
 * re-deriving the multiples. Owner: engine/negotiation.ts. Sync: the
 * multiples above are the only authority; a non-positive mark publishes no
 * band rather than a guessed range.
 */
export function negotiatedSaleBand(
  markCents: number,
): NegotiatedSaleBand | null {
  if (!Number.isFinite(markCents) || markCents <= 0) return null;
  return {
    minCents: Math.max(
      1,
      Math.floor(markCents * NEGOTIATED_SALE_MIN_PRICE_MULTIPLE),
    ),
    maxCents: Math.ceil(markCents * NEGOTIATED_SALE_MAX_PRICE_MULTIPLE),
    minMultiple: NEGOTIATED_SALE_MIN_PRICE_MULTIPLE,
    maxMultiple: NEGOTIATED_SALE_MAX_PRICE_MULTIPLE,
  };
}

/** Checks an agreed price against the published engine-mark settlement band. */
export function negotiatedSalePriceWithinBand(
  markCents: number,
  priceCents: number,
): boolean {
  if (!Number.isSafeInteger(priceCents) || priceCents <= 0) return false;
  const band = negotiatedSaleBand(markCents);
  if (band === null) return false;
  return priceCents >= band.minCents && priceCents <= band.maxCents;
}

/** Output subjects are sold by the farmer; every other subject is paid for. */
export function negotiationDirection(
  subjectKind: NegotiationSessionState['subjectKind'],
): NegotiationDirection {
  return subjectKind === 'output' ? 'farmer_sells' : 'farmer_buys';
}

/** Adds whole days to a crop-year date using the canonical 365-day year. */
function addDays(
  yearIndex: number,
  day: number,
  days: number,
): { readonly yearIndex: number; readonly day: number } {
  const absolute = yearIndex * 365 + (day - 1) + days;
  return {
    yearIndex: Math.floor(absolute / 365),
    day: (absolute % 365) + 1,
  };
}

/** Lower bound of the published relationship-factor band. */
export const RELATIONSHIP_FACTOR_MIN = 0.5;
/** Upper bound of the published relationship-factor band. */
export const RELATIONSHIP_FACTOR_MAX = 1.5;

/**
 * Relationship factor derived from the catalog profile's published weight.
 * The `0..100` weight comes from the catalog profile; the result is clamped to
 * the published band above so spreads and concessions are catalog-reproducible.
 * It decreases as standing rises, so the visible opening concession shrinks for
 * a trusted counterparty. The hidden reservation spread uses the inverse
 * factor (`RELATIONSHIP_FACTOR_MIN + RELATIONSHIP_FACTOR_MAX - factor`) so a
 * higher score always favours the farmer on both sides of the deal.
 */
export function negotiationRelationshipFactor(
  profile: NegotiationProfile,
  relationshipScore: number,
): number {
  const score = Math.max(0, Math.min(100, relationshipScore));
  const weight =
    Math.max(0, Math.min(100, profile.relationship_weight_pct)) / 100;
  const factor = 1 - weight * ((score - 50) / 50) * 0.5;
  return (
    Math.round(
      Math.max(
        RELATIONSHIP_FACTOR_MIN,
        Math.min(RELATIONSHIP_FACTOR_MAX, factor),
      ) * 1000,
    ) / 1000
  );
}

/** Returns the hidden seeded walk-away price for the counterparty. */
export function seededReservationPriceCents(input: {
  readonly seed: string;
  readonly sessionId: string;
  readonly profile: NegotiationProfile;
  readonly subjectKind: NegotiationSessionState['subjectKind'];
  readonly fairPriceCents: number;
  readonly relationshipScore?: number;
  readonly openedDay: number;
}): number {
  if (!Number.isFinite(input.fairPriceCents) || input.fairPriceCents <= 0) {
    throw new RangeError('fair price must be finite and positive');
  }
  const score = Math.max(0, Math.min(100, input.relationshipScore ?? 50));
  const relationshipFactor = negotiationRelationshipFactor(
    input.profile,
    score,
  );
  // The opening concession shrinks as standing rises (lower factor is a
  // better visible quote). The hidden reservation spread must move the same
  // way for the farmer, so it uses the inverse of that factor: a high-standing
  // seller accepts a lower minimum and a high-standing buyer pays a higher
  // maximum.
  const reservationRelationshipFactor =
    RELATIONSHIP_FACTOR_MIN + RELATIONSHIP_FACTOR_MAX - relationshipFactor;
  const spread =
    (input.profile.reservation_spread_pct / 100) *
    reservationRelationshipFactor;
  const noise =
    (uniform(
      input.seed,
      'negotiation',
      input.openedDay,
      `${input.sessionId}:reservation`,
      0,
    ) -
      0.5) *
    spread *
    0.4;
  const direction = negotiationDirection(input.subjectKind);
  const effectiveSpread = direction === 'farmer_buys' ? -spread : spread;
  return Math.max(
    1,
    Math.round(input.fairPriceCents * (1 + effectiveSpread + noise)),
  );
}

/** Returns the counterparty's opening quote before any farmer offer. */
export function openingCounterQuoteCents(input: {
  readonly seed: string;
  readonly sessionId: string;
  readonly profile: NegotiationProfile;
  readonly subjectKind: NegotiationSessionState['subjectKind'];
  readonly fairPriceCents: number;
  readonly relationshipScore?: number;
  readonly openedDay: number;
}): number {
  const score = Math.max(0, Math.min(100, input.relationshipScore ?? 50));
  const relationshipFactor = negotiationRelationshipFactor(
    input.profile,
    score,
  );
  const concession =
    (input.profile.initial_concession_pct / 100) * relationshipFactor;
  const noise =
    (uniform(
      input.seed,
      'negotiation',
      input.openedDay,
      `${input.sessionId}:opening`,
      0,
    ) -
      0.5) *
    concession *
    0.5;
  const direction = negotiationDirection(input.subjectKind);
  const sign = direction === 'farmer_buys' ? 1 : -1;
  return Math.max(
    1,
    Math.round(input.fairPriceCents * (1 + sign * (concession + noise))),
  );
}

const COUNTER_CONCESSION_JITTER_FRACTION = 0.5;
const ACCEPTANCE_TOLERANCE_PCT = 0.02;
const ACCEPTANCE_TOLERANCE_MIN_CENTS = 2;
const LEGAL_REVIEW_ACCEPTANCE_BONUS_PCT = 0.01;
const LEGAL_REVIEW_CONCESSION_BONUS_FRACTION = 0.05;

function jitteredCounterConcession(
  input: {
    readonly seed: string;
    readonly sessionId: string;
    readonly profile: NegotiationProfile;
    readonly openedDay: number;
  },
  round: number,
): number {
  const base = Math.max(
    0,
    Math.min(0.95, input.profile.per_round_concession_pct / 100),
  );
  const draw = uniform(
    input.seed,
    'negotiation',
    input.openedDay,
    `${input.sessionId}:counter:${round}`,
    0,
  );
  return Math.max(
    0,
    Math.min(
      0.95,
      base * (1 + (draw - 0.5) * 2 * COUNTER_CONCESSION_JITTER_FRACTION),
    ),
  );
}

function counterConcessionProgress(
  input: {
    readonly seed: string;
    readonly sessionId: string;
    readonly profile: NegotiationProfile;
    readonly openedDay: number;
  },
  round: number,
): number {
  let remaining = 1;
  for (let step = 2; step <= round; step += 1) {
    remaining *= 1 - jitteredCounterConcession(input, step);
  }
  return Math.min(1, 1 - remaining);
}

/** Computes the counterparty quote after `round` concessions. */
export function counterQuoteForRound(input: {
  readonly seed: string;
  readonly sessionId: string;
  readonly profile: NegotiationProfile;
  readonly subjectKind: NegotiationSessionState['subjectKind'];
  readonly fairPriceCents: number;
  readonly relationshipScore?: number;
  readonly openedDay: number;
  readonly round: number;
  readonly legalReviewClear?: boolean;
}): number {
  const opening = openingCounterQuoteCents(input);
  const reservation = seededReservationPriceCents(input);
  if (input.round <= 1) return opening;
  const baseProgress = counterConcessionProgress(input, input.round);
  const progress =
    input.legalReviewClear === true
      ? Math.min(
          1,
          baseProgress +
            (1 - baseProgress) * LEGAL_REVIEW_CONCESSION_BONUS_FRACTION,
        )
      : baseProgress;
  return Math.round(opening + (reservation - opening) * progress);
}

function negotiationAcceptancePriceCents(input: {
  readonly seed: string;
  readonly sessionId: string;
  readonly subjectKind: NegotiationSessionState['subjectKind'];
  readonly reservationPriceCents: number;
  readonly openedDay: number;
  readonly round: number;
  readonly legalReviewClear?: boolean;
}): number {
  const draw = uniform(
    input.seed,
    'negotiation',
    input.openedDay,
    `${input.sessionId}:acceptance:${input.round}`,
    0,
  );
  const tolerancePct =
    ACCEPTANCE_TOLERANCE_PCT +
    (input.legalReviewClear === true ? LEGAL_REVIEW_ACCEPTANCE_BONUS_PCT : 0);
  const tolerance =
    ACCEPTANCE_TOLERANCE_MIN_CENTS +
    Math.floor(input.reservationPriceCents * tolerancePct * draw);
  return negotiationDirection(input.subjectKind) === 'farmer_buys'
    ? Math.max(1, input.reservationPriceCents - tolerance)
    : input.reservationPriceCents + tolerance;
}

// @lat: [[enterprise-economics#Enterprise economics#Options and negotiation]]
/** Creates a seeded, bounded negotiation session with a hidden reservation price. */
export function createNegotiationSession(
  input: NegotiationOpenInput,
): PersistedNegotiationSession {
  if (
    !Number.isSafeInteger(input.openedYearIndex) ||
    input.openedYearIndex < 0
  ) {
    throw new RangeError('opened year index must be a non-negative integer');
  }
  if (
    !Number.isSafeInteger(input.openedDay) ||
    input.openedDay < 1 ||
    input.openedDay > 365
  ) {
    throw new RangeError('opened day must be an integer from 1 to 365');
  }
  const expiry = addDays(
    input.openedYearIndex,
    input.openedDay,
    input.profile.expiry_days,
  );
  const relationshipScore = Math.max(
    0,
    Math.min(100, input.relationshipScore ?? 50),
  );
  const reservationPriceCents = seededReservationPriceCents({
    seed: input.seed,
    sessionId: input.sessionId,
    profile: input.profile,
    subjectKind: input.subjectKind,
    fairPriceCents: input.fairPriceCents,
    relationshipScore,
    openedDay: input.openedDay,
  });
  const counterpartyKind: NegotiationSessionState['counterpartyKind'] =
    input.subjectKind === 'lease'
      ? 'landlord'
      : input.profile.counterparty_kind;
  return {
    id: input.sessionId,
    counterpartyId: input.counterpartyId,
    counterpartyKind,
    subjectKind: input.subjectKind,
    ...(input.subjectId === undefined ? {} : { subjectId: input.subjectId }),
    fairPriceCents: input.fairPriceCents,
    markCents: input.fairPriceCents,
    runSeed: input.seed,
    status: 'open',
    openedYearIndex: input.openedYearIndex,
    openedDay: input.openedDay,
    expiresYearIndex: expiry.yearIndex,
    expiresDay: expiry.day,
    maxRounds: input.profile.max_rounds,
    reservationPriceCents,
    relationshipScore,
    relationshipFactor: negotiationRelationshipFactor(
      input.profile,
      relationshipScore,
    ),
    profileTerms: {
      maxRounds: input.profile.max_rounds,
      initialConcessionPct: input.profile.initial_concession_pct,
      perRoundConcessionPct: input.profile.per_round_concession_pct,
      relationshipWeightPct: input.profile.relationship_weight_pct,
      reservationSpreadPct: input.profile.reservation_spread_pct,
      expiryDays: input.profile.expiry_days,
    },
    offers: [],
  };
}

/** Next round. */
function nextRound(session: NegotiationSessionState): number {
  const highest = session.offers.reduce(
    (round, offer) => Math.max(round, offer.round),
    0,
  );
  return highest + 1;
}

/** Is expired. */
function isExpired(
  session: NegotiationSessionState,
  yearIndex: number,
  day: number,
): boolean {
  if (
    session.expiresYearIndex === undefined ||
    session.expiresDay === undefined
  ) {
    return false;
  }
  return (
    yearIndex > session.expiresYearIndex ||
    (yearIndex === session.expiresYearIndex && day > session.expiresDay)
  );
}

/** Submits one farmer offer and returns the counterparty response. */
export function submitNegotiationOffer(
  input: NegotiationRoundInput,
): NegotiationRoundResult {
  const { session, profile } = input;
  if (
    !Number.isFinite(input.priceCents) ||
    input.priceCents <= 0 ||
    !Number.isSafeInteger(Math.round(input.priceCents))
  ) {
    return { session, code: 'INVALID' };
  }
  if (session.status !== 'open') {
    return { session, code: 'REFUSED' };
  }
  if (isExpired(session, input.yearIndex, input.day)) {
    return {
      session: { ...session, status: 'expired' },
      code: 'EXPIRED',
    };
  }
  const round = nextRound(session);
  if (round > session.maxRounds) {
    return {
      session: { ...session, status: 'refused' },
      code: 'REFUSED',
    };
  }
  const direction = negotiationDirection(session.subjectKind);
  const persisted = session as PersistedNegotiationSession;
  const runSeed = persisted.runSeed ?? 'negotiation';
  // The base price is session state: a direct engine caller must not shift
  // counterquotes by supplying its own fair price. The session persists no
  // last-counter field, so a legacy session without a fair price has no
  // engine-derived base and falls back to zero.
  const fairPriceCents = persisted.fairPriceCents ?? 0;
  const reservation =
    session.reservationPriceCents ??
    seededReservationPriceCents({
      seed: runSeed,
      sessionId: session.id,
      profile,
      subjectKind: session.subjectKind,
      fairPriceCents,
      relationshipScore: session.relationshipScore ?? 50,
      openedDay: session.openedDay,
    });
  const farmerOffer: NegotiationOfferState = {
    round,
    by: 'farmer',
    priceCents: Math.round(input.priceCents),
    ...(input.quantity === undefined ? {} : { quantity: input.quantity }),
    ...(input.unit === undefined ? {} : { unit: input.unit }),
    ...(input.terms === undefined ? {} : { terms: input.terms }),
    yearIndex: input.yearIndex,
    day: input.day,
  };
  const acceptancePriceCents = negotiationAcceptancePriceCents({
    seed: runSeed,
    sessionId: session.id,
    subjectKind: session.subjectKind,
    reservationPriceCents: reservation,
    openedDay: session.openedDay,
    round,
    legalReviewClear: input.legalReviewClear === true,
  });
  const accepted =
    direction === 'farmer_buys'
      ? farmerOffer.priceCents >= acceptancePriceCents
      : farmerOffer.priceCents <= acceptancePriceCents;
  if (accepted) {
    return {
      session: {
        ...session,
        status: 'accepted',
        offers: [...session.offers, farmerOffer],
      },
      code: 'ACCEPTED',
    };
  }
  if (round >= session.maxRounds) {
    return {
      session: {
        ...session,
        status: 'refused',
        offers: [...session.offers, farmerOffer],
      },
      code: 'REFUSED',
    };
  }
  const counterOfferCents = counterQuoteForRound({
    seed: runSeed,
    sessionId: session.id,
    profile,
    subjectKind: session.subjectKind,
    fairPriceCents,
    relationshipScore: session.relationshipScore ?? 50,
    openedDay: session.openedDay,
    round: round + 1,
    legalReviewClear: input.legalReviewClear === true,
  });
  const counterOffer: NegotiationOfferState = {
    round,
    by: 'counterparty',
    priceCents: counterOfferCents,
    yearIndex: input.yearIndex,
    day: input.day,
  };
  // A conceded round builds bounded relationship capital. The counterquote
  // above used the pre-round score, so the increment only affects later rounds.
  const relationshipScore = Math.min(
    100,
    (session.relationshipScore ?? 50) + 2,
  );
  const updatedSession: PersistedNegotiationSession = {
    ...session,
    relationshipScore,
    relationshipFactor: negotiationRelationshipFactor(
      profile,
      relationshipScore,
    ),
    offers: [...session.offers, farmerOffer, counterOffer],
  };
  return {
    session: updatedSession,
    code: 'COUNTERED',
    counterOfferCents,
  };
}

/** Returns the farmer's last offer when a session has been accepted. */
export function negotiationAcceptedOffer(
  session: NegotiationSessionState,
): NegotiationOfferState | null {
  if (session.status !== 'accepted') return null;
  for (let index = session.offers.length - 1; index >= 0; index -= 1) {
    const offer = session.offers[index];
    if (offer !== undefined && offer.by === 'farmer') {
      return offer;
    }
  }
  return null;
}

// @lat: [[tool-domains#Tool domains#Negotiation session redaction#Public negotiation sessions]]
/** Returns the agreed price when a session has been accepted. */
export function negotiationAgreedPriceCents(
  session: NegotiationSessionState,
): number | null {
  return negotiationAcceptedOffer(session)?.priceCents ?? null;
}

export function reopenNegotiationSession(
  session: NegotiationSessionState,
  profile: NegotiationProfile,
  yearIndex: number,
  day: number,
): PersistedNegotiationSession | null {
  if (
    !Number.isSafeInteger(yearIndex) ||
    yearIndex < 0 ||
    !Number.isSafeInteger(day) ||
    day < 1 ||
    day > 365
  ) {
    throw new RangeError('reopen date must be a valid crop-year date');
  }
  if (
    !['expired', 'refused', 'withdrawn'].includes(session.status) ||
    session.note === 'settled'
  ) {
    return null;
  }
  const persisted = session as PersistedNegotiationSession;
  const fairPriceCents = persisted.fairPriceCents ?? 0;
  if (!Number.isFinite(fairPriceCents) || fairPriceCents <= 0) return null;
  const relationshipScore = Math.max(
    0,
    Math.min(100, session.relationshipScore ?? 50),
  );
  // Re-seed from the reopen day instead of reusing the persisted value:
  // otherwise repeated reopens keep the same hidden threshold while resetting
  // the offer history, letting a caller bisect the reservation to the cent.
  const reservationPriceCents = seededReservationPriceCents({
    seed: persisted.runSeed ?? 'negotiation',
    sessionId: session.id,
    profile,
    subjectKind: session.subjectKind,
    fairPriceCents,
    relationshipScore,
    openedDay: day,
  });
  const expiry = addDays(yearIndex, day, profile.expiry_days);
  return {
    ...session,
    id: session.id,
    status: 'open',
    openedYearIndex: yearIndex,
    openedDay: day,
    expiresYearIndex: expiry.yearIndex,
    expiresDay: expiry.day,
    maxRounds: profile.max_rounds,
    reservationPriceCents,
    relationshipScore,
    relationshipFactor: negotiationRelationshipFactor(
      profile,
      relationshipScore,
    ),
    offers: [],
    note: 'reopened',
  };
}

/**
 * Walks away from an open negotiation. Purpose: the player can end a session
 * without settling or burning the buyer; the relationship score and offer
 * history are kept so `reopen_negotiation` can resume under the same id.
 * Owner: engine/negotiation.ts. Sync: `withdrawn` is an accepted session
 * status and reopen treats it like expired or refused.
 */
export function withdrawNegotiationSession(
  session: NegotiationSessionState,
): NegotiationSessionState {
  if (session.status !== 'open') return session;
  return { ...session, status: 'withdrawn', note: 'withdrawn' };
}

/** Expires an open or accepted session once its published window has passed. */
export function expireNegotiationSession(
  session: NegotiationSessionState,
  yearIndex: number,
  day: number,
): NegotiationSessionState {
  if (session.note === 'settled') return session;
  if (session.status !== 'open' && session.status !== 'accepted') {
    return session;
  }
  if (!isExpired(session, yearIndex, day)) return session;
  return { ...session, status: 'expired' };
}

/** Expires every live session whose offer window has passed. */
export function expireNegotiationSessions(
  sessions: readonly NegotiationSessionState[] | undefined,
  yearIndex: number,
  day: number,
): readonly NegotiationSessionState[] {
  return (sessions ?? []).map((session) =>
    expireNegotiationSession(session, yearIndex, day),
  );
}
