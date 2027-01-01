/** Models fuel, input, parts, grid, bridge, well and broadband supply shocks. */
import type { ProductCatalog } from '../catalog/products.ts';
import type { SupplyShockDefinition } from '../catalog/schemas.ts';
import { uniform } from '../core/rng.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { shockFrequencyMultiplierFor } from './run-config.ts';
import type {
  FarmState,
  ScheduledItemState,
  SupplyShockRecordState,
} from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';

/** Structured supply shock clock exchanged between supply shocks callers. */
export interface SupplyShockClock {
  readonly yearIndex: number;
  readonly day: number;
}

/** Creates an active shock record with a seeded duration inside the catalog band. */
export function createSupplyShockRecord(input: {
  readonly id: string;
  readonly definition: SupplyShockDefinition;
  readonly clock: SupplyShockClock;
  readonly seed?: string;
  readonly severityOverride?: number;
  readonly affectedProductIds?: readonly string[];
}): SupplyShockRecordState {
  if (!isYear(input.clock.yearIndex) || !isDay(input.clock.day)) {
    throw new RangeError('supply-shock start date is invalid');
  }
  const seed = input.seed ?? 'supply-shocks';
  const draw = uniform(
    seed,
    'supply.shocks',
    absoluteDay(input.clock.yearIndex, input.clock.day),
    'duration',
    0,
  );
  const duration =
    input.definition.min_duration_days +
    Math.floor(
      draw *
        (input.definition.max_duration_days -
          input.definition.min_duration_days +
          1),
    );
  const expires = addDays(input.clock.yearIndex, input.clock.day, duration);
  return {
    id: input.id,
    shockId: input.definition.id,
    category: input.definition.category,
    status: 'active',
    startedYearIndex: input.clock.yearIndex,
    startedDay: input.clock.day,
    expiresYearIndex: expires.yearIndex,
    expiresDay: expires.day,
    severity: Math.max(
      0,
      Math.min(1, input.severityOverride ?? input.definition.severity),
    ),
    priceMultiplier: input.definition.price_multiplier,
    rationingPct: input.definition.rationing_pct,
    substitutes: [...input.definition.substitutes],
    affectedProductCategories: [
      ...input.definition.affected_product_categories,
    ],
    ...(input.affectedProductIds === undefined ||
    input.affectedProductIds.length === 0
      ? {}
      : { affectedProductIds: [...input.affectedProductIds] }),
  };
}

/** Whether a shock has passed its expiry date. */
export function supplyShockExpired(
  record: SupplyShockRecordState,
  clock: SupplyShockClock,
): boolean {
  return (
    clock.yearIndex > record.expiresYearIndex ||
    (clock.yearIndex === record.expiresYearIndex &&
      clock.day >= record.expiresDay)
  );
}

/** Returns records still active on the given date. */
export function activeSupplyShocks(
  records: readonly SupplyShockRecordState[] | undefined,
  clock: SupplyShockClock,
): readonly SupplyShockRecordState[] {
  return (records ?? []).filter(
    (record) =>
      record.status === 'active' && !supplyShockExpired(record, clock),
  );
}

/** Expires active records whose end date has passed. */
export function expireSupplyShocks(
  records: readonly SupplyShockRecordState[] | undefined,
  clock: SupplyShockClock,
): readonly SupplyShockRecordState[] {
  return (records ?? []).map((record) =>
    record.status === 'active' && supplyShockExpired(record, clock)
      ? { ...record, status: 'expired' }
      : record,
  );
}

// @lat: [[events-markets#Markets and risks#Supply shocks and competitors]]
// @lat: [[marketing-channels#Marketing channels#Input market quote derivation#Product quote]]
/** Combined price multiplier for a category or product, floored at 1. */
export function supplyShockPriceMultiplier(
  records: readonly SupplyShockRecordState[] | undefined,
  category: SupplyShockRecordState['category'],
  productId?: string,
): number {
  let multiplier = 1;
  for (const record of records ?? []) {
    if (!supplyShockAffectsProduct(record, category, productId)) continue;
    multiplier *= record.priceMultiplier ?? 1;
  }
  return Math.max(1, Math.round(multiplier * 1000) / 1000);
}

/** Whether an active shock applies to a product category and optional SKU. */
export function supplyShockAffectsProduct(
  record: SupplyShockRecordState,
  category: SupplyShockRecordState['category'],
  productId?: string,
): boolean {
  return (
    record.status === 'active' &&
    shockAffectsCategory(record, category) &&
    (productId === undefined ||
      record.affectedProductIds === undefined ||
      record.affectedProductIds.length === 0 ||
      record.affectedProductIds.includes(productId))
  );
}

/** Tightest rationing cap across active shocks for a category or product. */
export function supplyShockRationingPct(
  records: readonly SupplyShockRecordState[] | undefined,
  category: SupplyShockRecordState['category'],
  productId?: string,
  clock?: SupplyShockClock,
): number {
  const eligible =
    clock === undefined ? records : activeSupplyShocks(records, clock);
  let cap = 100;
  for (const record of eligible ?? []) {
    if (!supplyShockAffectsProduct(record, category, productId)) {
      continue;
    }
    cap = Math.min(cap, record.rationingPct ?? 100);
  }
  return Math.max(0, Math.min(100, cap));
}

/**
 * First active shock that actually rationes this category and product. The
 * neutral 100% cap is not a shock, so notices name only a real shortfall.
 */
export function activeRationingShock(
  records: readonly SupplyShockRecordState[] | undefined,
  clock: SupplyShockClock,
  category: SupplyShockRecordState['category'],
  productId?: string,
): SupplyShockRecordState | undefined {
  return activeSupplyShocks(records, clock).find(
    (record) =>
      supplyShockAffectsProduct(record, category, productId) &&
      (record.rationingPct ?? 100) < 100,
  );
}

/** Union of published substitute names across active shocks for a category or product. */
export function supplyShockSubstitutes(
  records: readonly SupplyShockRecordState[] | undefined,
  category: SupplyShockRecordState['category'],
  productId?: string,
): readonly string[] {
  const substitutes = new Set<string>();
  for (const record of records ?? []) {
    if (!supplyShockAffectsProduct(record, category, productId)) {
      continue;
    }
    for (const substitute of record.substitutes ?? []) {
      substitutes.add(substitute);
    }
  }
  return [...substitutes];
}

function shockAffectsCategory(
  record: SupplyShockRecordState,
  category: SupplyShockRecordState['category'],
): boolean {
  return (
    record.category === category ||
    record.affectedProductCategories?.includes(category) === true
  );
}

/** Available quantity after rationing; substitutes recover a provisional share. */
export function rationedSupplyQuantity(input: {
  readonly desiredQuantity: number;
  readonly rationingPct: number;
  readonly substitutes?: readonly string[];
  readonly substituteRecoveryPct?: number;
}): {
  readonly availableQuantity: number;
  readonly shortfallQuantity: number;
  readonly substituteUsed: boolean;
} {
  if (!Number.isFinite(input.desiredQuantity) || input.desiredQuantity < 0) {
    throw new RangeError('desired quantity must be non-negative');
  }
  if (
    !Number.isFinite(input.rationingPct) ||
    input.rationingPct < 0 ||
    input.rationingPct > 100
  ) {
    throw new RangeError('rationing percentage must be in [0, 100]');
  }
  const substitutes = input.substitutes ?? [];
  const substituteShare =
    substitutes.length > 0 ? (input.substituteRecoveryPct ?? 50) : 0;
  const base = input.desiredQuantity * (input.rationingPct / 100);
  const shortfall = input.desiredQuantity - base;
  const recovered = shortfall * (substituteShare / 100);
  const availableQuantity =
    Math.round(Math.min(input.desiredQuantity, base + recovered) * 1000) / 1000;
  return {
    availableQuantity,
    shortfallQuantity:
      Math.round((input.desiredQuantity - availableQuantity) * 1000) / 1000,
    substituteUsed: substitutes.length > 0 && recovered > 0,
  };
}

/** Deterministic annual shock schedule for one seed and definition list. */
export function rollSupplyShocks(input: {
  readonly seed: string;
  readonly definitions: readonly SupplyShockDefinition[];
  readonly yearIndex: number;
  readonly day: number;
  readonly frequencyMultiplier?: number;
}): readonly SupplyShockDefinition[] {
  const multiplier = Math.max(0, input.frequencyMultiplier ?? 1);
  return input.definitions.filter((definition) => {
    const draw = uniform(
      input.seed,
      'supply.shocks',
      absoluteDay(input.yearIndex, input.day),
      `annual-${definition.id}`,
      0,
    );
    return draw < definition.annual_probability * multiplier;
  });
}

/** Structured supply shock advance input exchanged between supply shocks callers. */
export interface SupplyShockAdvanceInput {
  readonly state: FarmState;
  readonly clock: SupplyShockClock;
  readonly definitions: readonly SupplyShockDefinition[];
  readonly seed: string;
  readonly frequencyMultiplier?: number;
  readonly products?: ProductCatalog;
}

/** Structured supply shock advance result exchanged between supply shocks callers. */
export interface SupplyShockAdvanceResult {
  readonly state: FarmState;
  readonly started: readonly SupplyShockRecordState[];
  readonly expired: readonly SupplyShockRecordState[];
}

/**
 * Advances the annual shock lottery, expires finished shocks and revalidates
 * pending input orders and marketing contracts against the new active set.
 */
export function advanceSupplyShocks(
  input: SupplyShockAdvanceInput,
): SupplyShockAdvanceResult {
  const clock = input.clock;
  const records = input.state.supplyShocks?.records ?? [];
  const expired = records.filter(
    (record) => record.status === 'active' && supplyShockExpired(record, clock),
  );
  const recordsNext = [...expireSupplyShocks(records, clock)];
  const started: SupplyShockRecordState[] = [];
  const lastYear = input.state.supplyShocks?.lastUpdateYearIndex;
  if (lastYear !== clock.yearIndex) {
    const multiplier =
      input.frequencyMultiplier ??
      shockFrequencyMultiplierFor(input.state.runConfig);
    const rolled = rollSupplyShocks({
      seed: input.seed,
      definitions: input.definitions,
      yearIndex: clock.yearIndex,
      day: 1,
      frequencyMultiplier: multiplier,
    });
    for (const definition of rolled) {
      if (
        recordsNext.some(
          (record) =>
            record.status === 'active' && record.shockId === definition.id,
        )
      ) {
        continue;
      }
      const record = createSupplyShockRecord({
        id: uniqueShockId(clock.yearIndex, definition.id, recordsNext),
        definition,
        clock,
        seed: input.seed,
        ...(input.products === undefined
          ? {}
          : {
              affectedProductIds: productIdsForCategories(
                input.products,
                definition.affected_product_categories,
              ),
            }),
      });
      recordsNext.push(record);
      started.push(record);
    }
  }

  let next: FarmState = {
    ...input.state,
    supplyShocks: {
      records: recordsNext,
      lastUpdateYearIndex: clock.yearIndex,
      lastUpdateDay: clock.day,
    },
  };
  if (started.length > 0) {
    next = revalidateSupplyShockExposure({
      state: next,
      clock,
      active: activeSupplyShocks(recordsNext, clock),
      started,
      ...(input.products === undefined ? {} : { products: input.products }),
    }).state;
  }
  next = appendShockNotices(next, clock, started, expired);
  return { state: next, started, expired };
}

/** Builds the canonical markets-tick hook for supply shocks. */
export function createSupplyShockSystem(options: {
  readonly definitions: readonly SupplyShockDefinition[];
  readonly seed?: string;
  readonly frequencyMultiplier?: number;
  readonly products?: ProductCatalog;
}): TickSystem {
  return {
    name: 'supplyShocks',
    run: (state, context) => {
      const clock = context.completedClock;
      const seed = options.seed ?? systemSeed(context);
      return advanceSupplyShocks({
        state,
        clock,
        definitions: options.definitions,
        seed,
        ...(options.frequencyMultiplier === undefined
          ? {}
          : { frequencyMultiplier: options.frequencyMultiplier }),
        ...(options.products === undefined
          ? {}
          : { products: options.products }),
      }).state;
    },
  };
}

/** Structured supply shock revalidation result exchanged between supply shocks callers. */
export interface SupplyShockRevalidationResult {
  readonly state: FarmState;
  readonly adjustedOrderIds: readonly string[];
  readonly delayedScheduledIds: readonly string[];
  readonly delayedContractIds: readonly string[];
}

/**
 * Revalidates active purchases and contracts after a new shock starts.
 * Rationed input deliveries are reduced and refunded; transport/bridge shocks
 * push pending deliveries to the published re-route date. Deliveries already
 * rationed when a shock started stay reduced when it later expires.
 */
export function revalidateSupplyShockExposure(input: {
  readonly state: FarmState;
  readonly clock: SupplyShockClock;
  readonly active: readonly SupplyShockRecordState[];
  readonly started: readonly SupplyShockRecordState[];
  readonly products?: ProductCatalog;
}): SupplyShockRevalidationResult {
  if (input.started.length === 0) {
    return {
      state: input.state,
      adjustedOrderIds: [],
      delayedScheduledIds: [],
      delayedContractIds: [],
    };
  }
  const startedCategories = new Set(
    input.started.flatMap((record) => [
      record.category,
      ...(record.affectedProductCategories ?? []),
    ]),
  );
  const productCategoryById = new Map(
    (input.products?.products ?? []).map((product) => [
      product.id,
      product.category,
    ]),
  );
  let next = input.state;
  let ledger = next.ledger;
  let cashChanged = false;
  const adjustedOrderIds: string[] = [];
  const delayedScheduledIds: string[] = [];
  const notices = [...next.notices];
  const noticeIds = new Set(notices.map((notice) => notice.id));
  const scheduled: ScheduledItemState[] = [];

  for (const order of next.scheduled) {
    const isFuelDelivery = order.kind === 'fuel_delivery';
    if (
      (order.kind !== 'input_delivery' && !isFuelDelivery) ||
      order.productId === undefined ||
      order.quantity === undefined ||
      order.quantity <= 0
    ) {
      scheduled.push(order);
      continue;
    }
    const category =
      productCategoryById.get(order.productId) ??
      (isFuelDelivery || order.productId === 'diesel' ? 'fuel' : undefined);
    if (
      category === undefined ||
      !startedCategories.has(category as SupplyShockRecordState['category'])
    ) {
      scheduled.push(order);
      continue;
    }
    const shockCategory = category as SupplyShockRecordState['category'];
    const rationingPct = supplyShockRationingPct(
      input.active,
      shockCategory,
      order.productId,
    );
    if (rationingPct >= 100) {
      scheduled.push(order);
      continue;
    }
    const substitutes = supplyShockSubstitutes(
      input.active,
      shockCategory,
      order.productId,
    );
    const rationed = rationedSupplyQuantity({
      desiredQuantity: order.quantity,
      rationingPct,
      ...(substitutes.length === 0 ? {} : { substitutes }),
    });
    const quantity = Math.round(rationed.availableQuantity * 1000) / 1000;
    if (quantity >= order.quantity) {
      scheduled.push(order);
      continue;
    }
    const oldAmount = order.amountCents ?? 0;
    const amountCents =
      oldAmount <= 0
        ? 0
        : Math.max(
            0,
            Math.round((oldAmount * quantity) / Math.max(order.quantity, 1e-9)),
          );
    const refundCents = Math.max(0, oldAmount - amountCents);
    if (refundCents > 0) {
      ledger = postLedgerEntry(
        ledger,
        next.clock,
        `Supply shock refund: ${order.id}`,
        [
          { accountId: 'cash', direction: 'debit', amountCents: refundCents },
          {
            accountId: 'prepaid_expenses',
            direction: 'credit',
            amountCents: refundCents,
          },
        ],
      );
      cashChanged = true;
    }
    adjustedOrderIds.push(order.id);
    const noticeId = `NOTICE-SHOCK-ORDER-${order.id}`;
    if (!noticeIds.has(noticeId)) {
      noticeIds.add(noticeId);
      notices.push({
        id: noticeId,
        day: input.clock.day,
        yearIndex: input.clock.yearIndex,
        phase: next.clock.phase,
        code: isFuelDelivery ? 'FUEL_RATIONED' : 'SUPPLY_SHOCK_ORDER_RATIONED',
        message: isFuelDelivery
          ? `Fuel delivery ${order.id} rationed to ${quantity} ${order.unit ?? 'L'} after ${shockCategory} rationing`
          : `Input order ${order.id} revalidated to ${quantity} ${order.unit ?? 'units'} after ${shockCategory} rationing`,
      });
    }
    if (quantity > 0) {
      scheduled.push({
        ...order,
        quantity,
        amountCents: amountCents > 0 ? amountCents : order.amountCents,
      });
    }
  }
  next = {
    ...next,
    ledger,
    ...(cashChanged
      ? {
          finance: {
            ...next.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }
      : {}),
    scheduled,
  };

  const delayShocks = input.started.filter(
    (record) => record.category === 'bridge' || record.category === 'transport',
  );
  if (delayShocks.length > 0) {
    const delayDays = Math.max(
      1,
      Math.min(
        60,
        Math.max(
          ...delayShocks.map(
            (record) => daysUntilExpiry(record, input.clock) + 1,
          ),
        ),
      ),
    );
    next = {
      ...next,
      scheduled: next.scheduled.map((item) => {
        const affectedDeliveryCategory =
          item.kind === 'input_delivery' || item.kind === 'fuel_delivery'
            ? (productCategoryById.get(item.productId ?? '') ??
              (item.productId === 'diesel' ? 'fuel' : undefined))
            : undefined;
        const isDelayTarget =
          item.kind === 'delivery' ||
          (affectedDeliveryCategory !== undefined &&
            delayShocks.some(
              (record) =>
                record.category === affectedDeliveryCategory ||
                record.affectedProductCategories?.includes(
                  affectedDeliveryCategory,
                ) === true ||
                record.affectedProductIds?.includes(item.productId ?? '') ===
                  true,
            ));
        if (
          !isDelayTarget ||
          item.dueYearIndex === undefined ||
          !isOnOrAfter(
            item.dueYearIndex,
            item.dueDay,
            input.clock.yearIndex,
            input.clock.day,
          )
        ) {
          return item;
        }
        const shifted = addDays(item.dueYearIndex, item.dueDay, delayDays);
        delayedScheduledIds.push(item.id);
        return {
          ...item,
          dueYearIndex: shifted.yearIndex,
          dueDay: shifted.day,
        };
      }),
    };
    const contracts = next.market?.contracts ?? [];
    const delayedContractIds: string[] = [];
    const shiftedContracts = contracts.map((contract) => {
      if (
        contract.status !== 'open' ||
        !isOnOrAfter(
          contract.deliveryYearIndex,
          contract.deliveryDay,
          input.clock.yearIndex,
          input.clock.day,
        )
      ) {
        return contract;
      }
      const shifted = addDays(
        contract.deliveryYearIndex,
        contract.deliveryDay,
        delayDays,
      );
      delayedContractIds.push(contract.id);
      return {
        ...contract,
        deliveryYearIndex: shifted.yearIndex,
        deliveryDay: shifted.day,
      };
    });
    if (delayedContractIds.length > 0 && next.market !== undefined) {
      next = {
        ...next,
        market: { ...next.market, contracts: shiftedContracts },
      };
    }
    return {
      state: {
        ...next,
        notices,
      },
      adjustedOrderIds,
      delayedScheduledIds,
      delayedContractIds,
    };
  }

  return {
    state: { ...next, notices },
    adjustedOrderIds,
    delayedScheduledIds,
    delayedContractIds: [],
  };
}

/** Append shock notices. */
function appendShockNotices(
  state: FarmState,
  clock: SupplyShockClock,
  started: readonly SupplyShockRecordState[],
  expired: readonly SupplyShockRecordState[],
): FarmState {
  if (started.length === 0 && expired.length === 0) return state;
  const notices = [...state.notices];
  const existing = new Set(notices.map((notice) => notice.id));
  for (const record of started) {
    const id = `NOTICE-SHOCK-START-${record.id}`;
    if (existing.has(id)) continue;
    existing.add(id);
    notices.push({
      id,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: state.clock.phase,
      code: 'SUPPLY_SHOCK_STARTED',
      message: `${record.shockId} started in ${record.category}`,
    });
  }
  for (const record of expired) {
    const id = `NOTICE-SHOCK-EXPIRED-${record.id}`;
    if (existing.has(id)) continue;
    existing.add(id);
    notices.push({
      id,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: state.clock.phase,
      code: 'SUPPLY_SHOCK_EXPIRED',
      message: `${record.shockId} expired`,
    });
  }
  return { ...state, notices };
}

/** Product ids for categories. */
function productIdsForCategories(
  products: ProductCatalog,
  categories: readonly string[],
): readonly string[] {
  const wanted = new Set(categories);
  return products.products
    .filter((product) => wanted.has(product.category))
    .map((product) => product.id);
}

/** Unique shock id. */
function uniqueShockId(
  yearIndex: number,
  definitionId: string,
  records: readonly SupplyShockRecordState[],
): string {
  const base = `SS-${yearIndex}-${definitionId}`;
  let id = base;
  let suffix = 2;
  const used = new Set(records.map((record) => record.id));
  while (used.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

/** Days until expiry. */
function daysUntilExpiry(
  record: SupplyShockRecordState,
  clock: SupplyShockClock,
): number {
  return Math.max(
    0,
    absoluteDay(record.expiresYearIndex, record.expiresDay) -
      absoluteDay(clock.yearIndex, clock.day),
  );
}

/** Is on or after. */
function isOnOrAfter(
  yearIndex: number,
  day: number,
  clockYearIndex: number,
  clockDay: number,
): boolean {
  return absoluteDay(yearIndex, day) >= absoluteDay(clockYearIndex, clockDay);
}

/** Absolute day. */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * 365 + (day - 1);
}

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

/** Is year. */
function isYear(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Is day. */
function isDay(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= 365;
}
