/**
 * Per-counterparty reputation graph: a bounded 0..100 score separate from the
 * financial `standingRating`. Nothing here is valued into NAV; it only changes
 * prices, terms and access.
 */
import type { SimClock } from './clock.ts';
import type {
  CounterpartyReputationState,
  FarmState,
  ReputationEvent,
  ReputationState,
} from './state/types.ts';

// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
/** Well-known counterparty keys used by the shipped tool surface. */
export const COUNTERPARTY = {
  elevator: 'elevator',
  /**
   * Named buyer-staff contact at the local elevator. Purpose: gives `buyer`
   * negotiations a concrete counterparty whose standing is the elevator's,
   * instead of the unseeded abstract `'buyer'` key. Owner: community/reputation;
   * Sync: must match the `buyer_contact_id` on `spot_elevator` in the market
   * catalog and be pre-seeded through `Object.values(COUNTERPARTY)`.
   */
  elevatorStaff: 'elevator-staff',
  processor: 'processor',
  landlord: 'landlord',
  vet: 'vet',
  agronomist: 'agronomist',
  cropConsultant: 'crop_consultant',
  nutritionist: 'nutritionist',
  contractor: 'contractor',
  beekeeper: 'beekeeper',
  workers: 'workers',
  regulator: 'regulator',
  coop: 'coop',
  /** Ranked co-op buyer id; the delivery standing authority for co-op sales. */
  coopContract: 'coop_contract',
  inputSupplier: 'input_supplier',
} as const;

/** Named reputation counterparty variant used across reputation. */
export type ReputationCounterparty =
  (typeof COUNTERPARTY)[keyof typeof COUNTERPARTY];

/**
 * Per-day regulator violation marks, keyed by kind and absolute run day, so the
 * second writer of one missed obligation cannot apply a second hit.
 */
interface ViolationHitMark {
  readonly day: number;
  readonly hit: number;
}

type ReputationWithViolationMarks = ReputationState & {
  readonly violationMarks?: Readonly<Record<string, ViolationHitMark>>;
};

/** Absolute run day used by the one-hit-per-violation seam. */
function reputationAbsoluteDay(clock: SimClock): number {
  return clock.yearIndex * 365 + clock.day;
}

/** Neutral starting score for a counterparty with no history. */
export const DEFAULT_REPUTATION_SCORE = 50;

/**
 * Reputation key used for lender defaults.
 * Purpose: credit defaults need a stable reader/writer key that is created on
 * first write, so an untouched farm keeps its seeded reputation graph and its
 * golden state snapshot. Owner: reputation domain. Sync: readers must use this
 * exact key; it is deliberately not pre-seeded by createReputationState.
 */
export const LENDER_REPUTATION_KEY = 'lender';

/**
 * Reputation key used for the ecosystem credit registry. Purpose: a
 * permanence clawback is a registry consequence, not a processor one, so it
 * must not dent the processor buyer standing or the sale prices that read it.
 * Written through `adjustReputation` so a first write seeds neutral (50).
 */
export const ECOSYSTEM_REGISTRY_REPUTATION_KEY = 'ecosystem_registry';

/** Records an ecosystem-registry standing change through the bounded graph. */
export function recordEcosystemRegistryStanding(
  state: FarmState,
  delta: number,
  reason: string,
): FarmState {
  return adjustReputation(
    state,
    ECOSYSTEM_REGISTRY_REPUTATION_KEY,
    delta,
    reason,
    state.clock,
  );
}

/** Shared reputation min score constant used across reputation calculations. */
export const REPUTATION_MIN_SCORE = 0;
/** Shared reputation max score constant used across reputation calculations. */
export const REPUTATION_MAX_SCORE = 100;

/** Bounded per-counterparty standing history retained newest-first. */
export const MAX_REPUTATION_EVENTS = 50;

/**
 * Cumulative settled-sale revenue that earns one reputation milestone. Fifty
 * thousand cents of revenue earns the two historical points (2 × 25,000c), so
 * a 50,000c sale still awards +2 while splitting one lot into many small
 * tickets cannot exceed the daily cap below.
 */
export const SALE_REPUTATION_MILESTONE_CENTS = 25_000;

/** Maximum sale-reputation points one counterparty can earn per day. */
export const MAX_SALE_REPUTATION_GAIN_PER_DAY = 2;

/** Reputation bands surfaced to the agent. */
export type ReputationBand =
  | 'trusted'
  | 'good'
  | 'neutral'
  | 'watch'
  | 'blacklisted';

/** Published minimum score for the trusted buyer band. */
export const REPUTATION_TRUSTED_MIN_SCORE = 85;

/** Maps a 0..100 score to its published band. */
export function reputationBand(score: number): ReputationBand {
  const bounded = clampScore(score);
  if (bounded >= REPUTATION_TRUSTED_MIN_SCORE) return 'trusted';
  if (bounded >= 65) return 'good';
  if (bounded >= 35) return 'neutral';
  if (bounded >= 15) return 'watch';
  return 'blacklisted';
}

/** Price multiplier applied by a counterparty from its reputation score. */
export function reputationPriceMultiplier(score: number): number {
  // Neutral (50) is exactly 1.0; the band spans -5%..+5% at the extremes.
  return Math.round((0.95 + clampScore(score) / 1000) * 1000) / 1000;
}

/** Credit/term multiplier: better reputation earns slightly friendlier terms. */
export function reputationTermsMultiplier(score: number): number {
  return Math.round((0.9 + clampScore(score) / 500) * 1000) / 1000;
}

// @lat: [[marketing-channels#Marketing channels#Input market quote derivation#Product quote]]
/**
 * Service-fee multiplier a purchased service earns from standing: better standing
 * lowers what the farm pays (the sale side raises what it receives). Neutral 50
 * yields exactly 1, and callers can never supply a score.
 */
export function reputationServiceFeeMultiplier(score: number): number {
  return Math.round((2 - reputationPriceMultiplier(score)) * 1000) / 1000;
}

/** Returns a fresh neutral record. */
export function defaultCounterpartyReputation(): CounterpartyReputationState {
  return {
    score: DEFAULT_REPUTATION_SCORE,
    defaults: 0,
    violations: 0,
    lastUpdateYearIndex: 0,
    lastUpdateDay: 1,
    lastReason: 'no history',
  };
}

/** Reads a counterparty record, falling back to neutral when unseen. */
export function getCounterpartyReputation(
  state: FarmState,
  counterpartyId: string,
): CounterpartyReputationState {
  const key =
    counterpartyId === COUNTERPARTY.landlord
      ? landlordReputationKey(state)
      : counterpartyId;
  return (
    state.reputation?.counterparties[key] ?? defaultCounterpartyReputation()
  );
}

/** Returns the reputation score for a counterparty (neutral when unseen). */
export function getReputationScore(
  state: FarmState,
  counterpartyId: string,
): number {
  return getCounterpartyReputation(state, counterpartyId).score;
}

/**
 * Single reputation key for a lease's landlord standing, unifying the abstract
 * `landlord` key with the legacy `lease:<id>` key. Must match `LeaseAgreement.landlordId`.
 */
export function landlordReputationKey(
  state: FarmState,
  leaseId?: string,
): string {
  const agreements = state.leases?.agreements ?? [];
  if (leaseId === undefined) {
    // NAV and generic readers have no lease argument; resolve the named lessor
    // of the first active agreement so the priced bucket cannot silently read
    // a terminated lease while every lease writer uses the named id.
    const active = agreements.find(
      (agreement) => agreement.terminated !== true,
    );
    return active?.landlordId ?? COUNTERPARTY.landlord;
  }
  const lease = agreements.find((candidate) => candidate.leaseId === leaseId);
  return lease?.landlordId ?? COUNTERPARTY.landlord;
}

/** State-backed score and the price/terms multipliers it earns a counterparty. */
export function counterpartyReputationMultipliers(
  state: FarmState,
  counterpartyId: string,
): { readonly score: number; readonly price: number; readonly terms: number } {
  const score = getReputationScore(state, counterpartyId);
  return {
    score,
    price: reputationPriceMultiplier(score),
    terms: reputationTermsMultiplier(score),
  };
}

/** Deterministic unique event id for one standing write. */
function reputationEventId(
  counterpartyId: string,
  existing: readonly ReputationEvent[],
  clock: SimClock,
  eventKey: string | undefined,
): string {
  if (typeof eventKey === 'string' && eventKey.length > 0) {
    return eventKey;
  }
  const prefix = `rep-${clock.yearIndex}-${clock.day}-${counterpartyId}-`;
  let highest = 0;
  for (const event of existing) {
    if (!event.id.startsWith(prefix)) continue;
    const suffix = Number(event.id.slice(prefix.length));
    if (Number.isSafeInteger(suffix) && suffix > highest) highest = suffix;
  }
  return `${prefix}${highest + 1}`;
}

/**
 * Adjusts one counterparty's reputation. Deterministic, bounded, and never
 * driven by wall-clock time or tool failures. Every write appends a bounded
 * newest-first event record carrying a unique id so replay attribution does
 * not rely on the overwritten `lastReason` alone.
 */
export function adjustReputation(
  state: FarmState,
  counterpartyId: string,
  delta: number,
  reason: string,
  clock: SimClock = state.clock,
  eventKey?: string,
): FarmState {
  if (typeof counterpartyId !== 'string' || counterpartyId.length === 0) {
    throw new TypeError('counterparty id must be a non-empty string');
  }
  if (!Number.isFinite(delta)) {
    throw new RangeError('reputation delta must be finite');
  }
  if (counterpartyId === COUNTERPARTY.regulator && delta < 0) {
    const marks =
      (state.reputation as ReputationWithViolationMarks | undefined)
        ?.violationMarks ?? {};
    const day = reputationAbsoluteDay(clock);
    const violationPrefix = 'violation: ';
    const bareReason = reason.startsWith(violationPrefix)
      ? reason.slice(violationPrefix.length)
      : reason;
    const alreadyCharged = Object.entries(marks).some(
      ([kind, mark]) =>
        mark.day === day &&
        (bareReason === kind || bareReason.startsWith(`${kind} `)),
    );
    if (alreadyCharged) return state;
  }
  const current = getCounterpartyReputation(state, counterpartyId);
  const nextScore = clampScore(current.score + Math.round(delta));
  const regulatorViolation =
    counterpartyId === COUNTERPARTY.regulator &&
    delta < 0 &&
    reason.startsWith('violation:');
  const violationDelta = regulatorViolation ? 1 : 0;
  const existingEvents = current.events ?? [];
  const eventId = reputationEventId(
    counterpartyId,
    existingEvents,
    clock,
    eventKey,
  );
  const events = existingEvents.some((event) => event.id === eventId)
    ? existingEvents
    : [
        {
          id: eventId,
          delta: Math.round(delta),
          reason,
          yearIndex: clock.yearIndex,
          day: clock.day,
        },
        ...existingEvents,
      ].slice(0, MAX_REPUTATION_EVENTS);
  const next: CounterpartyReputationState = {
    ...current,
    score: nextScore,
    defaults: current.defaults + (reason.includes('default') ? 1 : 0),
    violations: current.violations + violationDelta,
    lastUpdateYearIndex: clock.yearIndex,
    lastUpdateDay: clock.day,
    lastReason: reason,
    ...(events.length > 0 ? { events } : {}),
  };
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [counterpartyId]: next,
      },
    },
  };
}

/**
 * Records a completed sale: buyers remember reliable sellers favourably, but
 * sale standing is earned per cumulative revenue milestone and capped per day
 * so splitting one lot into many partial settlements cannot farm the score.
 */
export function recordSaleReputation(
  state: FarmState,
  counterpartyId: string,
  revenueCents: number,
  eventKey?: string,
): FarmState {
  const clock = state.clock;
  const current = getCounterpartyReputation(state, counterpartyId);
  const revenue = Number.isFinite(revenueCents)
    ? Math.max(0, Math.round(revenueCents))
    : 0;
  const before = current.saleRevenueCents ?? 0;
  const after = before + revenue;
  const milestones =
    Math.floor(after / SALE_REPUTATION_MILESTONE_CENTS) -
    Math.floor(before / SALE_REPUTATION_MILESTONE_CENTS);
  const sameDay =
    current.lastSaleGainYearIndex === clock.yearIndex &&
    current.lastSaleGainDay === clock.day;
  const priorGain = sameDay ? (current.lastSaleGainPoints ?? 0) : 0;
  const gain = Math.max(
    0,
    Math.min(milestones, MAX_SALE_REPUTATION_GAIN_PER_DAY - priorGain),
  );
  const adjusted = adjustReputation(
    state,
    counterpartyId,
    gain,
    'sale settled',
    clock,
    eventKey,
  );
  const record =
    adjusted.reputation?.counterparties[counterpartyId] ??
    getCounterpartyReputation(adjusted, counterpartyId);
  return {
    ...adjusted,
    reputation: {
      counterparties: {
        ...(adjusted.reputation?.counterparties ?? {}),
        [counterpartyId]: {
          ...record,
          saleRevenueCents: after,
          lastSaleGainYearIndex: clock.yearIndex,
          lastSaleGainDay: clock.day,
          lastSaleGainPoints: priorGain + gain,
        },
      },
    },
  };
}

/** Records a contract default; buyers blacklist repeat offenders. */
export function recordDefaultReputation(
  state: FarmState,
  counterpartyId: string,
  lostCents: number,
): FarmState {
  const hit = lostCents > 100_000 ? 30 : 25;
  const charged = adjustReputation(
    state,
    counterpartyId,
    -hit,
    'forward contract defaulted',
  );
  const record = charged.reputation?.counterparties[counterpartyId];
  if (record === undefined) return charged;
  return {
    ...charged,
    reputation: {
      counterparties: {
        ...(charged.reputation?.counterparties ?? {}),
        [counterpartyId]: {
          ...record,
          defaultPenaltyPoints: (record.defaultPenaltyPoints ?? 0) + hit,
        },
      },
    },
  };
}

/** Records a regulator-visible rule cut. Severity scales the hit. */
export function recordViolationReputation(
  state: FarmState,
  violationKind: string,
  severe = false,
  clock: SimClock = state.clock,
): FarmState {
  const hit = severe ? 12 : 4;
  const charged = adjustReputation(
    state,
    COUNTERPARTY.regulator,
    -hit,
    `violation: ${violationKind}`,
    clock,
  );
  const reputation = charged.reputation as ReputationWithViolationMarks;
  const marked: ReputationWithViolationMarks = {
    ...reputation,
    violationMarks: {
      ...(reputation.violationMarks ?? {}),
      [violationKind]: { day: reputationAbsoluteDay(clock), hit },
    },
  };
  return { ...charged, reputation: marked as ReputationState };
}

/**
 * Single authority for processor standing: every processor-facing consequence
 * writes the same keyed record through the bounded `adjustReputation`, so callers
 * cannot bypass the score.
 */
export function recordProcessorStanding(
  state: FarmState,
  delta: number,
  reason: string,
  processorId?: string,
): FarmState {
  const key = processorReputationKey(processorId);
  if (key === COUNTERPARTY.processor) {
    return adjustReputation(state, key, delta, reason);
  }
  const baseline =
    state.reputation?.counterparties[key] ??
    state.reputation?.counterparties[COUNTERPARTY.processor] ??
    defaultCounterpartyReputation();
  const seeded: FarmState = {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [key]: baseline,
      },
    },
  };
  return adjustReputation(
    adjustReputation(seeded, key, delta, reason, state.clock),
    COUNTERPARTY.processor,
    delta,
    reason,
    state.clock,
  );
}

export function processorReputationKey(processorId?: string): string {
  return typeof processorId === 'string' && processorId.length > 0
    ? `${COUNTERPARTY.processor}:${processorId}`
    : COUNTERPARTY.processor;
}

export function resolveProcessorReputationKey(
  state: FarmState,
  processorId?: string,
): string {
  const key = processorReputationKey(processorId);
  if (key === COUNTERPARTY.processor) return key;
  return state.reputation?.counterparties[key] === undefined
    ? COUNTERPARTY.processor
    : key;
}

export function getProcessorReputationScore(
  state: FarmState,
  processorId?: string,
): number {
  return getReputationScore(
    state,
    resolveProcessorReputationKey(state, processorId),
  );
}

export function inputSupplierReputationKey(supplierId?: string): string {
  return typeof supplierId === 'string' && supplierId.length > 0
    ? `input_supplier:${supplierId}`
    : COUNTERPARTY.inputSupplier;
}

export function getInputSupplierReputationScore(
  state: FarmState,
  supplierId?: string,
): number {
  const key = inputSupplierReputationKey(supplierId);
  if (state.reputation?.counterparties[key] === undefined) {
    return getReputationScore(state, COUNTERPARTY.inputSupplier);
  }
  return getReputationScore(state, key);
}

/**
 * Single authority for input-supplier standing. Purpose: a settled or
 * cancelled purchase writes the same key the availability and price readers
 * use, so a supplier cannot be credited without a real order. Owner:
 * reputation domain. Sync: per-supplier activity writes only the resolved
 * key; readers fall back to the legacy shared key only when no per-supplier
 * record exists.
 */
export function recordInputSupplierStanding(
  state: FarmState,
  delta: number,
  reason: string,
  supplierId?: string,
): FarmState {
  const key = inputSupplierReputationKey(supplierId);
  return adjustReputation(state, key, delta, reason, state.clock);
}

/** Records a serious welfare finding against the farm's buyer/processor. */
export function recordWelfareReputation(
  state: FarmState,
  herdId: string,
  welfareScore: number,
): FarmState {
  if (welfareScore >= 50) {
    const gain = Math.min(3, 1 + Math.floor((welfareScore - 50) / 20));
    return recordProcessorStanding(
      state,
      gain,
      `welfare standard met: ${herdId}`,
    );
  }
  return recordProcessorStanding(
    state,
    -Math.max(1, Math.round((50 - welfareScore) / 10)),
    `welfare below standard: ${herdId}`,
  );
}

/** Records a neighbour complaint; neighbours remember and price accordingly. */
export function recordCommunityReputation(
  state: FarmState,
  neighbourId: string,
  delta: number,
  reason: string,
  clock: SimClock = state.clock,
): FarmState {
  return adjustReputation(
    state,
    `neighbour:${neighbourId}`,
    delta,
    reason,
    clock,
  );
}

/** Returns a stable, sorted report of every counterparty score. */
export function reputationReport(state: FarmState): readonly {
  readonly id: string;
  readonly score: number;
  readonly band: ReputationBand;
  readonly defaults: number;
  readonly violations: number;
  readonly lastReason: string;
  readonly lastUpdateYearIndex: number;
  readonly lastUpdateDay: number;
}[] {
  const counterparties = state.reputation?.counterparties ?? {};
  return Object.keys(counterparties)
    .sort()
    .map((id) => {
      const record = counterparties[id];
      if (record === undefined) {
        throw new TypeError(`missing reputation record for ${id}`);
      }
      return {
        id,
        score: record.score,
        band: reputationBand(record.score),
        defaults: record.defaults,
        violations: record.violations,
        lastReason: record.lastReason,
        lastUpdateYearIndex: record.lastUpdateYearIndex,
        lastUpdateDay: record.lastUpdateDay,
      };
    });
}

export function regulatorStandingView(state: FarmState): {
  readonly id: string;
  readonly score: number;
  readonly band: ReputationBand;
  readonly filings: number;
  readonly openViolations: number;
  readonly nextEnablingTool: string;
} {
  const record = getCounterpartyReputation(state, COUNTERPARTY.regulator);
  const compliance = state.extendedSystems?.compliance;
  const violations = compliance?.violations ?? [];
  const uninspected = violations.filter(
    (violation) => violation.inspected !== true,
  );
  const openViolations = uninspected.length;
  return {
    id: COUNTERPARTY.regulator,
    score: record.score,
    band: reputationBand(record.score),
    filings: compliance?.filings ?? 0,
    openViolations,
    // An open violation clears through the nightly inspection and its notice,
    // not a filing (`file_report` cannot inspect a violation). With no open
    // violation the next compliance read is the nitrogen-plan status.
    nextEnablingTool: openViolations > 0 ? 'get_notices' : 'get_nmp_status',
  };
}

/** Creates an empty reputation graph with the neutral records pre-seeded. */
export function createReputationState(
  counterpartyIds: readonly string[] = Object.values(COUNTERPARTY),
): ReputationState {
  return {
    counterparties: Object.fromEntries(
      counterpartyIds.map((id) => [id, defaultCounterpartyReputation()]),
    ),
  };
}

/** Clamp score. */
function clampScore(score: number): number {
  if (!Number.isFinite(score)) return DEFAULT_REPUTATION_SCORE;
  return Math.max(
    REPUTATION_MIN_SCORE,
    Math.min(REPUTATION_MAX_SCORE, Math.round(score)),
  );
}

/** Aliases kept for callers that use shorter names. */
export const updateReputation = adjustReputation;
/** Shared get reputation constant used across reputation calculations. */
export const getReputation = getCounterpartyReputation;
/** Shared reputation score constant used across reputation calculations. */
export const reputationScore = getReputationScore;
/** Shared default reputation constant used across reputation calculations. */
export const defaultReputation = defaultCounterpartyReputation;
/** Shared price multiplier for reputation constant used across reputation calculations. */
export const priceMultiplierForReputation = reputationPriceMultiplier;
