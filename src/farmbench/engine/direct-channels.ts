/** Direct, CSA and food-hub sale channels: they trade price for effort, volume
 * and reliability (daily capacity, labour, certification, buyer memory), and
 * the helpers are pure so the sale tool and tests share one model. */
import type { FarmState } from './state/types.ts';

/** Published provisional hourly cost of direct-market labour. */
export const DIRECT_LABOUR_CENTS_PER_HOUR = 1_800;

/**
 * Canonical direct-sale capacity counter key: `channel:crop:unit`.
 * Purpose: the sale writer and the channel read model must count the same
 * buckets, or a bunch sale would appear as free capacity in `get_market_channels`.
 * Owner: engine/direct-channels.ts. Sync: `sell_direct` and quotes.ts both call
 * this helper; never hand-build the key at either call site.
 */
export function directSalesCounterKey(
  channelId: string,
  crop: string,
  unit: string,
): string {
  return `${channelId}:${crop}:${unit}`;
}

/** Minimal catalog channel shape needed for unit and grade resolution. */
export interface DirectChannelTerms {
  readonly capacity_unit?: string | null;
  readonly unit_by_crop?: Readonly<Record<string, string>> | null;
  readonly accepted_grades?: readonly string[] | null;
}

/**
 * Resolves the unit a channel books for a crop. Purpose: an oilseed buyer
 * takes pounds while a florist takes bunches; mixing them would inflate a
 * capacity readout. Owner: engine/direct-channels.ts. Sync: per-crop override
 * first, then the channel unit, then the published bushel default.
 */
export function channelSaleUnit(
  channel: DirectChannelTerms | undefined,
  crop: string,
  cropSaleUnit?: string,
): string {
  // A finished value-added good is packed in kg regardless of the channel's
  // crop default: florist_direct declares `capacity_unit: 'bunch'` for raw
  // stems but must still settle a processed_bouquet lot in kg. Owner:
  // engine/direct-channels.ts; Sync: `sell_direct` and quotes.ts both read this.
  if (crop.startsWith('processed_')) return 'kg';
  const declared = channel?.unit_by_crop?.[crop] ?? channel?.capacity_unit;
  if (declared !== undefined && declared !== null) return declared;
  // Fall back to the crop catalog's own sale unit (e.g. `lb` for pumpkin)
  // before the legacy bushel default, so a produce sale cannot be booked as bu.
  if (cropSaleUnit !== undefined && cropSaleUnit.length > 0) {
    return cropSaleUnit;
  }
  return 'bu';
}

/**
 * Published cull grade. Purpose: a cull bunch is a disposal sale, never a
 * premium florist bunch; a caller grade label cannot change it. Owner:
 * engine/direct-channels.ts. Sync: mirrors FLOWER_GRADES in flower-contract.
 */
export const CULL_GRADE = 'cull';

/**
 * Whether a lot grade is accepted by a channel. Purpose: the accepted-grade
 * list is the single authority for both florist and cull routing; an absent
 * list keeps legacy grain channels open except for cull lots. Owner:
 * engine/direct-channels.ts. Sync: the grade comes from persisted lot state,
 * never from a caller argument.
 */
export function channelAcceptsGrade(
  channel: DirectChannelTerms | undefined,
  grade: string | null | undefined,
): boolean {
  const accepted = channel?.accepted_grades;
  const effective = grade ?? '';
  if (accepted !== undefined && accepted !== null) {
    return accepted.includes(effective);
  }
  return effective !== CULL_GRADE;
}

/** True when a channel is the dedicated cull/disposal outlet. */
export function isCullChannel(
  channel: DirectChannelTerms | undefined,
): boolean {
  return channel?.accepted_grades?.includes(CULL_GRADE) ?? false;
}

/** Clamps a percentage-like value into 0..200. */
function clampPct(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError('channel percentage must be finite');
  }
  return Math.max(-100, Math.min(200, value));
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
  // The legacy `delivery_miss:` funds key has no live writer (misses post a
  // once-keyed cash loss and remove the booking), so it is not read here: a
  // stale saved balance must not manufacture lateness.
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const channelBookings = state.scheduled.filter(
    (item) =>
      item.kind === 'delivery' && (item.productId ?? 'elevator') === channelId,
  );
  // An on-time delivery credit requires a real delivery booking for this
  // channel: a sale with no booking has no obligation to be on time for.
  if (channelBookings.length === 0) {
    return { fulfilled: true, deliveredOnTime: false, daysLate: 0 };
  }
  const lateBookings = channelBookings.filter(
    (item) =>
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

/**
 * Removes the delivery bookings a direct sale just fulfilled. Purpose: a
 * same-day booking must not linger and be charged as a missed window at the
 * next Night; only bookings due on or before today for this channel are
 * consumed so a future commitment stays live.
 */
export function consumeDeliveryBookings(
  state: FarmState,
  channelId: string,
): { readonly state: FarmState; readonly consumedIds: readonly string[] } {
  const today = state.clock.yearIndex * 365 + state.clock.day;
  const consumedIds = state.scheduled
    .filter(
      (item) =>
        item.kind === 'delivery' &&
        item.productId === channelId &&
        (item.dueYearIndex ?? state.clock.yearIndex) * 365 + item.dueDay <=
          today,
    )
    .map((item) => item.id);
  if (consumedIds.length === 0) return { state, consumedIds };
  const consumed = new Set(consumedIds);
  return {
    state: {
      ...state,
      scheduled: state.scheduled.filter((item) => !consumed.has(item.id)),
    },
    consumedIds,
  };
}

/**
 * Delivery outcome for a settled direct sale. A direct sale is delivered on
 * the spot the cash settles, so the sale books its own same-day delivery row
 * on the channel and the shared delivery authority resolves it: a prior
 * past-due booking still marks the sale late, while an ordinary on-time sale
 * earns the +2 credit instead of being scored late forever. The transient
 * booking is not persisted because the sale already fulfilled it.
 */
export function directSaleDeliveryOutcome(
  state: FarmState,
  channelId: string,
  deliveredQuantity: number,
): DirectDeliveryOutcome {
  if (!Number.isFinite(deliveredQuantity) || deliveredQuantity <= 0) {
    return { fulfilled: false, deliveredOnTime: false, daysLate: 0 };
  }
  const saleBooking = {
    id: `direct-sale:${channelId}:${state.clock.yearIndex}:${state.clock.day}`,
    kind: 'delivery' as const,
    dueDay: state.clock.day,
    dueYearIndex: state.clock.yearIndex,
    amountCents: null,
    productId: channelId,
    quantity: deliveredQuantity,
    unit: 'bu',
  };
  return directDeliveryOutcome(
    { ...state, scheduled: [...state.scheduled, saleBooking] },
    channelId,
    deliveredQuantity,
  );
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
