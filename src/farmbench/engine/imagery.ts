/**
 * Purchased imagery readings and prescription advice.
 *
 * Only noisy, bounded estimates are stored: the hidden field truth behind a
 * reading is never published. Applying a prescription changes real variable
 * irrigation multipliers when the field has management zones.
 */
import { normal, rngPhaseCoordinate } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { weatherSensorMultiplier } from './info-sensors.ts';
import {
  addInfoDays,
  compareInfoDates,
  type InfoDate,
  infoDate,
  infoNotExpired,
} from './info-state.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';
import { setVariableIrrigation } from './variable-irrigation.ts';

// @lat: [[crops#Crops and soil#Precision imagery and decision support]]
/** Published imagery products with provisional noise and revisit bands. */
export const IMAGERY_PRODUCTS = {
  satellite_ndvi: {
    label: 'Satellite NDVI',
    costCents: 90_000,
    revisitDays: 14,
    baseNoise: 0.08,
    cloudRisk: 0.2,
  },
  drone_thermal: {
    label: 'Drone thermal canopy scan',
    costCents: 180_000,
    revisitDays: 7,
    baseNoise: 0.05,
    cloudRisk: 0,
  },
  drone_rgb: {
    label: 'Drone RGB stand count',
    costCents: 120_000,
    revisitDays: 7,
    baseNoise: 0.06,
    cloudRisk: 0,
  },
} as const;

/** One imagery product id. */
export type ImageryProductId = keyof typeof IMAGERY_PRODUCTS;

/** Upper bound on retained imagery orders. */
export const MAX_IMAGERY_ORDERS = 12;

/** Cost of applying one imagery-derived prescription. */
export const PRESCRIPTION_COST_CENTS = 45_000;

/** True when a string names a published imagery product. */
export function isImageryProductId(value: string): value is ImageryProductId {
  return Object.hasOwn(IMAGERY_PRODUCTS, value);
}

/** Noisy, bounded per-index reading derived from field truth. */
export interface ImageryValues {
  readonly vigour: number;
  readonly moisture: number;
  readonly nitrogen: number;
}

/** One purchased imagery reading. */
export interface ImageryOrder {
  readonly id: string;
  readonly fieldId: string;
  readonly productId: ImageryProductId;
  readonly orderedYearIndex: number;
  readonly orderedDay: number;
  readonly validUntilDay: number;
  /** Calendar year in which `validUntilDay` falls (for full-date freshness). */
  readonly validUntilYearIndex?: number;
  readonly values: ImageryValues;
  readonly confidence: number;
}

/** Number of days before expiry that a refresh alert starts firing. */
export const IMAGERY_EXPIRY_WARNING_DAYS = 2;

/** The full dated expiry of an imagery reading. */
export function imageryExpiry(order: ImageryOrder): InfoDate {
  return infoDate(
    order.validUntilYearIndex ?? order.orderedYearIndex,
    order.validUntilDay,
  );
}

/** Whether a reading is still usable on the current date. */
export function imageryFresh(order: ImageryOrder, current: InfoDate): boolean {
  const expiry = imageryExpiry(order);
  return infoNotExpired(
    { expiresYearIndex: expiry.yearIndex, expiresDay: expiry.day },
    current,
  );
}

/** Days until expiry; negative once the reading has lapsed. */
export function imageryDaysToExpiry(
  order: ImageryOrder,
  current: InfoDate,
): number {
  return compareInfoDates(imageryExpiry(order), current);
}

/** Optional farm-level imagery state. */
export interface ImageryState {
  readonly orders: readonly ImageryOrder[];
}

/** Augmentation: imagery is optional and canonically omitted when absent. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly imagery?: ImageryState;
  }
}

/** Result of an imagery action. */
export type ImageryResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly orderId: string; readonly costCents: number };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: {
        readonly fieldId?: string;
        readonly enablingTool?: string;
        readonly args?: Readonly<Record<string, string>>;
        readonly reason?: string;
      };
    };

/** Buys one imagery reading; hidden truth is never stored. */
export function orderImagery(
  state: FarmState,
  fieldId: string,
  productId: ImageryProductId,
  clock: SimClock,
  seed: string,
): ImageryResult {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = IMAGERY_PRODUCTS[productId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const orders = state.extendedSystems?.imagery?.orders ?? [];
  if (orders.length >= MAX_IMAGERY_ORDERS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    clock.phase,
    'imagery',
    fieldId,
  );
  const truth: ImageryValues = {
    vigour: Math.max(0, Math.min(1, field.cropStand?.cumulativeQuality ?? 0)),
    moisture: Math.max(0, Math.min(1, field.soil.waterMm / 100)),
    nitrogen: Math.max(0, Math.min(1, field.soil.nitrateNitrogenKgHa / 100)),
  };
  const sensorMultiplier = weatherSensorMultiplier(
    state.extendedSystems?.infoNetwork?.sensors,
    { yearIndex: clock.yearIndex, day: clock.day },
  );
  const noiseScale =
    profile.baseNoise * (1 + profile.cloudRisk) * sensorMultiplier;
  const clamp = (value: number): number =>
    Math.round(Math.max(0, Math.min(1, value)) * 1000) / 1000;
  const values: ImageryValues = {
    vigour: clamp(
      truth.vigour +
        normal(seed, 'imagery', clock.day, phase, 0, 0, noiseScale),
    ),
    moisture: clamp(
      truth.moisture +
        normal(seed, 'imagery', clock.day, phase, 1, 0, noiseScale),
    ),
    nitrogen: clamp(
      truth.nitrogen +
        normal(seed, 'imagery', clock.day, phase, 2, 0, noiseScale),
    ),
  };
  const confidence =
    Math.round(Math.max(0.1, 1 - noiseScale * 2) * 1000) / 1000;
  const expiry = addInfoDays(
    infoDate(clock.yearIndex, clock.day),
    profile.revisitDays,
  );
  const order: ImageryOrder = {
    id: `IMG-${fieldId}-${clock.yearIndex}-${clock.day}-${orders.length + 1}`,
    fieldId,
    productId,
    orderedYearIndex: clock.yearIndex,
    orderedDay: clock.day,
    validUntilDay: expiry.day,
    validUntilYearIndex: expiry.yearIndex,
    values,
    confidence,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Imagery: ${profile.label} on ${fieldId}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: profile.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: profile.costCents,
      },
    ],
  );
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        imagery: { orders: [...orders, order] },
      },
    },
    data: { orderId: order.id, costCents: profile.costCents },
  };
}

/** Agent-facing advice derived only from the stored noisy reading. */
export interface ImageryAdvice {
  readonly nitrogenFactor: number;
  readonly irrigationFactor: number;
  readonly confidence: number;
}

/** Converts an imagery reading into bounded input multipliers. */
export function imageryAdvice(order: ImageryOrder): ImageryAdvice {
  return {
    nitrogenFactor:
      Math.round((1.1 - order.values.nitrogen * 0.4) * 1000) / 1000,
    irrigationFactor:
      Math.round((1.2 - order.values.moisture * 0.5) * 1000) / 1000,
    confidence: order.confidence,
  };
}

/** Applies imagery advice as per-zone variable irrigation multipliers. */
export function applyImageryPrescription(
  state: FarmState,
  orderId: string,
  clock: SimClock,
): ImageryResult {
  const order = state.extendedSystems?.imagery?.orders.find(
    (entry) => entry.id === orderId,
  );
  if (order === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const current = infoDate(clock.yearIndex, clock.day);
  if (!imageryFresh(order, current)) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: {
        reason: 'imagery reading has expired; re-order before prescribing',
        enablingTool: 'order_imagery',
      },
    };
  }
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const zones =
    field.managementZones !== undefined && field.managementZones.length > 0
      ? field.managementZones
      : (field.zones ?? []);
  if (zones.length === 0) {
    return {
      ok: false,
      code: 'NO_MANAGEMENT_ZONES',
      data: {
        fieldId: order.fieldId,
        enablingTool: 'soil_test',
        args: { samplingMode: 'precision_grid' },
        reason: 'a precision-grid soil test must create management zones first',
      },
    };
  }
  if (state.finance.cashCents < PRESCRIPTION_COST_CENTS) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const advice = imageryAdvice(order);
  const irrigation = setVariableIrrigation(
    state,
    order.fieldId,
    zones.map((zone) => ({
      zoneId: zone.id,
      factor: advice.irrigationFactor,
    })),
  );
  if (!irrigation.ok) return { ok: false, code: irrigation.code };
  const ledger = postLedgerEntry(
    irrigation.state.ledger,
    clock,
    `Imagery prescription: ${order.fieldId}`,
    [
      {
        accountId: 'labor',
        direction: 'debit',
        amountCents: PRESCRIPTION_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: PRESCRIPTION_COST_CENTS,
      },
    ],
  );
  return {
    ok: true,
    state: {
      ...irrigation.state,
      ledger,
      finance: {
        ...irrigation.state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { orderId, costCents: PRESCRIPTION_COST_CENTS },
  };
}

/** One imagery freshness alert, naming the tool that can resolve it. */
export interface ImageryAlert {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: 'order_imagery';
  readonly daysToExpiry: number;
}

/**
 * Alerts for readings that are about to lapse or have already gone stale.
 *
 * An alert fires in the days *before* expiry too, so an agent can refresh the
 * reading in time; every alert names `order_imagery` as the enabling tool.
 */
export function imageryAlerts(state: FarmState): readonly ImageryAlert[] {
  const now = infoDate(state.clock.yearIndex, state.clock.day);
  return (state.extendedSystems?.imagery?.orders ?? [])
    .map((order) => ({ order, days: imageryDaysToExpiry(order, now) }))
    .filter(({ days }) => days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS)
    .map(({ order, days }) => ({
      id: `imagery:${order.id}`,
      kind: 'event' as const,
      message:
        days < 0
          ? `Imagery reading for ${order.fieldId} is stale`
          : `Imagery reading for ${order.fieldId} expires in ${days} day(s)`,
      // Expired is worse than expiring: the reading is already unusable.
      severity: days < 0 ? ('medium' as const) : ('low' as const),
      enablingTool: 'order_imagery' as const,
      daysToExpiry: days,
    }));
}
