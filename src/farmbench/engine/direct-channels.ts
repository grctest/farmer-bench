/**
 * Direct, CSA and food-hub sale channels .
 *
 * These channels trade price for effort, volume and reliability. A direct
 * buyer pays a premium over the elevator, but has a daily capacity, needs
 * labour, may require a certification, and remembers whether the farm showed
 * up. The helpers are pure so the sale tool and tests share one model.
 */
import type { FarmState } from './state/types.ts';

/** Published provisional hourly cost of direct-market labour. */
export const DIRECT_LABOUR_CENTS_PER_HOUR = 1_800;

/** Clamps a percentage-like value into 0..200. */
function clampPct(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError('channel percentage must be finite');
  }
  return Math.max(0, Math.min(200, value));
}

// @lat: [[marketing-channels#Marketing channels#Direct channels]]
/** A channel's headline premium scaled by standing (0..100). */
export function directPremiumPct(
  headlinePremiumPct: number,
  standing: number,
): number {
  const reliability = Math.max(0, Math.min(100, standing)) / 100;
  return headlinePremiumPct * reliability;
}

/** The cash price a direct channel pays for one unit. */
export function directSalePriceCents(
  basePriceCents: number,
  headlinePremiumPct: number,
  standing: number,
): number {
  if (!Number.isSafeInteger(basePriceCents) || basePriceCents <= 0) {
    throw new RangeError('base price must be positive whole cents');
  }
  return Math.round(
    basePriceCents * (1 + directPremiumPct(headlinePremiumPct, standing) / 100),
  );
}

/** Capacity left after today's direct sales. */
export function directCapacityRemaining(
  dailyCapacityUnits: number,
  soldToday: number,
): number {
  if (!Number.isFinite(dailyCapacityUnits) || dailyCapacityUnits <= 0) {
    throw new RangeError('daily capacity must be finite and positive');
  }
  if (!Number.isFinite(soldToday) || soldToday < 0) {
    throw new RangeError('sold quantity must be finite and non-negative');
  }
  return Math.max(0, dailyCapacityUnits - soldToday);
}

/** Labour cost in cents for packing/ delivering a direct order. */
export function directLabourCostCents(
  minutesPerUnit: number,
  quantity: number,
  hourlyCents: number = DIRECT_LABOUR_CENTS_PER_HOUR,
): number {
  if (!Number.isFinite(minutesPerUnit) || minutesPerUnit < 0) {
    throw new RangeError('labour minutes must be finite and non-negative');
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError('quantity must be finite and positive');
  }
  if (!Number.isFinite(hourlyCents) || hourlyCents < 0) {
    throw new RangeError('hourly cost must be finite and non-negative');
  }
  return Math.round((minutesPerUnit * quantity * hourlyCents) / 60);
}

/** Standing change for a completed or missed direct order. */
export function directStandingDelta(
  fulfilled: boolean,
  deliveredOnTime: boolean,
): number {
  if (!fulfilled) return -8;
  return deliveredOnTime ? 2 : -2;
}

/** Delivery outcome derived from real delivery bookings and miss markers. */
export interface DirectDeliveryOutcome {
  readonly fulfilled: boolean;
  readonly deliveredOnTime: boolean;
  readonly daysLate: number;
}

/**
 * Resolves a direct sale's delivery outcome from state. A recorded miss for
 * the channel is a late fulfilment; a past-due unfulfilled booking is a miss.
 * Caller flags can never manufacture an on-time delivery.
 */
export function directDeliveryOutcome(
  state: FarmState,
  channelId: string,
  deliveredQuantity: number,
): DirectDeliveryOutcome {
  if (!Number.isFinite(deliveredQuantity) || deliveredQuantity <= 0) {
    return { fulfilled: false, deliveredOnTime: false, daysLate: 0 };
  }
  const missedBushels =
    state.programsState?.funds?.[`delivery_miss:${channelId}`] ?? 0;
  if (Number.isFinite(missedBushels) && missedBushels > 0) {
    return { fulfilled: true, deliveredOnTime: false, daysLate: 1 };
  }
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const lateBookings = state.scheduled.filter(
    (item) =>
      item.kind === 'delivery' &&
      (item.productId ?? 'elevator') === channelId &&
      (item.dueYearIndex ?? state.clock.yearIndex) * 365 + item.dueDay < now,
  );
  const daysLate = lateBookings.reduce((max, item) => {
    const due =
      (item.dueYearIndex ?? state.clock.yearIndex) * 365 + item.dueDay;
    return Math.max(max, now - due);
  }, 0);
  if (daysLate > 0) {
    return { fulfilled: true, deliveredOnTime: false, daysLate };
  }
  return { fulfilled: true, deliveredOnTime: true, daysLate: 0 };
}

/** Standing change for an elevator/buyer delivery window, scaled by days late. */
export function deliveryWindowStandingDelta(daysLate: number): number {
  if (!Number.isFinite(daysLate) || daysLate < 0) {
    throw new RangeError('delivery days late must be finite and non-negative');
  }
  if (daysLate === 0) return 2;
  return -Math.min(15, 5 + Math.ceil(daysLate));
}

/** Clamps standing into its published 0..100 band. */
export function clampStanding(standing: number): number {
  return Math.max(0, Math.min(100, Math.round(standing)));
}

/** Normalizes a percent field from a catalog channel. */
export function channelPremiumPct(value: number | undefined): number {
  return value === undefined ? 0 : clampPct(value);
}
