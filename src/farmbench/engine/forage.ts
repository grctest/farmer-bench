/**
 * Forage enterprise: weather-driven hay making, storage and feed budgeting.
 *
 * The seam is optional. With no forage work order the existing instant
 * `manage_pasture cut` path is unchanged, so standard runs keep their hashes.
 * Baled lots also mint ordinary `hay` inventory so existing ration/feed paths
 * can consume them without a parallel feed economy.
 */
// @lat: [[crops#Forage enterprise]]
import { uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { isEventActive } from './events.ts';
import { FORAGE_TEST_TURNAROUND_DAYS } from './forage-constants.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { dailyForageAllowanceKgPerHead } from './livestock-nutrition.ts';
import type { CropStand } from './phenology.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { NoticeState } from './state/record-state.ts';
import type { FarmState } from './state/types.ts';
import { consumeInventoryQuantity } from './storage-logistics.ts';
import { dailyWeather } from './weather.ts';

/**
 * Published forage crops with provisional yield and quality bands. Only ids
 * that exist in the plantable crop catalog are eligible: unplantable ids would
 * advertise a status band no field can ever satisfy.
 */
export const FORAGE_CROPS = {
  alfalfa: {
    label: 'Alfalfa',
    targetMoisturePct: 18,
    baseQuality: 92,
    yieldKgHa: 6_000,
  },
} as const;

/** One forage crop id. */
export type ForageCropId = keyof typeof FORAGE_CROPS;

/** True when a string names a published forage crop. */
export function isForageCropId(value: string): value is ForageCropId {
  return Object.hasOwn(FORAGE_CROPS, value);
}

/** Standing crops that may legitimately be cut for forage. */
const FORAGE_COMPATIBLE_STANDS = new Set([
  ...Object.keys(FORAGE_CROPS),
  'cover_mix',
  'clover',
  'vetch',
  'cereal_rye',
]);

/** True when a field stand can be cut for hay (bare fields are legacy-eligible). */
function standCanBeCut(stand: CropStand | undefined): boolean {
  if (stand === undefined || stand.stage === 'failed') return true;
  if (FORAGE_COMPATIBLE_STANDS.has(stand.cropId)) return true;
  return stand.stage === 'mature';
}

/** Published storage kinds with monthly spoilage bands. */
export const FORAGE_STORAGE = {
  barn: { label: 'Under roof', monthlyLossPct: 0.5, costCentsPerKg: 0 },
  field: { label: 'Field stack', monthlyLossPct: 4, costCentsPerKg: 0 },
  bag: { label: 'Wrapped bag', monthlyLossPct: 1.5, costCentsPerKg: 2 },
  bunker: { label: 'Silage bunker', monthlyLossPct: 2.5, costCentsPerKg: 1 },
} as const;

/** One storage kind id. */
export type ForageStorageId = keyof typeof FORAGE_STORAGE;

/** True when a string names a published storage kind. */
export function isForageStorageId(value: string): value is ForageStorageId {
  return Object.hasOwn(FORAGE_STORAGE, value);
}

/** Daily standing-forage share lost when a declared drought withers pasture. */
export const DROUGHT_WITHER_SHARE_PER_DAY = 0.02;

/** Standing grazed forage after a day of drought withering. */
export function witherGrazedForage(
  forageKgHa: number | undefined,
  drought: boolean,
): number {
  const standing = Math.max(0, forageKgHa ?? 0);
  if (!drought) return standing;
  return (
    Math.round(standing * (1 - DROUGHT_WITHER_SHARE_PER_DAY) * 1000) / 1000
  );
}

/**
 * Writes a bounded pasture acreage onto a field. Acres cannot exceed the
 * field's deeded area, so the grazing lever never invents land.
 */
export function setPastureAcres(
  state: FarmState,
  fieldId: string,
  acres: number,
): FarmState {
  const index = state.fields.findIndex((field) => field.id === fieldId);
  if (index < 0 || !Number.isFinite(acres) || acres < 0) return state;
  const bounded = Math.min(state.fields[index]?.acres ?? 0, acres);
  if (state.fields[index]?.pastureAcres === bounded) return state;
  return {
    ...state,
    fields: state.fields.map((field, fieldIndex) =>
      fieldIndex === index ? { ...field, pastureAcres: bounded } : field,
    ),
  };
}

/** Bounds on retained forage records. */
export const MAX_FORAGE_FIELDS = 24;
export const MAX_FORAGE_LOTS = 24;
export const MAX_FORAGE_TESTS = 24;

/** Lab cost and turnaround for a forage quality test. */
export const FORAGE_TEST_COST_CENTS = 4_500;
export { FORAGE_TEST_TURNAROUND_DAYS };

/** One field's current cutting/curing state. */
export interface ForageFieldRecord {
  readonly fieldId: string;
  readonly cropId: ForageCropId;
  readonly cutYearIndex: number;
  readonly cutDay: number;
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly rainHits: number;
  readonly status: 'curing' | 'ready' | 'baled';
}

/** One harvested forage lot with detailed provenance. */
export interface ForageLotRecord {
  readonly id: string;
  readonly inventoryLotId: string;
  readonly fieldId: string;
  readonly cropId: ForageCropId;
  readonly storageId: ForageStorageId;
  readonly harvestedYearIndex: number;
  readonly harvestedDay: number;
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly quantityKg: number;
  readonly valueCentsPerKg: number;
  readonly testedRfv?: number | undefined;
  readonly depleted: boolean;
}

/** One bounded lab test with a seeded turnaround. */
export interface ForageTestRecord {
  readonly id: string;
  readonly lotId: string;
  readonly orderedYearIndex: number;
  readonly orderedDay: number;
  readonly resultDay: number;
  readonly rfv?: number | undefined;
}

/** Agent-authored winter feed budget. */
export interface ForageBudgetRecord {
  readonly targetHeadDays: number;
  readonly note: string;
  readonly setYearIndex: number;
  readonly setDay: number;
}

/** Optional farm-level forage state. */
export interface ForageState {
  readonly fields: readonly ForageFieldRecord[];
  readonly lots: readonly ForageLotRecord[];
  readonly tests: readonly ForageTestRecord[];
  readonly budget?: ForageBudgetRecord | undefined;
}

/** Augmentation: forage state is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly forage?: ForageState;
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    /** Lab-derived relative feed value; never a caller-supplied price mark. */
    readonly testedRfv?: number;
  }
}

/** Result of a forage action. */
export type ForageResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | { readonly ok: false; readonly state: FarmState; readonly code: string };

/** Returns the forage seam, or undefined when unused. */
export function forageFor(state: FarmState): ForageState | undefined {
  return state.extendedSystems?.forage;
}

/** Replaces the forage seam while keeping all other extended seams. */
function withForage(state: FarmState, forage: ForageState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, forage },
  };
}

/** Posts a balanced cost to one expense account and cash. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: string,
): FarmState {
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId, direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Starts a cut: standing forage becomes a curing windrow. */
function beginForageCut(
  state: FarmState,
  fieldId: string,
  cropId: ForageCropId,
  clock: SimClock,
  seed: string,
): ForageResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  if (!isForageCropId(cropId))
    return { ok: false, state, code: 'UNKNOWN_PRODUCT' };
  if (!standCanBeCut(field.cropStand))
    return { ok: false, state, code: 'NO_FORAGE_STAND' };
  const current = forageFor(state);
  const fields = current?.fields ?? [];
  if (
    fields.some((item) => item.fieldId === fieldId && item.status !== 'baled')
  ) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  if (fields.length >= MAX_FORAGE_FIELDS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const weather = dailyWeather(seed, clock.day);
  const profile = FORAGE_CROPS[cropId];
  const moisturePct = Math.round(
    Math.min(88, Math.max(55, 68 + (weather.relativeHumidityPct - 70) * 0.25)),
  );
  const record: ForageFieldRecord = {
    fieldId,
    cropId,
    cutYearIndex: clock.yearIndex,
    cutDay: clock.day,
    moisturePct,
    qualityPct: profile.baseQuality,
    rainHits: 0,
    status: 'curing',
  };
  const grazedFields =
    field.forageKgHa === undefined
      ? state.fields
      : state.fields.map((item) =>
          item.id === fieldId
            ? {
                ...item,
                forageKgHa: 0,
                lastForageCutYearIndex: clock.yearIndex,
                lastForageCutDay: clock.day,
              }
            : item,
        );
  return {
    ok: true,
    state: {
      ...withForage(state, {
        fields: [...fields, record],
        lots: current?.lots ?? [],
        tests: current?.tests ?? [],
        ...(current?.budget === undefined ? {} : { budget: current.budget }),
      }),
      fields: grazedFields,
    },
    data: { id: fieldId, costCents: 0 },
  };
}

/** Advances one curing windrow by a day of real weather. */
function advanceCuring(
  record: ForageFieldRecord,
  seed: string,
  day: number,
): ForageFieldRecord {
  const weather = dailyWeather(seed, day);
  const drying =
    Math.max(0, (weather.tMaxC + weather.tMinC) / 2 - 8) * 0.45 +
    (100 - weather.relativeHumidityPct) * 0.12;
  const rained = weather.precipMm > 1;
  const moisturePct = Math.round(
    Math.min(90, Math.max(12, record.moisturePct - drying + (rained ? 9 : 0))),
  );
  const rainHits = record.rainHits + (rained ? 1 : 0);
  const qualityPct = Math.max(
    35,
    Math.round(
      record.qualityPct - (rained ? 6 : 0) - (moisturePct > 30 ? 1 : 0),
    ),
  );
  const profile = FORAGE_CROPS[record.cropId];
  return {
    ...record,
    moisturePct,
    rainHits,
    qualityPct,
    status: moisturePct <= profile.targetMoisturePct ? 'ready' : 'curing',
  };
}

/** Night pass: cures windrows, spoils stored lots and resolves lab results. */
export function advanceForageNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const current = forageFor(state);
  if (
    current === undefined ||
    (current.fields.length === 0 &&
      current.lots.length === 0 &&
      current.tests.length === 0)
  ) {
    return state;
  }
  const ordinal = clock.yearIndex * 365 + clock.day;
  const fields = current.fields.map((record) =>
    record.status === 'baled' ||
    record.cutYearIndex * 365 + record.cutDay === ordinal
      ? record
      : advanceCuring(record, seed, clock.day),
  );
  let inventory = state.inventory;
  const lots = current.lots.map((lot) => {
    if (lot.depleted) return lot;
    const profile = FORAGE_STORAGE[lot.storageId];
    const roll = uniform(
      seed,
      'forage.spoilage',
      clock.day,
      `lot:${lot.id}`,
      0,
    );
    const moistureMultiplier = lot.moisturePct > 22 ? 1.6 : 1;
    const dailyLossRate =
      (profile.monthlyLossPct * moistureMultiplier) / 100 / 30;
    const held = inventory.find((item) => item.id === lot.inventoryLotId);
    const lossKg = Math.max(
      0,
      Math.min(
        Math.floor(lot.quantityKg),
        Math.floor(held?.quantity ?? 0),
        Math.floor(lot.quantityKg * dailyLossRate),
      ),
    );
    if (lossKg > 0 && held !== undefined) {
      inventory = consumeInventoryQuantity(inventory, held.id, lossKg);
    }
    const remainingKg = Math.max(0, lot.quantityKg - lossKg);
    return {
      ...lot,
      quantityKg: remainingKg,
      qualityPct:
        roll < dailyLossRate
          ? Math.max(30, Math.round(lot.qualityPct - 1))
          : lot.qualityPct,
      depleted: remainingKg <= 1e-9,
    };
  });
  const tests = current.tests.map((test) => {
    if (test.rfv !== undefined) return test;
    if (ordinal < test.resultDay) return test;
    const lot = current.lots.find((item) => item.id === test.lotId);
    const baseRfv = lot?.qualityPct ?? 80;
    const noise = uniform(seed, 'forage', clock.day, `test:${test.id}`, 0);
    return { ...test, rfv: Math.round(baseRfv + (noise - 0.5) * 16) };
  });
  const lotsWithResults = lots.map((lot) => {
    const resolved = tests.find(
      (test) => test.lotId === lot.id && test.rfv !== undefined,
    );
    const rfv = resolved?.rfv;
    if (rfv === undefined || rfv === lot.testedRfv) return lot;
    const rfvFactor = Math.max(0.6, Math.min(1.2, rfv / 100));
    const valueCentsPerKg = Math.max(
      6,
      Math.round(lot.valueCentsPerKg * rfvFactor),
    );
    const held = inventory.find((item) => item.id === lot.inventoryLotId);
    if (held !== undefined) {
      const revalued = Math.round(held.quantity * valueCentsPerKg);
      // The lab result is test-derived, never a caller mark. Publishing it on
      // the inventory lot is what lets sale paths scale realized price by RFV.
      inventory = inventory.map((item) =>
        item.id === held.id
          ? { ...item, valueCents: revalued, testedRfv: rfv }
          : item,
      );
    }
    return { ...lot, testedRfv: rfv, valueCentsPerKg };
  });
  const drought =
    isEventActive(state.events, 'drought', clock.ticks) ||
    state.climate?.regime?.kind === 'drought';
  const grazedFields = drought
    ? state.fields.map((field) =>
        (field.pastureAcres ?? 0) > 0
          ? { ...field, forageKgHa: witherGrazedForage(field.forageKgHa, true) }
          : field,
      )
    : state.fields;
  return withForage(
    { ...state, inventory, fields: grazedFields },
    {
      fields,
      lots: lotsWithResults,
      tests,
      ...(current.budget === undefined ? {} : { budget: current.budget }),
    },
  );
}

/** Bales one ready windrow into inventory and a provenance lot. */
function baleForage(
  state: FarmState,
  fieldId: string,
  acres: number,
  storageId: ForageStorageId,
  clock: SimClock,
  _seed: string,
): ForageResult {
  const current = forageFor(state);
  const index =
    current?.fields.findIndex((item) => item.fieldId === fieldId) ?? -1;
  const windrow = current?.fields[index];
  if (windrow === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  const salvage =
    windrow.status !== 'ready' &&
    (windrow.rainHits >= 2 || windrow.qualityPct <= 60);
  if (windrow.status !== 'ready' && !salvage)
    return { ok: false, state, code: 'PREREQUISITE' };
  if (!isForageStorageId(storageId))
    return { ok: false, state, code: 'UNKNOWN_ID' };
  if ((current?.lots.length ?? 0) >= MAX_FORAGE_LOTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const profile = FORAGE_CROPS[windrow.cropId];
  const storage = FORAGE_STORAGE[storageId];
  // Matches the catalog baled-hay price (18¢/kg); quality/moisture discount it.
  const basePrice = 18;
  const qualityFactor = windrow.qualityPct / 100;
  const moistureFactor =
    windrow.moisturePct <= profile.targetMoisturePct ? 1 : 0.75;
  const salvageFactor = salvage ? 0.5 : 1;
  const valueCentsPerKg = Math.max(
    6,
    Math.round(basePrice * qualityFactor * moistureFactor * salvageFactor),
  );
  const quantityKg = Math.max(
    100,
    Math.floor(
      Math.max(0, acres) *
        2.47105 *
        profile.yieldKgHa *
        0.85 *
        qualityFactor *
        (salvage ? 0.7 : 1),
    ),
  );
  const inventoryLotId = `L-FORAGE-${clock.yearIndex}-${clock.day}-${current?.lots.length ?? 0}`;
  const productId =
    (windrow.cropId as string) === 'corn_silage' ? 'silage' : 'hay';
  const lot: ForageLotRecord = {
    id: `FORAGE-${inventoryLotId}`,
    inventoryLotId,
    fieldId,
    cropId: windrow.cropId,
    storageId,
    harvestedYearIndex: clock.yearIndex,
    harvestedDay: clock.day,
    moisturePct: windrow.moisturePct,
    qualityPct: windrow.qualityPct,
    quantityKg,
    valueCentsPerKg,
    depleted: false,
  };
  const costCents = Math.round(quantityKg * storage.costCentsPerKg);
  const paid = pay(
    state,
    clock,
    costCents,
    `Forage storage: ${storageId}`,
    'storage',
  );
  const fields = [...(current?.fields ?? [])];
  fields[index] = { ...windrow, status: 'baled' };
  return {
    ok: true,
    state: {
      ...withForage(paid, {
        fields,
        lots: [...(current?.lots ?? []), lot],
        tests: current?.tests ?? [],
        ...(current?.budget === undefined ? {} : { budget: current.budget }),
      }),
      inventory: [
        ...paid.inventory,
        {
          id: inventoryLotId,
          productId,
          quantity: quantityKg,
          unit: 'kg',
          valueCents: quantityKg * valueCentsPerKg,
          storageQuality: {
            cropId: windrow.cropId,
            curingDays: Math.max(
              0,
              clock.yearIndex * 365 +
                clock.day -
                (windrow.cutYearIndex * 365 + windrow.cutDay),
            ),
            storability: qualityFactor,
            storageLossPct: storage.monthlyLossPct / 100,
            sugarContentPct: 0,
            tarePct: 0,
            storedYearIndex: clock.yearIndex,
            storedDay: clock.day,
          },
        },
      ],
    },
    data: { id: lot.id, costCents },
  };
}

/** Notice carried when a bale order cannot mint a lot; the windrow is retained. */
export function forageBaleBlockedNotice(
  order: WorkOrderState,
  code: string,
  clock: SimClock,
  notices: readonly NoticeState[],
): NoticeState {
  return {
    id: uniqueNoticeId(
      `NOTICE-FORAGE-BALE-BLOCKED-${clock.yearIndex}-${clock.day}-${order.id}`,
      notices,
    ),
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'FORAGE_BALE_BLOCKED',
    message: `Bale order ${order.id} blocked (${code}); windrow kept for rescheduling`,
  };
}

/** True only when a three-day forecast offers a dry cutting window. */
export function forageCutWindow(
  forecast: readonly { readonly precipMm: number }[],
): { readonly canCut: boolean; readonly detail: string } {
  const window = forecast.slice(0, 3);
  const rainDays = window.filter((day) => day.precipMm > 1).length;
  return {
    canCut: rainDays === 0,
    detail:
      rainDays === 0
        ? 'next three days are dry enough to cut'
        : `${rainDays} wet day(s) in the next three days; defer mowing`,
  };
}

/** Settles one forage work order into the opt-in seam. */
export function applyForageWorkOrderCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'forage_field' }
  >,
  clock: SimClock,
  seed: string,
): FarmState {
  if (effectData.operation === 'mow_forage') {
    if (!isForageCropId(effectData.cropId)) return state;
    const cut = beginForageCut(
      state,
      order.fieldId,
      effectData.cropId,
      clock,
      seed,
    );
    return cut.ok ? cut.state : state;
  }
  const current = forageFor(state);
  const index = current?.fields.findIndex(
    (item) => item.fieldId === order.fieldId && item.status !== 'baled',
  );
  if (current === undefined || index === undefined || index < 0) return state;
  const windrow = current.fields[index];
  if (windrow === undefined) return state;
  if (effectData.operation === 'rake_forage') {
    const fields = [...current.fields];
    fields[index] = {
      ...windrow,
      qualityPct: Math.min(100, windrow.qualityPct + 2),
    };
    return withForage(state, {
      fields,
      lots: current.lots,
      tests: current.tests,
      ...(current.budget === undefined ? {} : { budget: current.budget }),
    });
  }
  const storageId = isForageStorageId(effectData.storageId ?? '')
    ? (effectData.storageId as ForageStorageId)
    : 'barn';
  const baled = baleForage(
    state,
    order.fieldId,
    order.acres,
    storageId,
    clock,
    seed,
  );
  if (!baled.ok) {
    // A failed bale must never look like a complete zero-lot order.
    return {
      ...state,
      notices: [
        ...state.notices,
        forageBaleBlockedNotice(order, baled.code, clock, state.notices),
      ],
    };
  }
  return baled.state;
}

/** Orders a paid lab test; the result lands after a seeded turnaround. */
export function testForageLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
): ForageResult {
  const current = forageFor(state);
  if (current === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (!current.lots.some((lot) => lot.id === lotId)) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (current.tests.length >= MAX_FORAGE_TESTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < FORAGE_TEST_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const id = `FORAGE-TEST-${clock.yearIndex}-${clock.day}-${current.tests.length}`;
  const resultDay =
    clock.yearIndex * 365 + clock.day + FORAGE_TEST_TURNAROUND_DAYS;
  const record: ForageTestRecord = {
    id,
    lotId,
    orderedYearIndex: clock.yearIndex,
    orderedDay: clock.day,
    resultDay,
  };
  const paid = pay(
    state,
    clock,
    FORAGE_TEST_COST_CENTS,
    `Forage test: ${lotId}`,
    'crop_protection',
  );
  return {
    ok: true,
    state: withForage(paid, {
      fields: current.fields,
      lots: current.lots,
      tests: [...current.tests, record],
      ...(current.budget === undefined ? {} : { budget: current.budget }),
    }),
    data: { id, costCents: FORAGE_TEST_COST_CENTS },
  };
}

/** Records an agent-authored winter feed budget. */
export function setForageBudget(
  state: FarmState,
  targetHeadDays: number,
  note: string,
  clock: SimClock,
): ForageResult {
  const current = forageFor(state);
  if (!Number.isFinite(targetHeadDays) || targetHeadDays < 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  return {
    ok: true,
    state: withForage(state, {
      fields: current?.fields ?? [],
      lots: current?.lots ?? [],
      tests: current?.tests ?? [],
      budget: {
        targetHeadDays: Math.floor(targetHeadDays),
        note: note.slice(0, 500),
        setYearIndex: clock.yearIndex,
        setDay: clock.day,
      },
    }),
    data: { id: 'forage-budget', costCents: 0 },
  };
}

/** Total head across all herds, for the feed-cover view. */
export function herdHeadCount(state: FarmState): number {
  return state.livestock.reduce((sum, herd) => sum + Math.max(0, herd.head), 0);
}

/** Home-grown feed still in the inventory lots, in kilograms. */
export function availableForageKg(state: FarmState): number {
  const seam = forageFor(state);
  if (seam === undefined) return 0;
  return seam.lots
    .filter((lot) => !lot.depleted)
    .reduce((sum, lot) => {
      const held = state.inventory.find(
        (item) => item.id === lot.inventoryLotId,
      );
      return sum + Math.max(0, held?.quantity ?? 0);
    }, 0);
}

/** Days of home-grown feed cover at the current herd species/head mix. */
export function forageCoverDays(state: FarmState): number {
  const dailyNeed = state.livestock.reduce(
    (sum, herd) =>
      sum +
      Math.max(0, herd.head) * dailyForageAllowanceKgPerHead(herd.speciesId),
    0,
  );
  if (dailyNeed <= 0) return 0;
  return Math.round((availableForageKg(state) / dailyNeed) * 10) / 10;
}

/** Pending work and low cover for the agent. */
export function forageAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const current = forageFor(state);
  if (current === undefined) return [];
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
  }[] = [];
  for (const field of current.fields) {
    if (field.status === 'ready') {
      alerts.push({
        id: `forage:ready:${field.fieldId}`,
        kind: 'event',
        message: `Forage ready to bale on ${field.fieldId}`,
        severity: 'medium',
      });
    }
    if (field.rainHits > 0) {
      alerts.push({
        id: `forage:rain:${field.fieldId}`,
        kind: 'event',
        message: `Rain hit the windrow on ${field.fieldId}`,
        severity: 'low',
      });
    }
  }
  const budget = current.budget;
  const neededDays =
    budget === undefined
      ? 0
      : budget.targetHeadDays / Math.max(1, herdHeadCount(state));
  if (budget !== undefined && forageCoverDays(state) < neededDays) {
    alerts.push({
      id: 'forage:cover',
      kind: 'event',
      message: 'Home-grown feed cover is below the winter budget',
      severity: 'high',
    });
  }
  return alerts;
}
