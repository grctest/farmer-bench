/** Defines paid information subscriptions and their published fidelity effect. */

import {
  type ActiveSubscription,
  addInfoDays,
  type InfoDate,
  infoNotExpired,
  type ScoutingFocus,
  type SubscriptionKind,
} from './info-state.ts';

/** One subscription offered to the farm. */
export interface SubscriptionDefinition {
  readonly id: string;
  readonly name: string;
  readonly kind: SubscriptionKind;
  readonly costCents: number;
  readonly setupOwnerHours: number;
  readonly durationDays: number;
  readonly noiseMultiplier: number;
  readonly coveredSourceIds: readonly string[];
  readonly lagReductionDays: number;
  readonly description: string;
}

/**
 * Published subscription catalog.
 *
 * Subscriptions are prepaid for a fixed term. They reduce noise and may waive
 * the per-visit cost of a covered advice source, but they never reveal truth.
 */
export const SUBSCRIPTION_CATALOG: readonly SubscriptionDefinition[] = [
  {
    id: 'market_news',
    name: 'Market news service',
    kind: 'market',
    costCents: 60_000,
    setupOwnerHours: 0.25,
    durationDays: 365,
    noiseMultiplier: 0.65,
    coveredSourceIds: ['market_analyst'],
    lagReductionDays: 1,
    description:
      'Daily market letter and basis commentary; waives the analyst visit fee.',
  },
  {
    id: 'weather_premium',
    name: 'Premium weather service',
    kind: 'weather',
    costCents: 18_000,
    setupOwnerHours: 0.25,
    durationDays: 365,
    noiseMultiplier: 0.6,
    coveredSourceIds: ['paid_weather_service'],
    lagReductionDays: 0,
    description:
      'Higher-resolution forecasts and alerts; waives weather-service visit fees.',
  },
  {
    id: 'agronomy_service',
    name: 'Agronomy service',
    kind: 'agronomy',
    costCents: 42_000,
    setupOwnerHours: 0.5,
    durationDays: 365,
    noiseMultiplier: 0.65,
    coveredSourceIds: ['crop_consultant'],
    lagReductionDays: 1,
    description:
      'Season-long crop scouting relationship; waives consultant visit fees.',
  },
  {
    id: 'advisory_desk',
    name: 'Farm advisory desk',
    kind: 'advisory',
    costCents: 60_000,
    setupOwnerHours: 0.5,
    durationDays: 365,
    noiseMultiplier: 0.55,
    coveredSourceIds: ['farm_lender', 'equipment_dealer'],
    lagReductionDays: 1,
    description:
      'Bundled lender, dealer and management advice with a conflict disclosure; shortens covered lender advice lag by one day.',
  },
];

/** One catalogue entry carrying the tool that purchases it. */
export interface SubscriptionCatalogueEntry extends SubscriptionDefinition {
  readonly enablingTool: 'subscribe';
}

/**
 * The published subscription catalogue with the enabling tool on each row.
 * Purpose: every surface that advertises the market has to name the same
 * `subscribe` tool, so an agent never has to guess how to buy an offer.
 */
export function subscriptionCatalogue(): readonly SubscriptionCatalogueEntry[] {
  return SUBSCRIPTION_CATALOG.map((offer) => ({
    ...offer,
    enablingTool: 'subscribe' as const,
  }));
}

const SUBSCRIPTION_BY_ID: ReadonlyMap<string, SubscriptionDefinition> = new Map(
  SUBSCRIPTION_CATALOG.map((offer) => [offer.id, offer]),
);

/** Looks up a catalog subscription or throws for an unknown id. */
export function subscriptionDefinition(
  subscriptionId: string,
): SubscriptionDefinition {
  const offer = SUBSCRIPTION_BY_ID.get(subscriptionId);
  if (offer === undefined) {
    throw new RangeError(`unknown subscription: ${subscriptionId}`);
  }
  return offer;
}

/** Builds a bounded active-subscription record from a catalog definition. */
export function createActiveSubscription(input: {
  readonly subscriptionId: string;
  readonly startedAt: InfoDate;
}): ActiveSubscription {
  const offer = subscriptionDefinition(input.subscriptionId);
  // Expiry is inclusive, so a 365-day term lasts exactly 365 calendar days.
  const expires = addInfoDays(
    input.startedAt,
    Math.max(0, offer.durationDays - 1),
  );
  return {
    subscriptionId: offer.id,
    kind: offer.kind,
    startedAt: input.startedAt,
    expiresYearIndex: expires.yearIndex,
    expiresDay: expires.day,
    costCents: offer.costCents,
    noiseMultiplier: offer.noiseMultiplier,
    coveredSourceIds: [...offer.coveredSourceIds],
    lagReductionDays: offer.lagReductionDays,
  };
}

/** Lists subscriptions that are still active on the current date. */
export function activeSubscriptions(
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
): readonly ActiveSubscription[] {
  return (subscriptions ?? []).filter(
    (subscription) =>
      subscription.cancelledAt === undefined &&
      infoNotExpired(
        {
          expiresYearIndex: subscription.expiresYearIndex,
          expiresDay: subscription.expiresDay,
        },
        current,
      ),
  );
}

export function pruneExpiredSubscriptions(
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
): readonly ActiveSubscription[] {
  return activeSubscriptions(subscriptions, current);
}

/** Whether an identical subscription is already active. */
export function hasActiveSubscription(
  subscriptions: readonly ActiveSubscription[] | undefined,
  subscriptionId: string,
  current: InfoDate,
): boolean {
  return activeSubscriptions(subscriptions, current).some(
    (subscription) => subscription.subscriptionId === subscriptionId,
  );
}

/**
 * Remaining unamortised value of active prepaid subscriptions on `current`.
 * Purpose: a prepaid feed is an asset until its term is consumed, so NAV must
 * carry the unexpired prepaid value instead of dropping by the full price on
 * purchase day. Value amortises linearly: the purchase day retains
 * `durationDays - 1` days of service, and the expiry day carries no residual
 * after that day's coverage. Cancelled records are excluded because
 * cancellation ends coverage immediately with no refund.
 */
export function prepaidSubscriptionResidualCents(
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
): number {
  const currentOrdinal = current.yearIndex * 365 + current.day;
  return activeSubscriptions(subscriptions, current).reduce(
    (total, subscription) => {
      const startedOrdinal =
        subscription.startedAt.yearIndex * 365 + subscription.startedAt.day;
      const expiresOrdinal =
        subscription.expiresYearIndex * 365 + subscription.expiresDay;
      const termDays = Math.max(1, expiresOrdinal - startedOrdinal + 1);
      const remainingDays = Math.max(
        0,
        Math.min(termDays, expiresOrdinal - currentOrdinal),
      );
      return (
        total + Math.round((subscription.costCents * remainingDays) / termDays)
      );
    },
    0,
  );
}

// @lat: [[information-programs#Information, programs, and insurance#Sensors and subscriptions]]
/** Returns the combined noise multiplier from active subscriptions. */
export function subscriptionNoiseMultiplier(
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
  kinds?: readonly SubscriptionKind[],
): number {
  let multiplier = 1;
  for (const subscription of activeSubscriptions(subscriptions, current)) {
    if (kinds !== undefined && !kinds.includes(subscription.kind)) continue;
    multiplier *= subscription.noiseMultiplier;
  }
  return Math.max(0.15, Math.min(1, multiplier));
}

/** Returns the marginal visit cost after applying covered subscriptions. */
export function advisedVisitCostCents(
  sourceId: string,
  sourceCostCents: number,
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
): number {
  const covered = isSourceCoveredBySubscription(
    subscriptions,
    current,
    sourceId,
  );
  return covered ? 0 : sourceCostCents;
}

/**
 * Whether an active subscription explicitly covers this advice source id.
 * Purpose: `coveredBySubscription` must report a paid coverage relation, not
 * whether the source simply happens to be free.
 */
export function isSourceCoveredBySubscription(
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
  sourceId: string,
): boolean {
  return activeSubscriptions(subscriptions, current).some((subscription) =>
    subscription.coveredSourceIds.includes(sourceId),
  );
}

/**
 * Returns the advice lag after the largest reduction from subscriptions that
 * actually cover this source. Purpose: a weather subscription cannot make an
 * uncovered market source timely while leaving its fee intact. Owner: this
 * module; sync: pass the resolved source id from every `get_advice` caller.
 */
export function advisedLagDays(
  lagDays: number,
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
  sourceId: string,
): number {
  const reduction = activeSubscriptions(subscriptions, current)
    .filter((subscription) => subscription.coveredSourceIds.includes(sourceId))
    .reduce(
      (maximum, subscription) =>
        Math.max(maximum, subscription.lagReductionDays),
      0,
    );
  return Math.max(0, lagDays - reduction);
}

/** Returns the scouting-noise multiplier from active subscriptions. */
export function scoutingSubscriptionMultiplier(
  subscriptions: readonly ActiveSubscription[] | undefined,
  focus: ScoutingFocus,
  current: InfoDate,
): number {
  if (focus === 'nutrient') {
    return subscriptionNoiseMultiplier(subscriptions, current, ['agronomy']);
  }
  if (focus === 'moisture') {
    return subscriptionNoiseMultiplier(subscriptions, current, ['weather']);
  }
  if (focus === 'pest' || focus === 'weed' || focus === 'stand') {
    return subscriptionNoiseMultiplier(subscriptions, current, ['agronomy']);
  }
  return 1;
}

/**
 * Multiplies noise only over active subscriptions that cover the given source.
 * Purpose: unmatched/uncovered kinds get no fidelity from an unrelated bundle.
 * Owner: this module; sync: mirrors `advisedVisitCostCents` coverage authority.
 */
function coveredNoiseMultiplier(
  subscriptions: readonly ActiveSubscription[] | undefined,
  sourceId: string,
  current: InfoDate,
  kinds: readonly SubscriptionKind[],
): number {
  const eligible = activeSubscriptions(subscriptions, current).filter(
    (subscription) =>
      subscription.coveredSourceIds.includes(sourceId) &&
      kinds.includes(subscription.kind),
  );
  const multiplier = eligible.reduce(
    (product, subscription) => product * subscription.noiseMultiplier,
    1,
  );
  return Math.max(0.15, Math.min(1, multiplier));
}

/**
 * Returns the subscription noise multiplier relevant to an advice source kind.
 * A source with no active covering subscription keeps fidelity 1; the previous
 * default branch granted `advisory` fidelity to every unmatched kind.
 */
export function adviceSubscriptionMultiplier(
  subscriptions: readonly ActiveSubscription[] | undefined,
  sourceKind: string,
  current: InfoDate,
  sourceId: string,
): number {
  if (
    activeSubscriptions(subscriptions, current).every(
      (subscription) => !subscription.coveredSourceIds.includes(sourceId),
    )
  ) {
    return 1;
  }
  if (sourceKind === 'weather_service') {
    return coveredNoiseMultiplier(subscriptions, sourceId, current, [
      'weather',
    ]);
  }
  if (sourceKind === 'analyst' || sourceKind === 'dealer') {
    return coveredNoiseMultiplier(subscriptions, sourceId, current, [
      'market',
      'advisory',
    ]);
  }
  if (sourceKind === 'lender') {
    return coveredNoiseMultiplier(subscriptions, sourceId, current, [
      'advisory',
    ]);
  }
  if (
    sourceKind === 'agronomist' ||
    sourceKind === 'extension' ||
    sourceKind === 'neighbor' ||
    sourceKind === 'neighbour'
  ) {
    return coveredNoiseMultiplier(subscriptions, sourceId, current, [
      'agronomy',
    ]);
  }
  return 1;
}
