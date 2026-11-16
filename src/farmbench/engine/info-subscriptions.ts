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
    costCents: 24_000,
    setupOwnerHours: 0.25,
    durationDays: 365,
    noiseMultiplier: 0.65,
    coveredSourceIds: ['market_analyst'],
    lagReductionDays: 0,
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
    lagReductionDays: 1,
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
    lagReductionDays: 0,
    description:
      'Bundled lender, dealer and management advice with a conflict disclosure.',
  },
];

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
  const expires = addInfoDays(input.startedAt, offer.durationDays);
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
  return (subscriptions ?? []).filter((subscription) =>
    infoNotExpired(
      {
        expiresYearIndex: subscription.expiresYearIndex,
        expiresDay: subscription.expiresDay,
      },
      current,
    ),
  );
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
  const covered = activeSubscriptions(subscriptions, current).some(
    (subscription) => subscription.coveredSourceIds.includes(sourceId),
  );
  return covered ? 0 : sourceCostCents;
}

/** Returns the advice lag after applying the largest active lag reduction. */
export function advisedLagDays(
  lagDays: number,
  subscriptions: readonly ActiveSubscription[] | undefined,
  current: InfoDate,
): number {
  const reduction = activeSubscriptions(subscriptions, current).reduce(
    (maximum, subscription) => Math.max(maximum, subscription.lagReductionDays),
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

/** Returns the subscription noise multiplier relevant to an advice source kind. */
export function adviceSubscriptionMultiplier(
  subscriptions: readonly ActiveSubscription[] | undefined,
  sourceKind: string,
  current: InfoDate,
): number {
  if (sourceKind === 'weather_service') {
    return subscriptionNoiseMultiplier(subscriptions, current, ['weather']);
  }
  if (sourceKind === 'analyst' || sourceKind === 'dealer') {
    return subscriptionNoiseMultiplier(subscriptions, current, [
      'market',
      'advisory',
    ]);
  }
  if (
    sourceKind === 'agronomist' ||
    sourceKind === 'extension' ||
    sourceKind === 'neighbor' ||
    sourceKind === 'neighbour'
  ) {
    return subscriptionNoiseMultiplier(subscriptions, current, ['agronomy']);
  }
  return subscriptionNoiseMultiplier(subscriptions, current, ['advisory']);
}
