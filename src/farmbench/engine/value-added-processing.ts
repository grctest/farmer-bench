/**
 * Value-added processing lines and finished-goods batches.
 *
 * A line is a capital structure counted in NAV; processing consumes a raw lot
 * and mints a graded finished lot. Both are optional, so runs without them are
 * byte-identical.
 */
import { recordChainAudit } from './chain-audit.ts';
import type { SimClock } from './clock.ts';
import {
  type FinishedGoodSaleBlock,
  matchingWithdrawalActive,
  traceabilityComplete,
} from './food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  VALUE_ADDED_CHAIN,
  VALUE_ADDED_PRODUCTION_DUTY_ID,
} from './lifecycle-chains.ts';
import type {
  InventoryLotState,
  StructureState,
} from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { consumeInventoryQuantity } from './storage-logistics.ts';

// @lat: [[crop-operations#Value-added processing]]
/** Pounds per kilogram, used when a raw lot is booked for a kg-denominated line. */
export const LB_PER_KG = 2.2046226218;

/** Published value-added lines with provisional yield and cost bands.
 *
 * `salePriceCentsPerKg` is a provisional finished-good price register: the
 * product catalog has no `processed_*` rows yet. Each price is calibrated to
 * recover the raw input plus labour/energy for a conforming batch sold inside
 * its shelf life, leaving a modest margin when the line is run well.
 */
export const PROCESSING_LINES = {
  cheese: {
    label: 'Farmhouse cheese',
    capitalCents: 9_000_000,
    capacityKgPerDay: 120,
    labourMinutesPerKg: 18,
    energyCentsPerKg: 420,
    yieldRatio: 0.11,
    shelfLifeDays: 60,
    grade: 'artisan',
    inputProductId: 'milk',
    inputAliases: ['milk'],
    salePriceCentsPerKg: 8_500,
  },
  butter: {
    label: 'Cultured butter',
    capitalCents: 4_500_000,
    capacityKgPerDay: 180,
    labourMinutesPerKg: 9,
    energyCentsPerKg: 260,
    yieldRatio: 0.045,
    shelfLifeDays: 45,
    grade: 'artisan',
    inputProductId: 'milk',
    inputAliases: ['milk'],
    salePriceCentsPerKg: 9_500,
  },
  canning: {
    label: 'Canning line',
    capitalCents: 3_200_000,
    capacityKgPerDay: 240,
    labourMinutesPerKg: 14,
    energyCentsPerKg: 310,
    yieldRatio: 0.9,
    shelfLifeDays: 365,
    grade: 'preserved',
    inputProductId: 'produce',
    inputAliases: [
      'produce',
      'potato',
      'tomato',
      'carrot',
      'onion',
      'cabbage',
      'lettuce',
      'pumpkin',
      'sugar_beet',
    ],
    salePriceCentsPerKg: 1_200,
  },
  freezing: {
    label: 'Blast freezer',
    capitalCents: 5_600_000,
    capacityKgPerDay: 300,
    labourMinutesPerKg: 6,
    energyCentsPerKg: 480,
    yieldRatio: 0.97,
    shelfLifeDays: 180,
    grade: 'frozen',
    inputProductId: 'produce',
    inputAliases: [
      'produce',
      'potato',
      'tomato',
      'carrot',
      'onion',
      'cabbage',
      'lettuce',
      'pumpkin',
      'sugar_beet',
    ],
    salePriceCentsPerKg: 1_500,
  },
  curing: {
    label: 'Curing and smoking',
    capitalCents: 6_800_000,
    capacityKgPerDay: 90,
    labourMinutesPerKg: 22,
    energyCentsPerKg: 540,
    yieldRatio: 0.72,
    shelfLifeDays: 90,
    grade: 'cured',
    inputProductId: 'meat',
    inputAliases: [
      'meat',
      'pork',
      'lamb',
      'graded-carcass',
      'meat-chicken',
      'beef',
      'beef-calf',
      'cull-cow',
      'spent-hens',
      'broiler',
    ],
    salePriceCentsPerKg: 3_000,
  },
} as const;

/** One value-added line id. */
export type ProcessingLineId = keyof typeof PROCESSING_LINES;

/** Raw input ids accepted by the processing gate. */
export type RawInputProductId =
  (typeof PROCESSING_LINES)[ProcessingLineId]['inputProductId'];

/** Engine-controlled sale price per kg for a finished-good product id. */
export function finishedGoodPriceCentsPerKg(
  productId: string,
): number | undefined {
  if (!productId.startsWith('processed_')) return undefined;
  const kind = productId.slice('processed_'.length);
  return isProcessingLineId(kind)
    ? PROCESSING_LINES[kind].salePriceCentsPerKg
    : undefined;
}

const PRODUCE_INPUT_IDS: ReadonlySet<string> = new Set([
  'produce',
  'potato',
  'tomato',
  'carrot',
  'onion',
  'cabbage',
  'lettuce',
  'pumpkin',
  'sugar_beet',
]);

const MEAT_INPUT_IDS: ReadonlySet<string> = new Set([
  'meat',
  'pork',
  'lamb',
  'graded-carcass',
  'meat-chicken',
  'beef',
  'beef-calf',
  'cull-cow',
  'spent-hens',
  'broiler',
]);

/** Maps a real raw product id (e.g. `milk`, `pork`) to a line input id. */
export function rawInputProductId(
  productId: string,
): RawInputProductId | undefined {
  if (productId === 'milk') return 'milk';
  if (PRODUCE_INPUT_IDS.has(productId)) return 'produce';
  if (MEAT_INPUT_IDS.has(productId)) return 'meat';
  return undefined;
}

const RAW_UNIT_KG: Readonly<Record<string, number>> = {
  kg: 1,
  lb: 1 / LB_PER_KG,
  cwt: 100 / LB_PER_KG,
};

export function rawLotQuantityKg(unit: string, quantity: number): number {
  const perUnit = RAW_UNIT_KG[unit];
  return perUnit === undefined ? 0 : Math.max(0, quantity * perUnit);
}

/** Upper bound on owned processing lines. */
export const MAX_PROCESSING_LINES = 6;

/** Upper bound on retained finished-goods batches. */
export const MAX_PROCESSING_BATCHES = 24;

/** Loss applied once when a finished lot passes its shelf life. */
export const SHELF_LIFE_SPOILAGE_SHARE = 0.6;

/** True when a string names a published processing line. */
export function isProcessingLineId(value: string): value is ProcessingLineId {
  return Object.hasOwn(PROCESSING_LINES, value);
}

/** One owned processing line. */
export interface ProcessingLineState {
  readonly id: string;
  readonly kind: ProcessingLineId;
  readonly installedYearIndex: number;
  readonly installedDay: number;
}

/** One finished-goods batch with a dated shelf life. */
export interface ProcessingBatchState {
  readonly id: string;
  readonly lineId: string;
  readonly outputLotId: string;
  readonly sourceLotId?: string;
  readonly sourceProductId?: string;
  /** Latest herd treatment withdrawal inherited from the consumed raw lot. */
  readonly sourceWithdrawalUntilTick?: number;
  readonly withdrawalCheckedTick?: number;
  readonly kind: ProcessingLineId;
  readonly producedYearIndex: number;
  readonly producedDay: number;
  readonly shelfLifeDays: number;
  readonly spoiled: boolean;
  readonly processedKg?: number;
}

/** Latest treatment-withdrawal tick across herds relevant to a raw product. */
function sourceWithdrawalUntilTick(
  state: FarmState,
  productId: string,
): number | undefined {
  const anySpecies = productId.startsWith('processed_');
  let until: number | undefined;
  for (const herd of state.livestock) {
    for (const treatment of herd.treatments ?? []) {
      const end = treatment.startedTick + treatment.withdrawalTicks;
      if (anySpecies || rawInputProductId(productId) !== undefined) {
        until = Math.max(until ?? 0, end);
      }
    }
  }
  return until;
}

/** Sale gate for a finished good: lineage and inherited withdrawal must be clean. */
export function finishedGoodSaleGate(
  state: FarmState,
  lot: InventoryLotState,
  clock: SimClock,
): FinishedGoodSaleBlock {
  if (!lot.productId.startsWith('processed_')) return null;
  const batch = state.extendedSystems?.valueAdded?.batches.find(
    (entry) => entry.outputLotId === lot.id,
  );
  if (batch?.sourceLotId === undefined || !traceabilityComplete(lot)) {
    return 'TRACEABILITY_INCOMPLETE';
  }
  const sourceLot = state.inventory.find(
    (candidate) => candidate.id === batch.sourceLotId,
  );
  const sourceHerdId = (
    sourceLot as { readonly sourceHerdId?: unknown } | undefined
  )?.sourceHerdId;
  const sourceHerdIds =
    typeof sourceHerdId === 'string' && sourceHerdId.length > 0
      ? [sourceHerdId]
      : [];
  if (
    (batch.sourceWithdrawalUntilTick ?? 0) > clock.ticks ||
    matchingWithdrawalActive(
      state.livestock,
      lot.productId,
      clock.ticks,
      sourceHerdIds,
    )
  ) {
    return 'WITHDRAWAL_ACTIVE';
  }
  return null;
}

/** Optional farm-level value-added state. */
export interface ValueAddedState {
  readonly lines: readonly ProcessingLineState[];
  readonly batches: readonly ProcessingBatchState[];
  /** Day key (`yearIndex-day`) the per-line capacity counters apply to. */
  readonly processedDayKey?: string;
  /** Raw kilograms already booked per line on `processedDayKey`. */
  readonly processedTodayKgByLine?: Readonly<Record<string, number>>;
}

/** Augmentation: value-added lines are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly valueAdded?: ValueAddedState;
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly processedFromLotId?: string;
  }
}

/** Result of a value-added action. */
export type ValueAddedResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents?: number;
        readonly processedKg?: number;
        readonly sourceLotId?: string;
        readonly sourceValueCents?: number;
        readonly outputValueCents?: number;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, number>>;
    };

/** Buys a processing line and records it as a NAV-bearing structure. */
export function buildProcessingLine(
  state: FarmState,
  kind: ProcessingLineId,
  clock: SimClock,
): ValueAddedResult {
  const profile = PROCESSING_LINES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const lines = state.extendedSystems?.valueAdded?.lines ?? [];
  if (lines.length >= MAX_PROCESSING_LINES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const id = `VAL-${kind}-${clock.yearIndex}-${clock.day}-${lines.length + 1}`;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Processing line: ${profile.label}`,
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
  const structure: StructureState = {
    id,
    name: profile.label,
    capacity: profile.capacityKgPerDay,
    capacityUnit: 'kg/day',
    condition: 100,
    resaleValueCents: profile.capitalCents,
  };
  return {
    ok: true,
    state: {
      ...state,
      structures: [...state.structures, structure],
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          lines: [
            ...lines,
            {
              id,
              kind,
              installedYearIndex: clock.yearIndex,
              installedDay: clock.day,
            },
          ],
          batches: state.extendedSystems?.valueAdded?.batches ?? [],
        },
      },
    },
    data: { id, costCents: profile.capitalCents },
  };
}

/** Processes one raw lot into a graded finished lot on an owned line. */
export function processValueAddedBatch(
  state: FarmState,
  lineId: string,
  lotId: string,
  clock: SimClock,
): ValueAddedResult {
  const valueAdded = state.extendedSystems?.valueAdded;
  const line = valueAdded?.lines.find((entry) => entry.id === lineId);
  if (line === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const profile = PROCESSING_LINES[line.kind];
  const source = state.inventory.find((lot) => lot.id === lotId);
  if (source === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (source.quantity <= 0) return { ok: false, code: 'INVALID_QUANTITY' };
  const sourceQuantityKg = rawLotQuantityKg(source.unit, source.quantity);
  if (sourceQuantityKg <= 0) return { ok: false, code: 'INVALID_QUANTITY' };
  const acceptedInputId =
    rawInputProductId(source.productId) ?? source.productId;
  const aliases = profile.inputAliases as readonly string[];
  if (
    acceptedInputId !== profile.inputProductId &&
    !aliases.includes(acceptedInputId) &&
    !aliases.includes(source.productId)
  ) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  if (
    matchingWithdrawalActive(state.livestock, source.productId, clock.ticks)
  ) {
    return { ok: false, code: 'WITHDRAWAL_BLOCKED' };
  }
  const inheritedWithdrawalTick = sourceWithdrawalUntilTick(
    state,
    source.productId,
  );
  const dayKey = `${clock.yearIndex}-${clock.day}`;
  const processedKg =
    valueAdded?.processedDayKey === dayKey
      ? (valueAdded.processedTodayKgByLine?.[lineId] ?? 0)
      : 0;
  const remainingKg = Math.max(0, profile.capacityKgPerDay - processedKg);
  if (remainingKg <= 0) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        capacityKgPerDay: profile.capacityKgPerDay,
        remainingKg: 0,
      },
    };
  }
  const batchKg = Math.min(sourceQuantityKg, remainingKg);
  const batches = valueAdded?.batches ?? [];
  if (batches.length >= MAX_PROCESSING_BATCHES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const labourCostCents = Math.round(
    (batchKg * profile.labourMinutesPerKg * 25) / 60,
  );
  const energyCostCents = Math.round(batchKg * profile.energyCentsPerKg);
  const totalCostCents = labourCostCents + energyCostCents;
  if (state.finance.cashCents < totalCostCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const consumedUnits = Number.isSafeInteger(source.quantity)
    ? Math.min(
        source.quantity,
        Math.max(1, Math.round((source.quantity * batchKg) / sourceQuantityKg)),
      )
    : source.quantity;
  const consumedKg = rawLotQuantityKg(source.unit, consumedUnits);
  const outputKg = Math.max(1, Math.round(consumedKg * profile.yieldRatio));
  if (outputKg <= 0) return { ok: false, code: 'INVALID_QUANTITY' };
  // Provenance is the consumed lot's booked value. The published register
  // price is what a conforming batch might *realise on sale*, not a licence to
  // mint inventory value at booking time; without a valued source the batch
  // cannot be booked at all.
  if (!Number.isFinite(source.valueCents) || source.valueCents <= 0) {
    return { ok: false, code: 'NO_PROVENANCE' };
  }
  const consumedValueCents =
    consumedUnits >= source.quantity
      ? source.valueCents
      : Math.round((source.valueCents * consumedUnits) / source.quantity);
  const outputValueCents = consumedValueCents + totalCostCents;
  const processedKgThisBatch = Math.round(consumedKg);
  const inventory = consumeInventoryQuantity(
    state.inventory,
    lotId,
    consumedUnits,
  );
  const outputLotId = `VAL-LOT-${lineId}-${clock.yearIndex}-${clock.day}-${batches.length + 1}`;
  const batch: ProcessingBatchState = {
    id: `VAL-BATCH-${batches.length + 1}`,
    lineId,
    outputLotId,
    sourceLotId: source.id,
    sourceProductId: source.productId,
    ...(inheritedWithdrawalTick === undefined
      ? {}
      : { sourceWithdrawalUntilTick: inheritedWithdrawalTick }),
    withdrawalCheckedTick: clock.ticks,
    kind: line.kind,
    producedYearIndex: clock.yearIndex,
    producedDay: clock.day,
    shelfLifeDays: profile.shelfLifeDays,
    spoiled: false,
    processedKg: processedKgThisBatch,
  };
  // Both lots live in the same `inventory` asset account, so the raw-to-made
  // transfer is implicit in the lot rows. The only value that crosses the
  // ledger boundary is the posted transformation cost, capitalised into the
  // finished lot; no unposted register-price margin enters NAV.
  const ledger =
    totalCostCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Value-added processing: ${profile.label} (labour ${labourCostCents}c, energy ${energyCostCents}c)`,
          [
            {
              accountId: 'inventory',
              direction: 'debit' as const,
              amountCents: totalCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit' as const,
              amountCents: totalCostCents,
            },
          ],
        )
      : state.ledger;
  return {
    ok: true,
    state: recordChainAudit(
      {
        ...state,
        inventory: [
          ...inventory,
          {
            id: outputLotId,
            productId: `processed_${line.kind}`,
            quantity: outputKg,
            unit: 'kg',
            valueCents: outputValueCents,
            grade: profile.grade,
            processedFromLotId: source.id,
          } as InventoryLotState,
        ],
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        extendedSystems: {
          ...state.extendedSystems,
          valueAdded: {
            lines: valueAdded?.lines ?? [],
            batches: [...batches, batch],
            processedDayKey: dayKey,
            processedTodayKgByLine: {
              ...(valueAdded?.processedDayKey === dayKey
                ? valueAdded.processedTodayKgByLine
                : {}),
              [lineId]: Math.min(
                profile.capacityKgPerDay,
                processedKg + processedKgThisBatch,
              ),
            },
          },
        },
      },
      {
        chainId: VALUE_ADDED_CHAIN.id,
        dutyId: VALUE_ADDED_PRODUCTION_DUTY_ID,
        status: 'complete',
        evidenceTool: 'process_value_added_batch',
        note: `value-added batch ${batch.id} from ${source.id}`,
      },
    ),
    data: {
      id: batch.id,
      costCents: totalCostCents,
      processedKg: processedKgThisBatch,
      sourceLotId: source.id,
      sourceValueCents: consumedValueCents,
      outputValueCents,
    },
  };
}

/** Applies one shelf-life haircut to finished lots that have expired. */
export function advanceProcessingNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const batches = state.extendedSystems?.valueAdded?.batches;
  if (batches === undefined) return state;
  const now = clock.yearIndex * 365 + clock.day;
  const expired = batches.filter(
    (batch) =>
      !batch.spoiled &&
      now >=
        batch.producedYearIndex * 365 + batch.producedDay + batch.shelfLifeDays,
  );
  if (expired.length === 0) return state;
  const spoiledIds = new Set(expired.map((batch) => batch.outputLotId));
  return {
    ...state,
    inventory: state.inventory.map((lot) =>
      spoiledIds.has(lot.id)
        ? {
            ...lot,
            valueCents: Math.round(
              lot.valueCents * (1 - SHELF_LIFE_SPOILAGE_SHARE),
            ),
          }
        : lot,
    ),
    extendedSystems: {
      ...state.extendedSystems,
      valueAdded: {
        ...state.extendedSystems?.valueAdded,
        lines: state.extendedSystems?.valueAdded?.lines ?? [],
        batches: batches.map((batch) =>
          spoiledIds.has(batch.outputLotId)
            ? { ...batch, spoiled: true }
            : batch,
        ),
      },
    },
  };
}
