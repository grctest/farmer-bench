/**
 * Specialty-crop post-harvest lines: wash/pack, cooling and grading.
 *
 * Lines are capital structures with bounded daily capacity. Processing a lot
 * charges labour and utilities, trims a small loss and raises the lot's grade
 * and value — the premium a real packhouse earns for handling and cooling.
 */
import {
  type BushelCrop,
  bushelsToKilograms,
  hundredweightsToKilograms,
  kilogramsToBushels,
  kilogramsToHundredweights,
  kilogramsToPounds,
  kilogramsToShortTons,
  kilogramsToTonnes,
  poundsToKilograms,
  shortTonsToKilograms,
  tonnesToKilograms,
} from '../core/units.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState, InventoryLotState } from './state/types.ts';

/** Published post-harvest line profiles (provisional bands). */
// @lat: [[crop-operations#Crop operations#Hauling and storage]]
export const POSTHARVEST_LINES = {
  wash_pack: {
    id: 'wash_pack',
    label: 'Wash and pack line',
    capitalCents: 1_200_000,
    capacityKgPerDay: 4000,
    labourMinutesPerKg: 0.8,
    energyCentsPerKg: 1,
    valuePremiumPct: 18,
    trimLossPct: 0.03,
    grade: 'A',
  },
  hydro_cooler: {
    id: 'hydro_cooler',
    label: 'Hydro-cooler',
    capitalCents: 900_000,
    capacityKgPerDay: 6000,
    labourMinutesPerKg: 0.3,
    energyCentsPerKg: 2,
    valuePremiumPct: 12,
    trimLossPct: 0.01,
    grade: 'A',
  },
  forced_air_cooler: {
    id: 'forced_air_cooler',
    label: 'Forced-air cooler',
    capitalCents: 700_000,
    capacityKgPerDay: 5000,
    labourMinutesPerKg: 0.25,
    energyCentsPerKg: 3,
    valuePremiumPct: 10,
    trimLossPct: 0.01,
    grade: 'A',
  },
  grader_sizer: {
    id: 'grader_sizer',
    label: 'Grader/sizer',
    capitalCents: 500_000,
    capacityKgPerDay: 8000,
    labourMinutesPerKg: 0.4,
    energyCentsPerKg: 1,
    valuePremiumPct: 22,
    trimLossPct: 0.04,
    grade: 'A',
  },
} as const;

/** One post-harvest line id. */
export type PostharvestLineId = keyof typeof POSTHARVEST_LINES;

/** One installed line. */
export interface PostharvestLineState {
  readonly id: string;
  readonly kind: PostharvestLineId;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly conditionPct: number;
}

/** Line collection on extended state. */
export interface PostharvestState {
  readonly lines: readonly PostharvestLineState[];
  readonly processedKg?: Readonly<
    Record<string, Readonly<Record<string, number>>>
  >;
}

/** Upper bound on installed lines and processed kg per day. */
export const MAX_POSTHARVEST_LINES = 8;

/** Number of recent days retained in the processed-mass ledger. */
export const POSTHARVEST_PROCESSING_WINDOW_DAYS = 7;

/** Crop ids that have a published standard bushel weight. */
const BUSHEL_CROP_ALIASES: Readonly<Record<string, BushelCrop>> = {
  corn: 'corn',
  corn_early: 'corn',
  soybean: 'soybeans',
  soybeans: 'soybeans',
  wheat: 'wheat',
  winter_wheat: 'wheat',
  spring_wheat: 'wheat',
  oats: 'oats',
  barley: 'barley',
  canola: 'canola',
  sorghum: 'sorghum',
};

/**
 * Shared native-unit → kg converter for raw harvest lots. Returns undefined
 * for an unknown unit or a bushel crop with no published test weight so the
 * caller can reject the lot instead of pricing native units as kilograms.
 */
export function lotQuantityKg(
  unit: string,
  productId: string,
  quantity: number,
): number | undefined {
  if (!Number.isSafeInteger(quantity) || quantity < 0) return undefined;
  switch (unit) {
    case 'kg':
      return quantity;
    case 'lb':
      return poundsToKilograms(quantity);
    case 'cwt':
      return hundredweightsToKilograms(quantity);
    case 't':
    case 'short_ton':
      return shortTonsToKilograms(quantity);
    case 'tonne':
    case 'metric_ton':
      return tonnesToKilograms(quantity);
    case 'bu': {
      const crop = BUSHEL_CROP_ALIASES[productId];
      return crop === undefined
        ? undefined
        : bushelsToKilograms(crop, quantity);
    }
    default:
      return undefined;
  }
}

/** Converts a processed mass back to the lot's native unit. */
export function kgToLotUnit(
  kilograms: number,
  unit: string,
  productId: string,
): number | undefined {
  const positive = Math.max(1, Math.round(kilograms));
  switch (unit) {
    case 'kg':
      return positive;
    case 'lb':
      return Math.max(1, Math.round(kilogramsToPounds(kilograms)));
    case 'cwt':
      return Math.max(1, Math.round(kilogramsToHundredweights(kilograms)));
    case 't':
    case 'short_ton':
      return Math.max(1, Math.round(kilogramsToShortTons(kilograms)));
    case 'tonne':
    case 'metric_ton':
      return Math.max(1, Math.round(kilogramsToTonnes(kilograms)));
    case 'bu': {
      const crop = BUSHEL_CROP_ALIASES[productId];
      return crop === undefined
        ? undefined
        : Math.max(1, Math.round(kilogramsToBushels(crop, kilograms)));
    }
    default:
      return undefined;
  }
}

/** Keeps only a bounded rolling window of processed-mass day keys. */
export function pruneProcessedDays(
  processedKg:
    | Readonly<Record<string, Readonly<Record<string, number>>>>
    | undefined,
  clock: SimClock,
): Readonly<Record<string, Readonly<Record<string, number>>>> | undefined {
  if (processedKg === undefined) return undefined;
  const now = clock.yearIndex * 365 + clock.day;
  const kept = Object.fromEntries(
    Object.entries(processedKg).filter(([dayKey]) => {
      const match = /^(\d+):(\d+)$/.exec(dayKey);
      if (match === null) return false;
      const ordinal = Number(match[1]) * 365 + Number(match[2]);
      return (
        ordinal >= now - POSTHARVEST_PROCESSING_WINDOW_DAYS && ordinal <= now
      );
    }),
  );
  return Object.keys(kept).length === 0 ? undefined : kept;
}

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly postharvest?: PostharvestState;
  }
}

/** True when a string names a published post-harvest line. */
export function isPostharvestLineId(value: string): value is PostharvestLineId {
  return Object.hasOwn(POSTHARVEST_LINES, value);
}

/** Result of a post-harvest action. */
export type PostharvestResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly revenueCents: number;
      readonly costCents: number;
      readonly lotId?: string;
    }
  | { readonly ok: false; readonly code: string };

/** Buys a line and adds it to structures so NAV already includes it. */
export function buildPostharvestLine(
  state: FarmState,
  kind: PostharvestLineId,
  clock: SimClock,
): PostharvestResult {
  const profile = POSTHARVEST_LINES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const lines = state.extendedSystems?.postharvest?.lines ?? [];
  if (lines.length >= MAX_POSTHARVEST_LINES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const line: PostharvestLineState = {
    id: `POST-${clock.yearIndex}-${lines.length + 1}`,
    kind,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    conditionPct: 100,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Post-harvest line: ${profile.label}`,
    [
      {
        accountId: 'equipment',
        direction: 'debit',
        amountCents: profile.capitalCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: profile.capitalCents,
      },
    ],
  );
  return {
    ok: true,
    revenueCents: 0,
    costCents: profile.capitalCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures: [
        ...state.structures,
        {
          id: line.id,
          name: profile.label,
          capacity: profile.capacityKgPerDay,
          capacityUnit: 'kg/day',
          condition: 100,
          resaleValueCents: profile.capitalCents,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        postharvest: {
          lines: [...lines, line],
          ...(state.extendedSystems?.postharvest?.processedKg === undefined
            ? {}
            : { processedKg: state.extendedSystems.postharvest.processedKg }),
        },
      },
    },
  };
}

/** Processes one inventory lot through an installed line. */
export function processHarvestLot(
  state: FarmState,
  lotId: string,
  lineId: string,
  clock: SimClock,
): PostharvestResult {
  const line = (state.extendedSystems?.postharvest?.lines ?? []).find(
    (entry) => entry.id === lineId,
  );
  if (line === undefined || line.conditionPct <= 0) {
    return { ok: false, code: 'UNKNOWN_ID' };
  }
  const profile = POSTHARVEST_LINES[line.kind];
  const index = state.inventory.findIndex((lot) => lot.id === lotId);
  const lot = state.inventory[index];
  if (lot === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (!Number.isSafeInteger(lot.quantity) || lot.quantity <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const lotKg = lotQuantityKg(lot.unit, lot.productId, lot.quantity);
  if (lotKg === undefined || lotKg <= 0) {
    return { ok: false, code: 'INVALID_UNIT' };
  }
  const dayKey = `${clock.yearIndex}:${clock.day}`;
  const retainedDays = pruneProcessedDays(
    state.extendedSystems?.postharvest?.processedKg,
    clock,
  );
  const today = retainedDays?.[dayKey] ?? {};
  const processed: Readonly<Record<string, number>> = Object.fromEntries(
    Object.entries(today).filter((entry) => typeof entry[1] === 'number'),
  );
  const remaining = Math.max(
    0,
    profile.capacityKgPerDay - (processed[lineId] ?? 0),
  );
  const consumedKg = Math.min(lotKg, Math.round(remaining));
  if (consumedKg <= 0) return { ok: false, code: 'CAPACITY_EXCEEDED' };
  const consumedUnits = kgToLotUnit(consumedKg, lot.unit, lot.productId);
  if (consumedUnits === undefined || consumedUnits <= 0) {
    return { ok: false, code: 'INVALID_UNIT' };
  }
  const labourCents = Math.round(
    (profile.labourMinutesPerKg * consumedKg * 1800) / 60,
  );
  const energyCents = Math.round(profile.energyCentsPerKg * consumedKg);
  const costCents = labourCents + energyCents;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const keptKg = Math.round(consumedKg * (1 - profile.trimLossPct));
  if (keptKg <= 0) return { ok: false, code: 'INVALID_QUANTITY' };
  const keptUnits = kgToLotUnit(keptKg, lot.unit, lot.productId);
  if (keptUnits === undefined || keptUnits <= 0) {
    return { ok: false, code: 'INVALID_UNIT' };
  }
  const valuePerKg = lot.valueCents / lotKg;
  const processedValue = Math.round(
    valuePerKg * keptKg * (1 + profile.valuePremiumPct / 100),
  );
  const remainingValue = Math.round(
    valuePerKg * Math.max(0, lotKg - consumedKg),
  );
  const premiumCents = Math.max(
    0,
    processedValue - Math.round(valuePerKg * keptKg),
  );
  const gradedLot: InventoryLotState = {
    id: `${lot.id}-GRADED`,
    productId: lot.productId,
    unit: lot.unit,
    quantity: keptUnits,
    valueCents: processedValue,
    grade: profile.grade,
    ...(lot.seedLotId === undefined ? {} : { seedLotId: lot.seedLotId }),
  };
  const fullyConsumed = consumedUnits >= lot.quantity;
  const rawLot: InventoryLotState | null = fullyConsumed
    ? null
    : {
        ...lot,
        quantity: lot.quantity - consumedUnits,
        valueCents: remainingValue,
      };
  const inventory = [
    ...state.inventory.slice(0, index),
    ...(rawLot === null ? [] : [rawLot]),
    gradedLot,
    ...state.inventory.slice(index + 1),
  ];
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Post-harvest ${profile.label}: ${lotId}`,
    [
      { accountId: 'labor', direction: 'debit', amountCents: labourCents },
      { accountId: 'utilities', direction: 'debit', amountCents: energyCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    revenueCents: premiumCents,
    costCents,
    lotId: gradedLot.id,
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        postharvest: {
          lines: state.extendedSystems?.postharvest?.lines ?? [],
          processedKg: {
            ...(retainedDays ?? {}),
            [dayKey]: {
              ...processed,
              [lineId]: (processed[lineId] ?? 0) + consumedKg,
            },
          },
        },
      },
    },
  };
}
