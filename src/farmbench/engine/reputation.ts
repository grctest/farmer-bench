/**
 * Per-counterparty reputation graph: a bounded 0..100 score separate from the
 * financial `standingRating`. Nothing here is valued into NAV; it only changes
 * prices, terms and access.
 */
import type { SimClock } from './clock.ts';
import { validateRegisteredToolReference } from './enabling-tool-integrity.ts';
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
  /** Lender standing key: the credit counterparty defaults hit. */
  lender: 'lender',
} as const;

/** Named reputation counterparty variant used across reputation. */
export type ReputationCounterparty =
  (typeof COUNTERPARTY)[keyof typeof COUNTERPARTY];

/** Absolute run day used by the one-hit-per-violation seam. */
function reputationAbsoluteDay(clock: SimClock): number {
  return clock.yearIndex * 365 + clock.day;
}

/** Neutral starting score for a counterparty with no history. */
export const DEFAULT_REPUTATION_SCORE = 50;

/**
 * Reputation key used for lender defaults.
 * Purpose: credit defaults need a stable reader/writer key; it is part of the
 * published `COUNTERPARTY` map so a fresh reputation graph pre-seeds it like
 * every other shipped counterparty.
 */
export const LENDER_REPUTATION_KEY = COUNTERPARTY.lender;

/**
 * Reputation key used for the ecosystem credit registry. Purpose: a
 * permanence clawback is a registry consequence, not a processor one, so it
 * must not dent the processor buyer standing or the sale prices that read it.
 * Written through `adjustReputation` so a first write seeds neutral (50).
 */
export const ECOSYSTEM_REGISTRY_REPUTATION_KEY = 'ecosystem_registry';

/**
 * Reputation key used for the crop-insurance insurer counterparty.
 * Purpose: a fraud finding is a remembered standing consequence, so the
 * insurer's score drops and its default count increments; the contractor-side
 * adjuster service stays standing-neutral. The key is created on first write
 * (never pre-seeded) so the seeded reputation graph and the golden state
 * snapshot stay untouched. Owner: reputation domain. Sync: the fraud branch
 * of `insuranceSettlementNight` writes it through the bounded
 * `recordDefaultReputation` path and `get_insurance_status` reads it.
 */
export const CROP_INSURER_REPUTATION_KEY = 'crop_insurer';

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

/**
 * Every distinct lessor key an active lease prices. Purpose: NAV sums one
 * standing bucket per active lessor so a second lessor's standing is never
 * invisible behind the first active lease. Owner: reputation domain.
 */
export function landlordReputationKeys(state: FarmState): readonly string[] {
  const keys = new Set<string>();
  for (const agreement of state.leases?.agreements ?? []) {
    if (agreement.terminated === true) continue;
    keys.add(agreement.landlordId ?? COUNTERPARTY.landlord);
  }
  return keys.size === 0 ? [COUNTERPARTY.landlord] : [...keys];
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
  // Writes resolve the abstract `landlord` key to the same named lessor key
  // that reads use, so an adjustment can never land on a row no reader sees.
  const resolvedId =
    counterpartyId === COUNTERPARTY.landlord
      ? landlordReputationKey(state)
      : counterpartyId;
  if (resolvedId === COUNTERPARTY.regulator && delta < 0) {
    const marks = state.reputation?.violationMarks ?? {};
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
  const current = getCounterpartyReputation(state, resolvedId);
  const nextScore = clampScore(current.score + Math.round(delta));
  const regulatorViolation =
    resolvedId === COUNTERPARTY.regulator &&
    delta < 0 &&
    reason.startsWith('violation:');
  const violationDelta = regulatorViolation ? 1 : 0;
  const existingEvents = current.events ?? [];
  const eventId = reputationEventId(
    resolvedId,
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
      ...state.reputation,
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [resolvedId]: next,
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
  reason = 'forward contract defaulted',
): FarmState {
  const hit = lostCents > 100_000 ? 30 : 25;
  const charged = adjustReputation(state, counterpartyId, -hit, reason);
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
  const reputation = charged.reputation;
  if (reputation === undefined) return charged;
  const marked: ReputationState = {
    ...reputation,
    violationMarks: {
      ...(reputation.violationMarks ?? {}),
      [violationKind]: { day: reputationAbsoluteDay(clock), hit },
    },
  };
  return { ...charged, reputation: marked };
}

/**
 * Bounded positive regulator standing for a fully clean crop year. Purpose:
 * without a positive writer the regulator record is a one-way ratchet, so a
 * season with no violation recovers standing once. Owner: reputation domain.
 * Sync: keyed by a year-scoped `regulator_clean_year:<year>` marker so a
 * replay of the same year cannot credit twice.
 */
export const REGULATOR_CLEAN_YEAR_CREDIT = 2;

/** Year-scoped marker key guarding the clean-year regulator credit. */
export function regulatorCleanYearKey(yearIndex: number): string {
  return `regulator_clean_year:${yearIndex}`;
}

/**
 * Credits the published clean-year regulator standing once per crop year when
 * that year recorded no compliance violation. A year with any violation (late
 * filing, missed obligation, caught inspection, audit finding) is not clean and
 * earns nothing.
 */
export function recordRegulatorCleanYearCredit(
  state: FarmState,
  clock: SimClock = state.clock,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const marker = regulatorCleanYearKey(clock.yearIndex);
  if (applications.includes(marker)) return state;
  const yearViolations = (
    state.extendedSystems?.compliance?.violations ?? []
  ).filter((violation) => violation.yearIndex === clock.yearIndex);
  if (yearViolations.length > 0) return state;
  const credited = adjustReputation(
    state,
    COUNTERPARTY.regulator,
    REGULATOR_CLEAN_YEAR_CREDIT,
    'clean compliance year',
    clock,
  );
  return {
    ...credited,
    programsState: {
      applications: [...applications, marker],
      funds: credited.programsState?.funds ?? {},
    },
  };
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
    // A fresh supplier starts neutral; it must never inherit another
    // supplier's activity through the legacy shared record.
    return DEFAULT_REPUTATION_SCORE;
  }
  return getReputationScore(state, key);
}

/**
 * Single authority for input-supplier standing. Purpose: a settled or
 * cancelled purchase writes the same key the availability and price readers
 * use, so a supplier cannot be credited without a real order. Owner:
 * reputation domain. Sync: per-supplier activity writes only the resolved
 * key; readers fall back to the neutral default when no per-supplier record
 * exists, so one supplier never inherits another's activity.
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

/**
 * Head count in one welfare delivery that earns the full band-based gain.
 * Purpose: a ten-head delivery earns the whole band gain while a one-head
 * ticket accrues a tenth, so splitting a load cannot farm the trust band.
 */
export const WELFARE_REPUTATION_HEAD_BASIS = 10;

/** Maximum welfare-reputation points one processor can gain per day. */
export const MAX_WELFARE_REPUTATION_GAIN_PER_DAY = 3;

/**
 * Records a welfare delivery outcome against the farm's buyer/processor.
 * Positive: the gain is volume-scaled (per head) and capped once per day so
 * splitting deliveries cannot farm the trust band. Negative: a below-standard
 * delivery docks once per day, so a retry cannot double-charge.
 */
export function recordWelfareReputation(
  state: FarmState,
  herdId: string,
  welfareScore: number,
  headCount: number = WELFARE_REPUTATION_HEAD_BASIS,
  processorId?: string,
): FarmState {
  const head =
    Number.isFinite(headCount) && headCount > 0 ? Math.round(headCount) : 0;
  if (head <= 0) return state;
  const clock = state.clock;
  const key = processorReputationKey(processorId);
  if (welfareScore < 50) {
    const record = getCounterpartyReputation(state, key);
    const alreadyDocked = (record.events ?? []).some(
      (event) =>
        event.yearIndex === clock.yearIndex &&
        event.day === clock.day &&
        event.reason.startsWith('welfare below standard'),
    );
    if (alreadyDocked) return state;
    return recordProcessorStanding(
      state,
      -Math.max(1, Math.round((50 - welfareScore) / 10)),
      `welfare below standard: ${herdId}`,
      processorId,
    );
  }
  const band = Math.min(3, 1 + Math.floor((welfareScore - 50) / 20));
  const record = getCounterpartyReputation(state, key);
  const priorUnits = record.welfareGainUnits ?? 0;
  const nextUnits = priorUnits + head * band;
  const earnedPoints =
    Math.floor(nextUnits / WELFARE_REPUTATION_HEAD_BASIS) -
    Math.floor(priorUnits / WELFARE_REPUTATION_HEAD_BASIS);
  const sameDay =
    record.lastWelfareGainYearIndex === clock.yearIndex &&
    record.lastWelfareGainDay === clock.day;
  const priorGain = sameDay ? (record.lastWelfareGainPoints ?? 0) : 0;
  const gain = Math.max(
    0,
    Math.min(earnedPoints, MAX_WELFARE_REPUTATION_GAIN_PER_DAY - priorGain),
  );
  const adjusted =
    gain > 0
      ? recordProcessorStanding(
          state,
          gain,
          `welfare standard met: ${herdId}`,
          processorId,
        )
      : state;
  const nextRecord =
    adjusted.reputation?.counterparties[key] ??
    getCounterpartyReputation(adjusted, key);
  return {
    ...adjusted,
    reputation: {
      counterparties: {
        ...(adjusted.reputation?.counterparties ?? {}),
        [key]: {
          ...nextRecord,
          welfareGainUnits: nextUnits,
          lastWelfareGainYearIndex: clock.yearIndex,
          lastWelfareGainDay: clock.day,
          lastWelfareGainPoints: priorGain + gain,
        },
      },
    },
  };
}

/**
 * The reputation key used to mirror a neighbour's standing in the graph.
 * Purpose: one authority for the key format so the community writer and the
 * reputation graph can never drift apart. Owner: reputation engine.
 */
export function neighbourReputationKey(neighbourId: string): string {
  return `neighbour:${neighbourId}`;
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
    neighbourReputationKey(neighbourId),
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
  // Read the landlord standing through the same named-lessor resolution as
  // every other reader: the pre-seeded abstract `landlord` row is a legacy
  // placeholder and must not appear as a second, stale landlord score.
  const activeLandlordKey = landlordReputationKey(state);
  const rawIds = Object.keys(counterparties)
    .filter(
      (id) =>
        id !== COUNTERPARTY.landlord ||
        activeLandlordKey === COUNTERPARTY.landlord,
    )
    .sort();
  const reportIds =
    activeLandlordKey !== COUNTERPARTY.landlord &&
    !rawIds.includes(activeLandlordKey)
      ? [...rawIds, activeLandlordKey].sort()
      : rawIds;
  return reportIds.map((id) => {
    const record =
      counterparties[id] ?? getCounterpartyReputation(state, activeLandlordKey);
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

/**
 * Honest next-step status for an open violation that can only clear through the
 * Night inspection lottery: it is not a registered tool, so an agent following
 * it does not chase a read-only or no-op call.
 */
export const REGULATOR_AWAITING_INSPECTION_STATUS =
  'awaiting_night_inspection';

/** Next read-only compliance read published when the regulator has no open item. */
export const REGULATOR_COMPLIANCE_READ_TOOL = 'get_nmp_status';

export function regulatorStandingView(state: FarmState): {
  readonly id: string;
  readonly score: number;
  readonly band: ReputationBand;
  readonly filings: number;
  readonly openViolations: number;
  readonly nextEnablingTool: string;
  readonly readOnlyHint: boolean;
  readonly cleanYearCredit: number;
} {
  const record = getCounterpartyReputation(state, COUNTERPARTY.regulator);
  const compliance = state.extendedSystems?.compliance;
  const violations = compliance?.violations ?? [];
  const uninspected = violations.filter(
    (violation) => violation.inspected !== true,
  );
  const openViolations = uninspected.length;
  const readReference = validateRegisteredToolReference(
    REGULATOR_COMPLIANCE_READ_TOOL,
  );
  return {
    id: COUNTERPARTY.regulator,
    score: record.score,
    band: reputationBand(record.score),
    filings: compliance?.filings ?? 0,
    openViolations,
    // An open violation clears through the nightly inspection and its notice,
    // not a tool call (`file_report` cannot inspect one, and `get_notices` is
    // read-only), so publish an honest non-tool status. With no open violation
    // the next read is the nitrogen-plan status, validated against the live
    // registry so a future rename fails closed.
    nextEnablingTool:
      openViolations > 0
        ? REGULATOR_AWAITING_INSPECTION_STATUS
        : readReference.ok
          ? readReference.tool
          : REGULATOR_AWAITING_INSPECTION_STATUS,
    readOnlyHint: openViolations === 0,
    cleanYearCredit: REGULATOR_CLEAN_YEAR_CREDIT,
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
