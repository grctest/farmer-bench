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
  /** Per-zone noisy readings captured at order time when zones exist. */
  readonly zoneValues?: Readonly<Record<string, ImageryValues>>;
  readonly confidence: number;
}

/** Number of days before expiry that a refresh alert starts firing. */
export const IMAGERY_EXPIRY_WARNING_DAYS = 2;

/** The full dated expiry of an imagery reading. */
export function imageryExpiry(order: ImageryOrder): InfoDate {
  // A legacy record may carry only a day-of-year expiry; a wrapped day means
  // the expiry landed in the following crop year.
  const inferredYear =
    order.validUntilDay < order.orderedDay
      ? order.orderedYearIndex + 1
      : order.orderedYearIndex;
  return infoDate(
    order.validUntilYearIndex ?? inferredYear,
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
        readonly requiredCents?: number;
        readonly cashCents?: number;
      };
    };

/** Next free identifier suffix so evicted orders never cause id reuse. */
function nextImageryOrderSequence(orders: readonly ImageryOrder[]): number {
  let max = 0;
  for (const order of orders) {
    const suffix = Number(order.id.slice(order.id.lastIndexOf('-') + 1));
    if (Number.isSafeInteger(suffix) && suffix > max) max = suffix;
  }
  return max + 1;
}

/**
 * Keeps the retained list bounded without ever dead-ending a refresh.
 *
 * Superseded readings (a field already has a newer order) are evicted
 * oldest-first until the list is back inside `MAX_IMAGERY_ORDERS`; the newest
 * reading for every field is always kept, so the list can only exceed the cap
 * when the cap is smaller than the number of fields carrying readings.
 */
function pruneImageryOrders(
  orders: readonly ImageryOrder[],
): readonly ImageryOrder[] {
  if (orders.length <= MAX_IMAGERY_ORDERS) return orders;
  const newestIndexByField = new Map<string, number>();
  for (const [index, order] of orders.entries()) {
    const currentIndex = newestIndexByField.get(order.fieldId);
    if (currentIndex === undefined) {
      newestIndexByField.set(order.fieldId, index);
      continue;
    }
    const current = orders[currentIndex];
    if (current === undefined) continue;
    const currentOrdinal = current.orderedYearIndex * 365 + current.orderedDay;
    const candidateOrdinal = order.orderedYearIndex * 365 + order.orderedDay;
    if (candidateOrdinal >= currentOrdinal) {
      newestIndexByField.set(order.fieldId, index);
    }
  }
  const supersededIndexes = orders.flatMap((order, index) =>
    newestIndexByField.get(order.fieldId) === index ? [] : [index],
  );
  supersededIndexes.sort((left, right) => {
    const leftOrder = orders[left];
    const rightOrder = orders[right];
    if (leftOrder === undefined || rightOrder === undefined) return 0;
    return (
      leftOrder.orderedYearIndex * 365 +
        leftOrder.orderedDay -
        (rightOrder.orderedYearIndex * 365 + rightOrder.orderedDay) ||
      left - right
    );
  });
  const drop = new Set(
    supersededIndexes.slice(0, orders.length - MAX_IMAGERY_ORDERS),
  );
  return orders.filter((_, index) => !drop.has(index));
}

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
  if (state.finance.cashCents < profile.costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: profile.costCents,
        cashCents: state.finance.cashCents,
      },
    };
  }
  // Each paid order gets its own stream coordinate: the product and the
  // monotonic order sequence make repeated same-phase purchases independent.
  const sequence = nextImageryOrderSequence(orders);
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    clock.phase,
    'imagery',
    `${fieldId}:${productId}:${sequence}`,
  );
  const truth: ImageryValues = {
    vigour: Math.max(0, Math.min(1, field.cropStand?.cumulativeQuality ?? 0)),
    moisture: Math.max(0, Math.min(1, field.soil.waterMm / 100)),
    nitrogen: Math.max(0, Math.min(1, field.soil.nitrateNitrogenKgHa / 100)),
  };
  const sensorMultiplier = weatherSensorMultiplier(
    state.extendedSystems?.infoNetwork?.sensors,
    { yearIndex: clock.yearIndex, day: clock.day },
    state.sensors,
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
  const zoneValues =
    field.managementZones === undefined || field.managementZones.length === 0
      ? undefined
      : Object.fromEntries(
          field.managementZones.map((zone, index) => {
            const zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil;
            const zoneTruth: ImageryValues = {
              vigour: truth.vigour,
              moisture: Math.max(0, Math.min(1, zoneSoil.waterMm / 100)),
              nitrogen: Math.max(
                0,
                Math.min(1, zoneSoil.nitrateNitrogenKgHa / 100),
              ),
            };
            const zonePhase = rngPhaseCoordinate(
              clock.yearIndex,
              clock.phase,
              'imagery-zone',
              `${fieldId}:${productId}:${sequence}:${zone.id}:${index}`,
            );
            return [
              zone.id,
              {
                vigour: clamp(
                  zoneTruth.vigour +
                    normal(
                      seed,
                      'imagery',
                      clock.day,
                      zonePhase,
                      0,
                      0,
                      noiseScale,
                    ),
                ),
                moisture: clamp(
                  zoneTruth.moisture +
                    normal(
                      seed,
                      'imagery',
                      clock.day,
                      zonePhase,
                      1,
                      0,
                      noiseScale,
                    ),
                ),
                nitrogen: clamp(
                  zoneTruth.nitrogen +
                    normal(
                      seed,
                      'imagery',
                      clock.day,
                      zonePhase,
                      2,
                      0,
                      noiseScale,
                    ),
                ),
              } satisfies ImageryValues,
            ];
          }),
        );
  const confidence =
    Math.round(Math.max(0.1, 1 - noiseScale * 2) * 1000) / 1000;
  const expiry = addInfoDays(
    infoDate(clock.yearIndex, clock.day),
    profile.revisitDays,
  );
  const order: ImageryOrder = {
    id: `IMG-${fieldId}-${clock.yearIndex}-${clock.day}-${sequence}`,
    fieldId,
    productId,
    orderedYearIndex: clock.yearIndex,
    orderedDay: clock.day,
    validUntilDay: expiry.day,
    validUntilYearIndex: expiry.yearIndex,
    values,
    ...(zoneValues === undefined ? {} : { zoneValues }),
    confidence,
  };
  // A refresh never dead-ends on the retainer cap: superseded readings are
  // evicted oldest-first so a field can be re-ordered all season long.
  const retainedOrders = pruneImageryOrders([...orders, order]);
  if (retainedOrders.length > MAX_IMAGERY_ORDERS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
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
        imagery: { orders: retainedOrders },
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
export function imageryAdvice(
  order: ImageryOrder,
  zoneId?: string,
): ImageryAdvice {
  const values =
    zoneId === undefined
      ? order.values
      : (order.zoneValues?.[zoneId] ?? order.values);
  return {
    nitrogenFactor: Math.round((1.1 - values.nitrogen * 0.4) * 1000) / 1000,
    irrigationFactor: Math.round((1.2 - values.moisture * 0.5) * 1000) / 1000,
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
  const zones = field.managementZones ?? [];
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
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: PRESCRIPTION_COST_CENTS,
        cashCents: state.finance.cashCents,
      },
    };
  }
  const irrigation = setVariableIrrigation(
    state,
    order.fieldId,
    zones.map((zone) => ({
      zoneId: zone.id,
      factor: imageryAdvice(order, zone.id).irrigationFactor,
    })),
    { source: 'imagery', sourceRef: order.id },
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
  readonly fieldId: string;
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
 * Only the latest reading per field drives alerts, so re-ordering a field
 * resolves the stale alert it raised.
 */
export function imageryAlerts(state: FarmState): readonly ImageryAlert[] {
  const now = infoDate(state.clock.yearIndex, state.clock.day);
  const latestByField = new Map<string, ImageryOrder>();
  for (const order of state.extendedSystems?.imagery?.orders ?? []) {
    const existing = latestByField.get(order.fieldId);
    if (
      existing === undefined ||
      order.orderedYearIndex * 365 + order.orderedDay >=
        existing.orderedYearIndex * 365 + existing.orderedDay
    ) {
      latestByField.set(order.fieldId, order);
    }
  }
  return [...latestByField.values()]
    .map((order) => ({ order, days: imageryDaysToExpiry(order, now) }))
    .filter(({ days }) => days <= IMAGERY_EXPIRY_WARNING_DAYS)
    .map(({ order, days }) => ({
      id: `imagery:${order.id}`,
      kind: 'event' as const,
      fieldId: order.fieldId,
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
