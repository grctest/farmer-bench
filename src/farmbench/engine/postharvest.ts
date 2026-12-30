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
import { produceGradeForLoss } from './crop-quality.ts';
import {
  FLOWER_NET_WEIGHT_LB_PER_BUNCH,
  FLOWER_SALE_UNIT,
  flowerBunchesToPounds,
  isFlowerCropId,
  isFlowerLot,
} from './flower-contract.ts';
import { LOT_DISPOSAL_COST_CENTS } from './food-safety.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { lienSaleStatusForLot } from './lender.ts';
import { cropShareReservedQuantity } from './market-sale-paths.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import {
  gradedLotExpired,
  isGradedLotId,
  SHELF_LIFE_SPOILAGE_SHARE,
} from './value-added-processing.ts';

/** Published post-harvest line profiles (provisional bands). */
// @lat: [[crop-operations#Crop operations#Specialty post-harvest and protected cultivation]]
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
  flower_grading: {
    id: 'flower_grading',
    label: 'Florist grading bench',
    capitalCents: 350_000,
    capacityKgPerDay: 300,
    labourMinutesPerKg: 12,
    energyCentsPerKg: 2,
    valuePremiumPct: 15,
    trimLossPct: 0,
    grade: 'florist_a',
  },
} as const;

/** One post-harvest line id. */
export type PostharvestLineId = keyof typeof POSTHARVEST_LINES;

export function postharvestProduceGrade(
  lot: InventoryLotState,
  lineGrade: string,
): string {
  const loss = lot.storageQuality?.storageLossPct ?? 0;
  if (!Number.isFinite(loss)) return lineGrade;
  // Bruise stamped at harvest/handling is a grade ceiling alongside holding
  // loss: B at 0.10, C at 0.25 (pumpkin A->B 0.10/B->C 0.25), so a bruised lot
  // cannot grade above its handling truth at any outlet.
  const bruise = Math.max(0, Math.min(1, (lot.bruisePct ?? 0) / 100));
  const chill = Math.max(
    0,
    Math.min(0.3, (lot.storageQuality?.chillingPct ?? 0) / 100),
  );
  const eff = Math.max(loss, bruise, chill);
  if (chill > 0 && eff === chill) return 'chilled';
  return produceGradeForLoss(eff) ?? lineGrade;
}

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

/**
 * The installed post-harvest line whose NAV structure shares this id, if any.
 * Purpose: a line is recorded both in `postharvest.lines` and as a `structures`
 * row under one id, so a structure sale must see the line as occupancy instead
 * of recovering capital while the capacity stays live. Owner: post-harvest;
 * Sync: `buildPostharvestLine` is the only writer of both records.
 */
export function postharvestLineForStructure(
  state: FarmState,
  structureId: string,
): PostharvestLineState | undefined {
  return state.extendedSystems?.postharvest?.lines.find(
    (line) => line.id === structureId,
  );
}

/**
 * A graded crop lot with its dated shelf life. Purpose: lets the night spoilage
 * pass and the sale gate age a lot from persisted truth instead of a batch seam
 * that post-harvest output never had. Owner: post-harvest; Sync:
 * `gradedAtYearIndex`/`gradedAtDay` plus `gradedShelfLifeDays` are written
 * together by `processHarvestLot`; a lot without them has no dated life.
 */
export interface GradedLotState extends InventoryLotState {
  readonly gradedAtYearIndex?: number;
  readonly gradedAtDay?: number;
  readonly gradedShelfLifeDays?: number;
  readonly gradedSpoiled?: boolean;
  readonly sourceLotId?: string;
}

/** Upper bound on installed lines and processed kg per day. */
export const MAX_POSTHARVEST_LINES = 8;

/**
 * Age window (days) for the processed-mass ledger. Purpose: capacity counters
 * older than a week are stale; Owner: post-harvest; Sync: the day-key cap below
 * is the invariant-aligned limit and must stay <= the shared state invariant.
 */
export const POSTHARVEST_PROCESSING_WINDOW_DAYS = 7;

/**
 * Maximum day keys retained in `processedKg`: the state invariant rejects more
 * than three, so the seven-day age window stays capped. `pruneProcessedDays` is
 * the single writer.
 */
export const POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3;

/**
 * Dated shelf life of a graded lot in days. Purpose: a graded crop lot is an
 * ordinary crop lot for pricing but still has a published freshness window;
 * Owner: post-harvest; Sync: stamped on each graded lot by `processHarvestLot`
 * and read by the night spoilage pass and the sale gate.
 */
export const POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7;

/**
 * Manual post-harvest handling band in cents per minute. Purpose: packhouse
 * work is manual and priced separately from the machine-assisted value-added
 * band; Owner: post-harvest; Sync: `processHarvestLot` derives every labour
 * charge from this constant; do not reuse it for value-added processing.
 */
export const POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30;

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
  if (!Number.isFinite(quantity) || quantity < 0) return undefined;
  switch (unit) {
    case 'kg':
      return quantity;
    case 'lb':
      return poundsToKilograms(quantity);
    case 'cwt':
      return hundredweightsToKilograms(quantity);
    case 'short_ton':
      return shortTonsToKilograms(quantity);
    case 't':
    case 'tonne':
    case 'metric_ton':
      return tonnesToKilograms(quantity);
    case 'bu': {
      if (!Number.isSafeInteger(quantity)) return undefined;
      const crop = BUSHEL_CROP_ALIASES[productId];
      return crop === undefined
        ? undefined
        : bushelsToKilograms(crop, quantity);
    }
    case FLOWER_SALE_UNIT:
      return Number.isSafeInteger(quantity) && isFlowerCropId(productId)
        ? poundsToKilograms(flowerBunchesToPounds(productId, quantity))
        : undefined;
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
  if (!Number.isFinite(kilograms) || kilograms < 0) return undefined;
  switch (unit) {
    case 'kg':
      return kilograms;
    case 'lb':
      return kilogramsToPounds(kilograms);
    case 'cwt':
      return kilogramsToHundredweights(kilograms);
    case 'short_ton':
      return kilogramsToShortTons(kilograms);
    case 't':
    case 'tonne':
    case 'metric_ton':
      return kilogramsToTonnes(kilograms);
    case 'bu': {
      const crop = BUSHEL_CROP_ALIASES[productId];
      return crop === undefined
        ? undefined
        : Math.floor(kilogramsToBushels(crop, kilograms) + 1e-9);
    }
    case FLOWER_SALE_UNIT: {
      if (!isFlowerCropId(productId)) return undefined;
      const perBunch = FLOWER_NET_WEIGHT_LB_PER_BUNCH[productId] ?? 1;
      return Math.floor(kilogramsToPounds(kilograms) / perBunch + 1e-9);
    }
    default:
      return undefined;
  }
}

/**
 * Keeps only a bounded rolling window of processed-mass day keys: the seven-day
 * age filter plus a most-recent-three cap that keeps the map inside the state
 * invariant. Any caller writing `processedKg` routes the final map through here.
 */
export function pruneProcessedDays(
  processedKg:
    | Readonly<Record<string, Readonly<Record<string, number>>>>
    | undefined,
  clock: SimClock,
): Readonly<Record<string, Readonly<Record<string, number>>>> | undefined {
  if (processedKg === undefined) return undefined;
  const now = clock.yearIndex * 365 + clock.day;
  const eligible = Object.entries(processedKg)
    .filter(([dayKey]) => {
      const match = /^(\d+):(\d+)$/.exec(dayKey);
      if (match === null) return false;
      const ordinal = Number(match[1]) * 365 + Number(match[2]);
      return (
        ordinal >= now - POSTHARVEST_PROCESSING_WINDOW_DAYS && ordinal <= now
      );
    })
    .sort(([left], [right]) => {
      const a = /^(\d+):(\d+)$/.exec(left);
      const b = /^(\d+):(\d+)$/.exec(right);
      const ordinalA = a === null ? 0 : Number(a[1]) * 365 + Number(a[2]);
      const ordinalB = b === null ? 0 : Number(b[1]) * 365 + Number(b[2]);
      return ordinalB - ordinalA;
    })
    .slice(0, POSTHARVEST_MAX_RETAINED_DAY_KEYS);
  const kept = Object.fromEntries(eligible);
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
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Record<string, unknown> | undefined;
    };

/**
 * Buys a line and adds it to structures so NAV already includes it. Purpose:
 * one owned line per kind is the capacity authority; Owner: post-harvest;
 * Sync: the per-kind `ALREADY_INSTALLED` guard must precede the ledger posting
 * and stay distinct from the eight-line record cap.
 */
export function buildPostharvestLine(
  state: FarmState,
  kind: PostharvestLineId,
  clock: SimClock,
): PostharvestResult {
  const profile = POSTHARVEST_LINES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const lines = state.extendedSystems?.postharvest?.lines ?? [];
  if (lines.some((line) => line.kind === kind)) {
    return { ok: false, code: 'ALREADY_INSTALLED' };
  }
  if (lines.length >= MAX_POSTHARVEST_LINES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  // Allocate from a high-water suffix: a decommissioned line can free a slot
  // without letting a rebuild reuse a surviving line's id.
  const nextLineIndex =
    lines.reduce((max, line) => {
      const match = /^POST-\d+-(\d+)$/.exec(line.id);
      return match === null ? max : Math.max(max, Number(match[1]));
    }, 0) + 1;
  const line: PostharvestLineState = {
    id: `POST-${clock.yearIndex}-${nextLineIndex}`,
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

/** Result of decommissioning one owned post-harvest line. */
export type PostharvestDecommissionResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lineId: string;
        readonly kind: PostharvestLineId;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/**
 * Decommissions one owned post-harvest line, the supported release while its
 * NAV-bearing structure shares the id; the structure row is retained so
 * `sell_structure` stays the single salvage-pricing path.
 */
export function decommissionPostharvestLine(
  state: FarmState,
  lineId: string,
): PostharvestDecommissionResult {
  const postharvest = state.extendedSystems?.postharvest;
  const line = postharvest?.lines.find((entry) => entry.id === lineId);
  if (line === undefined) {
    return { ok: false, code: 'UNKNOWN_ID', data: { lineId } };
  }
  const processedKg = Object.fromEntries(
    Object.entries(postharvest?.processedKg ?? {}).map(([dayKey, byLine]) => [
      dayKey,
      Object.fromEntries(
        Object.entries(byLine).filter(([id]) => id !== lineId),
      ),
    ]),
  );
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        postharvest: {
          lines: (postharvest?.lines ?? []).filter(
            (entry) => entry.id !== lineId,
          ),
          ...(postharvest?.processedKg === undefined ? {} : { processedKg }),
        },
      },
    },
    data: { lineId, kind: line.kind },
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
  if (line === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  // Condition is owned by the shared structure row so the wear pass actually
  // degrades line capacity; the line's own copy is a legacy fallback only.
  const lineStructure = state.structures.find(
    (structure) => structure.id === lineId,
  );
  const conditionPct = lineStructure?.condition ?? line.conditionPct;
  if (conditionPct <= 0) {
    // A broken line is a real structure, not a missing id: name the failure
    // so the agent repairs it instead of hunting for a nonexistent line.
    return {
      ok: false,
      code: 'STRUCTURE_FAILED',
      data: { lineId, conditionPct },
    };
  }
  const profile = POSTHARVEST_LINES[line.kind];
  const index = state.inventory.findIndex((lot) => lot.id === lotId);
  const lot = state.inventory[index];
  if (lot === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  // A pledged lot cannot be consumed into an unpledged graded lot: that would
  // silently erase the lender's lien. Same authority as every sale outlet.
  if (lienSaleStatusForLot(state, lot.id).saleBlocked) {
    return { ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' };
  }
  // A lot that has already been through a line (graded or processed) cannot
  // be run again: a second pass would mint a fresh graded id, reset the dated
  // shelf life and compound the value premium on the same physical produce.
  const alreadyWorked = lot as {
    readonly gradedAtYearIndex?: number;
    readonly gradedShelfLifeDays?: number;
    readonly sourceLotId?: string;
    readonly processedFromLotId?: string;
  };
  if (
    alreadyWorked.gradedAtYearIndex !== undefined ||
    alreadyWorked.gradedShelfLifeDays !== undefined ||
    alreadyWorked.sourceLotId !== undefined ||
    alreadyWorked.processedFromLotId !== undefined
  ) {
    return { ok: false, code: 'ALREADY_GRADED', data: { lotId } };
  }
  const reservedCropShareQuantity = cropShareReservedQuantity(state, lotId);
  if (reservedCropShareQuantity > 0) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: {
        lotId,
        reservedCropShareQuantity,
        enablingTool: 'settle_crop_share',
      },
    };
  }
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const flowerLot = isFlowerLot(lot) && lot.unit === FLOWER_SALE_UNIT;
  if (line.kind === 'flower_grading' && !flowerLot) {
    return { ok: false, code: 'NON_ORNAMENTAL_LOT' };
  }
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
  const conditionFactor = Math.max(0, Math.min(1, conditionPct / 100));
  const remaining = Math.max(
    0,
    profile.capacityKgPerDay * conditionFactor - (processed[lineId] ?? 0),
  );
  const consumedUnits = kgToLotUnit(
    Math.min(lotKg, remaining),
    lot.unit,
    lot.productId,
  );
  if (consumedUnits === undefined) {
    return { ok: false, code: 'INVALID_UNIT' };
  }
  if (consumedUnits <= 0) {
    return { ok: false, code: 'CAPACITY_EXCEEDED' };
  }
  const consumedKg = lotQuantityKg(lot.unit, lot.productId, consumedUnits);
  if (
    consumedKg === undefined ||
    consumedKg <= 0 ||
    consumedKg > remaining + 1e-9 ||
    consumedKg > lotKg + 1e-9
  ) {
    return { ok: false, code: 'CAPACITY_EXCEEDED' };
  }
  const labourCents = Math.round(
    profile.labourMinutesPerKg *
      consumedKg *
      POSTHARVEST_LABOUR_CENTS_PER_MINUTE,
  );
  const energyCents = Math.round(profile.energyCentsPerKg * consumedKg);
  const costCents = labourCents + energyCents;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const targetKeptKg = consumedKg * (1 - profile.trimLossPct);
  const keptUnits = kgToLotUnit(targetKeptKg, lot.unit, lot.productId);
  if (keptUnits === undefined) return { ok: false, code: 'INVALID_UNIT' };
  if (keptUnits <= 0) return { ok: false, code: 'INVALID_QUANTITY' };
  const keptKg = lotQuantityKg(lot.unit, lot.productId, keptUnits);
  if (keptKg === undefined || keptKg <= 0 || keptKg > targetKeptKg + 1e-9) {
    return { ok: false, code: 'INVALID_QUANTITY' };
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
  // Partial intake leaves the raw lot alive, so a second pass on the same raw
  // lot needs its own graded id; reusing `<lot>-GRADED` would duplicate an
  // inventory id and crash the next tick's invariant check.
  const baseGradedId = `${lot.id}-GRADED`;
  let gradedId = baseGradedId;
  for (
    let suffix = 2;
    state.inventory.some((entry) => entry.id === gradedId);
    suffix += 1
  ) {
    gradedId = `${baseGradedId}-${lineId}-${clock.yearIndex}-${clock.day}-${suffix}`;
  }
  // A graded lot keeps the persisted truth of its source. Purpose: a caller
  // grade/price label must never upgrade a flower bunch at the grading bench.
  // Owner: post-harvest; Sync: flower lots carry `storageQuality.flowerQuality`
  // and the state-derived florist grade instead of the line's generic grade.
  const gradedLot: GradedLotState = {
    id: gradedId,
    productId: lot.productId,
    unit: lot.unit,
    quantity: keptUnits,
    valueCents: processedValue,
    grade: flowerLot
      ? (lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? 'florist_c')
      : postharvestProduceGrade(lot, profile.grade),
    preProcessingGrade: lot.grade ?? null,
    ...(flowerLot && lot.storageQuality !== undefined
      ? { storageQuality: lot.storageQuality }
      : {}),
    ...(lot.seedLotId === undefined ? {} : { seedLotId: lot.seedLotId }),
    gradedAtYearIndex: clock.yearIndex,
    gradedAtDay: clock.day,
    gradedShelfLifeDays: POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
    gradedSpoiled: false,
    sourceLotId: lot.id,
  };
  const fullyConsumed = consumedUnits >= lot.quantity - 1e-9;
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
      ...(premiumCents > 0
        ? ([
            {
              accountId: 'inventory',
              direction: 'debit',
              amountCents: premiumCents,
            },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: premiumCents,
            },
          ] as const)
        : []),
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
          processedKg:
            pruneProcessedDays(
              {
                ...(retainedDays ?? {}),
                [dayKey]: {
                  ...processed,
                  [lineId]: (processed[lineId] ?? 0) + consumedKg,
                },
              },
              clock,
            ) ?? {},
        },
      },
    },
  };
}

/**
 * Ages dated graded lots past shelf life and posts the cash-neutral write-down;
 * only lots stamped by `processHarvestLot` and not already spoiled are haircut, so
 * a second night never writes the loss twice.
 */
export function advancePostharvestNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const now = clock.yearIndex * 365 + clock.day;
  const expired = state.inventory.filter((lot) => {
    const graded = lot as GradedLotState;
    if (graded.gradedSpoiled === true) return false;
    // One expiry authority with the sale and processing gates.
    return gradedLotExpired(graded, now);
  });
  if (expired.length === 0) return state;
  const expiredIds = new Set(expired.map((lot) => lot.id));
  const writeDownCents = expired.reduce(
    (total, lot) =>
      total +
      (lot.valueCents -
        Math.round(lot.valueCents * (1 - SHELF_LIFE_SPOILAGE_SHARE))),
    0,
  );
  const ledger =
    writeDownCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Post-harvest shelf-life write-down (${expired.length} lot(s))`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: writeDownCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: writeDownCents,
            },
          ],
        )
      : state.ledger;
  return {
    ...state,
    ledger,
    inventory: state.inventory.map((lot) =>
      expiredIds.has(lot.id)
        ? {
            ...lot,
            valueCents: Math.round(
              lot.valueCents * (1 - SHELF_LIFE_SPOILAGE_SHARE),
            ),
            gradedSpoiled: true,
          }
        : lot,
    ),
  };
}

// @lat: [[community-welfare#Community and welfare#Community standing#Food-bank donation outlet]]
/** Removes one spoiled post-harvest graded lot at a posted disposal cost. */
export function disposeExpiredGradedLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lotId: string;
        readonly productId: string;
        readonly writtenOffCents: number;
        readonly disposalCostCents: number;
      };
    }
  | {
      readonly ok: false;
      readonly code:
        | 'UNKNOWN_ID'
        | 'PRECONDITION_FAILED'
        | 'SALE_REQUIRES_LIEN_RELEASE';
    } {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  // Disposal writes the lot off; a pledged lot must be released first.
  if (lienSaleStatusForLot(state, lot.id).saleBlocked) {
    return { ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' };
  }
  if (
    !isGradedLotId(lot.id) ||
    !gradedLotExpired(lot as GradedLotState, clock.yearIndex * 365 + clock.day)
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }

  const writtenOffCents = Math.max(0, Math.round(lot.valueCents));
  const posted = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    `Expired post-harvest lot disposal: ${lotId}`,
    [
      {
        accountId: 'losses',
        direction: 'debit' as const,
        amountCents: writtenOffCents + LOT_DISPOSAL_COST_CENTS,
      },
      ...(writtenOffCents > 0
        ? [
            {
              accountId: 'inventory',
              direction: 'credit' as const,
              amountCents: writtenOffCents,
            },
          ]
        : []),
      {
        accountId: 'cash',
        direction: 'credit' as const,
        amountCents: LOT_DISPOSAL_COST_CENTS,
      },
    ],
    `postharvest-expired-disposal:${lotId}`,
  );
  if (!posted.posted) return { ok: false, code: 'PRECONDITION_FAILED' };

  return {
    ok: true,
    state: {
      ...state,
      ledger: posted.ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(posted.ledger, 'cash'),
      },
      inventory: state.inventory.filter((candidate) => candidate.id !== lotId),
    },
    data: {
      lotId,
      productId: lot.productId,
      writtenOffCents,
      disposalCostCents: LOT_DISPOSAL_COST_CENTS,
    },
  };
}
