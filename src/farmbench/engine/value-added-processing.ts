/**
 * Value-added processing lines and finished-goods batches.
 *
 * A line is a capital structure counted in NAV; processing consumes a raw lot
 * and mints a graded finished lot. Both are optional, so runs without them are
 * byte-identical.
 */
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { nextSequenceAfter } from '../core/ids.ts';
import { recordChainAudit } from './chain-audit.ts';
import type { SimClock } from './clock.ts';
import {
  FLOWER_SALE_UNIT,
  flowerBunchesToPounds,
  isFlowerCropId,
  isFlowerLot,
} from './flower-contract.ts';
import {
  type FinishedGoodSaleBlock,
  LOT_DISPOSAL_COST_CENTS,
  lotGradeHoldQuarantineBlock,
  matchingWithdrawalActive,
  traceabilityComplete,
  UNSOUND_LOT_GRADES,
} from './food-safety.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { lienSaleStatusForLot } from './lender.ts';
import {
  VALUE_ADDED_CHAIN,
  VALUE_ADDED_PRODUCTION_DUTY_ID,
} from './lifecycle-chains.ts';
import { weanedPremiumCentsFromLot } from './livestock-value.ts';
import { gradeMultiplier } from './market-sale-paths.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import type {
  InventoryLotState,
  StructureState,
} from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { consumeInventoryQuantity } from './storage-logistics.ts';

export type FinishedGoodSaleBlockWithSpoilage =
  | FinishedGoodSaleBlock
  | 'EXPIRED_PRODUCT';

/** Pounds per kilogram, used when a raw lot is booked for a kg-denominated line. */
export const LB_PER_KG = 2.2046226218;

// @lat: [[crop-operations#Crop operations#Value-added processing]]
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
  // Ornamental finished-goods lines: cut stems are count-based bunches, so
  // these convert through catalog net weight and price from the engine
  // register, never a caller grade or price. `salePriceCentsPerKg` figures are
  // provisional estimate/low bands.
  bouquet: {
    label: 'Bouquet assembly',
    capitalCents: 1_800_000,
    capacityKgPerDay: 160,
    labourMinutesPerKg: 40,
    energyCentsPerKg: 60,
    yieldRatio: 0.92,
    shelfLifeDays: 10,
    grade: 'bouquet',
    inputProductId: 'flower',
    inputAliases: ['cut_flowers', 'sunflower_flowers'],
    salePriceCentsPerKg: 4_200,
  },
  wreath: {
    label: 'Wreath assembly',
    capitalCents: 1_500_000,
    capacityKgPerDay: 120,
    labourMinutesPerKg: 55,
    energyCentsPerKg: 40,
    yieldRatio: 0.85,
    shelfLifeDays: 14,
    grade: 'wreath',
    inputProductId: 'flower',
    inputAliases: ['cut_flowers', 'sunflower_flowers'],
    salePriceCentsPerKg: 3_600,
  },
  dried_flowers: {
    label: 'Dried-flower line',
    capitalCents: 1_200_000,
    capacityKgPerDay: 200,
    labourMinutesPerKg: 18,
    energyCentsPerKg: 320,
    yieldRatio: 0.35,
    shelfLifeDays: 365,
    grade: 'dried',
    inputProductId: 'flower',
    inputAliases: ['cut_flowers', 'sunflower_flowers'],
    salePriceCentsPerKg: 5_800,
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

const FLOWER_INPUT_IDS: ReadonlySet<string> = new Set([
  'cut_flowers',
  'sunflower_flowers',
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
  if (FLOWER_INPUT_IDS.has(productId)) return 'flower';
  return undefined;
}

const RAW_UNIT_KG: Readonly<Record<string, number>> = {
  kg: 1,
  lb: 1 / LB_PER_KG,
  cwt: 100 / LB_PER_KG,
};

export function rawLotQuantityKg(
  unit: string,
  quantity: number,
  productId?: string,
): number {
  // A bunch is a count, not a weight. Purpose: nutrient/residue and line
  // capacity math must use the catalog net weight per bunch. Owner:
  // value-added processing; Sync: `flowerBunchesToPounds` is the canonical
  // converter and a non-flower product has no bunch basis.
  if (unit === FLOWER_SALE_UNIT) {
    if (
      productId === undefined ||
      !isFlowerCropId(productId) ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      return 0;
    }
    return flowerBunchesToPounds(productId, quantity) / LB_PER_KG;
  }
  const perUnit = RAW_UNIT_KG[unit];
  return perUnit === undefined ? 0 : Math.max(0, quantity * perUnit);
}

/** Upper bound on owned processing lines. */
export const MAX_PROCESSING_LINES = 6;

/** Upper bound on finished-goods batches whose output lots remain active. */
export const MAX_PROCESSING_BATCHES = 24;

/** Loss applied once when a finished lot passes its shelf life. */
export const SHELF_LIFE_SPOILAGE_SHARE = 0.6;
const PACKAGING_COST_CENTS_PER_KG = 3;
const PACKAGED_SHELF_LIFE_BONUS_DAYS = 7;

/** Days before a batch shelf-life deadline when a Night notice is raised. */
const PROCESSING_EXPIRY_WARNING_DAYS = 7;

declare module './state/record-state.ts' {
  interface NoticeState {
    /**
     * Crop year the notice's deadline falls in. Purpose: lets the observation
     * put a Night notice on the deadline wall without parsing its message.
     * Owner: value-added processing (shared Night notice helper); Sync: paired
     * with `dueDay` and mirrored into `state.scheduled` until the deadline
     * projection reads notices directly.
     */
    readonly dueYearIndex?: number;
    /** Crop-year day by which the notice's event must be resolved. */
    readonly dueDay?: number;
  }
}

/** One Night notice with an optional persisted crop-year deadline. */
export interface NightNoticeRecord {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly dueYearIndex?: number;
  readonly dueDay?: number;
  readonly enablingTool?: string;
}

/**
 * Converts an absolute run-day ordinal into a persisted crop-year day pair.
 * Purpose: batch expiry and flower vase-life deadlines are ordinal math, while
 * the deadline wall publishes a valid `dueYearIndex`/`dueDay` pair.
 */
export function cropYearDeadline(ordinal: number): {
  readonly dueYearIndex: number;
  readonly dueDay: number;
} {
  const safe = Math.max(1, Math.floor(ordinal));
  return {
    dueYearIndex: Math.floor((safe - 1) / DAYS_PER_CROP_YEAR),
    dueDay: ((safe - 1) % DAYS_PER_CROP_YEAR) + 1,
  };
}

// @lat: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]]
/**
 * Records one Night notice by id and mirrors its deadline onto the deadline wall:
 * the id is the event key, so a repeated Night updates instead of appending, and
 * the mirror is informational and non-payable.
 */
export function recordNightNotice(
  state: FarmState,
  clock: SimClock,
  record: NightNoticeRecord,
): FarmState {
  const hasDeadline =
    record.dueYearIndex !== undefined && record.dueDay !== undefined;
  const existing = state.notices.find((entry) => entry.id === record.id);
  const notice = {
    id: record.id,
    day: existing?.day ?? clock.day,
    yearIndex: existing?.yearIndex ?? clock.yearIndex,
    phase: existing?.phase ?? clock.phase,
    code: record.code,
    message: record.message,
    ...(record.enablingTool === undefined
      ? {}
      : { enablingTool: record.enablingTool }),
    ...(hasDeadline
      ? { dueYearIndex: record.dueYearIndex, dueDay: record.dueDay }
      : {}),
  };
  const notices =
    existing === undefined
      ? [...state.notices, notice]
      : state.notices.map((entry) => (entry.id === record.id ? notice : entry));
  if (!hasDeadline) {
    return { ...state, notices };
  }
  const deadline = {
    kind: record.code.toLowerCase(),
    dueYearIndex: record.dueYearIndex,
    dueDay: record.dueDay,
    amountCents: null,
  } as const;
  const scheduled = state.scheduled.some((item) => item.id === record.id)
    ? state.scheduled.map((item) =>
        item.id === record.id ? { ...item, ...deadline } : item,
      )
    : [...state.scheduled, { id: record.id, ...deadline }];
  return { ...state, notices, scheduled };
}

/**
 * Value-added labour rate in cents per minute. Purpose: one published band for
 * the machine-assisted value-added lines, kept separate from the manual
 * post-harvest band so each profile table states its own authority. Owner:
 * value-added processing; Sync: `processValueAddedBatch` derives every labour
 * charge from this constant; do not reuse it for post-harvest handling.
 */
export const VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25;

/**
 * Id suffix stamped on a post-harvest graded lot. Purpose: lets sale gates and
 * price readouts recognise a graded crop lot without re-guessing from its id.
 * Owner: post-harvest/value-added boundary; Sync: `postharvest.ts` mints ids
 * containing this suffix and `gradedLotSaleGate` matches it.
 */
export const GRADED_LOT_ID_SUFFIX = '-GRADED';

/** True when an inventory lot id names a post-harvest graded lot. */
export function isGradedLotId(lotId: string): boolean {
  return lotId.includes(GRADED_LOT_ID_SUFFIX);
}

/** Dated shelf-life stamps written on a post-harvest graded lot. */
export interface GradedLotShelfLifeStamps {
  readonly gradedAtYearIndex?: number;
  readonly gradedAtDay?: number;
  readonly gradedShelfLifeDays?: number;
  readonly gradedSpoiled?: boolean;
}

/**
 * Expiry crop-day of a graded lot, or undefined when it carries no dated
 * stamp. Purpose: the Night write-down, the sale gate and processing intake
 * read one ordinal instead of each re-deriving a boundary. Owner:
 * post-harvest/value-added boundary; Sync: the three stamps are written
 * together by `processHarvestLot` in postharvest.ts.
 */
export function gradedLotExpiryDay(
  stamps: GradedLotShelfLifeStamps,
): number | undefined {
  if (
    stamps.gradedAtYearIndex === undefined ||
    stamps.gradedAtDay === undefined ||
    stamps.gradedShelfLifeDays === undefined
  ) {
    return undefined;
  }
  return (
    stamps.gradedAtYearIndex * DAYS_PER_CROP_YEAR +
    stamps.gradedAtDay +
    stamps.gradedShelfLifeDays
  );
}

/** True when a graded lot is stamped spoiled or has reached its expiry day. */
export function gradedLotExpired(
  stamps: GradedLotShelfLifeStamps,
  nowDay: number,
): boolean {
  if (stamps.gradedSpoiled === true) return true;
  const expiryDay = gradedLotExpiryDay(stamps);
  return expiryDay !== undefined && nowDay >= expiryDay;
}

/**
 * Engine-controlled register price for a post-harvest graded lot. Purpose:
 * graded lots carry the packhouse premium in their booked value, so the sale
 * outlet must read that persisted value rather than a caller mark. Owner:
 * post-harvest value; Sync: derived from `valueCents`/`quantity` written by
 * `processHarvestLot`; a lot with no quantity has no register price.
 */
export function gradedLotPriceCentsPerKg(
  lot: InventoryLotState,
): number | undefined {
  if (!isGradedLotId(lot.id) || !(lot.quantity > 0)) return undefined;
  const perKg = Math.round(lot.valueCents / lot.quantity);
  return Number.isSafeInteger(perKg) && perKg > 0 ? perKg : undefined;
}

/** Sale blocks specific to a post-harvest graded lot. */
export type GradedLotSaleBlock = 'WITHDRAWAL_ACTIVE' | 'EXPIRED_PRODUCT' | null;

// @lat: [[community-welfare#Community and welfare#Community standing#Food-bank donation outlet]]
/**
 * Gate for a graded crop lot at a sale outlet. Purpose: graded lots are
 * ordinary crop lots for pricing, but their lineage and dated shelf life must
 * still be enforced rather than skipped as "not processed_*". Owner:
 * value-added food-safety boundary; Sync: reads only persisted lot fields, so
 * a caller can never clear a withdrawal or spoilage hold through sale args.
 */
export function gradedLotSaleGate(
  state: FarmState,
  lot: InventoryLotState,
  clock: SimClock,
): GradedLotSaleBlock {
  if (!isGradedLotId(lot.id)) return null;
  if (
    gradedLotExpired(
      lot as GradedLotShelfLifeStamps,
      clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day,
    )
  ) {
    return 'EXPIRED_PRODUCT';
  }
  const sourceHerdId = (lot as { readonly sourceHerdId?: unknown } | undefined)
    ?.sourceHerdId;
  const sourceHerdIds =
    typeof sourceHerdId === 'string' && sourceHerdId.length > 0
      ? [sourceHerdId]
      : [];
  if (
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

/** Structured refusal for a graded lot at a settlement or processing outlet. */
export interface GradedLotSettlementBlock {
  readonly code: 'EXPIRED_PRODUCT' | 'WITHDRAWAL_ACTIVE';
  readonly reason: string;
  readonly enablingTool: string;
}

/**
 * Shared sale/processing refusal for a graded lot. Purpose: every outlet names
 * the same block and recovery tool instead of re-mapping the gate. Owner:
 * value-added food-safety boundary; Sync: wraps `gradedLotSaleGate` and names
 * `dispose_expired_finished_good` for an expired lot.
 */
export function gradedLotSettlementBlock(
  state: FarmState,
  lot: InventoryLotState,
  clock: SimClock,
): GradedLotSettlementBlock | null {
  const block = gradedLotSaleGate(state, lot, clock);
  if (block === null) return null;
  return block === 'EXPIRED_PRODUCT'
    ? {
        code: block,
        reason: `graded lot ${lot.id} is spoiled or past its dated shelf life`,
        enablingTool: 'dispose_expired_finished_good',
      }
    : {
        code: block,
        reason: `graded lot ${lot.id} is inside a treatment withdrawal window`,
        enablingTool: 'get_food_safety_status',
      };
}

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

/**
 * The owned value-added line whose NAV structure shares this id, if any.
 * Purpose: a line is recorded both in `valueAdded.lines` and as a `structures`
 * row under one id, so a structure sale must see the line as occupancy instead
 * of recovering capital while the capacity stays live. Owner: value-added
 * processing; Sync: `buildProcessingLine` is the only writer of both records.
 */
export function valueAddedLineForStructure(
  state: FarmState,
  structureId: string,
): ProcessingLineState | undefined {
  return state.extendedSystems?.valueAdded?.lines.find(
    (line) => line.id === structureId,
  );
}

/** One finished-goods batch with a dated shelf life. */
export interface ProcessingBatchState {
  readonly id: string;
  readonly lineId: string;
  readonly outputLotId: string;
  readonly sourceLotId?: string;
  readonly sourceProductId?: string;
  /** Grade of the raw lot consumed by this batch, when it carried one. */
  readonly sourceGrade?: string;
  /** Value of the raw lot consumed, cents. */
  readonly sourceValueCents?: number;
  /** Latest herd treatment withdrawal inherited from the consumed raw lot. */
  readonly sourceWithdrawalUntilTick?: number;
  readonly withdrawalCheckedTick?: number;
  readonly kind: ProcessingLineId;
  readonly producedYearIndex: number;
  readonly producedDay: number;
  readonly shelfLifeDays: number;
  readonly spoiled: boolean;
  readonly processedKg?: number;
  readonly packagingState?: {
    readonly packaged: boolean;
    readonly costCents: number;
  };
}

/**
 * Storage-condition multiplier on a finished batch's shelf life: a working
 * cooler outlives a bench, a hot store does not, and a failed structure gives
 * no benefit. Purpose: couples expiry to the holding structure's temperature
 * (VA-09) without a caller label. Owner: value-added processing; Sync:
 * `state.structures[].holdingTempC` / `condition` are the only inputs.
 */
export function finishedShelfLifeMultiplier(
  state: FarmState,
  batch: ProcessingBatchState,
): number {
  const lot = state.inventory.find((entry) => entry.id === batch.outputLotId);
  const structureId = lot?.storageStructureId;
  if (structureId === undefined) return 1;
  const structure = state.structures.find((entry) => entry.id === structureId);
  if (structure === undefined) return 1;
  if (structure.condition <= STRUCTURE_FAILED_CONDITION_PCT) return 1;
  const holding = structure.holdingTempC;
  if (holding === undefined || !Number.isFinite(holding)) return 1;
  if (holding <= 7) return 1.5;
  if (holding <= 12) return 1.2;
  if (holding >= 21) return 0.75;
  return 1;
}

/** Effective shelf life in days for a finished batch in its current storage. */
export function effectiveShelfLifeDays(
  state: FarmState,
  batch: ProcessingBatchState,
): number {
  return Math.round(batch.shelfLifeDays * finishedShelfLifeMultiplier(state, batch));
}

/**
 * Latest treatment-withdrawal tick inherited from the consumed lot's own herd.
 * Purpose: a clean herd's milk must not inherit another herd's withdrawal when
 * it enters a batch; Owner: value-added processing; Sync: uses the same source
 * herd ids as the matchingWithdrawalActive probe at processing time.
 */
function sourceWithdrawalUntilTick(
  state: FarmState,
  productId: string,
  sourceHerdIds: readonly string[],
): number | undefined {
  const anySpecies = productId.startsWith('processed_');
  let until: number | undefined;
  for (const herd of state.livestock) {
    if (sourceHerdIds.length > 0 && !sourceHerdIds.includes(herd.id)) continue;
    for (const treatment of herd.treatments ?? []) {
      const end = treatment.startedTick + treatment.withdrawalTicks;
      if (anySpecies || rawInputProductId(productId) !== undefined) {
        until = Math.max(until ?? 0, end);
      }
    }
  }
  return until;
}

// @lat: [[finance-night#Night finance internals#Settlement trust boundaries]]
/** Sale gate for a finished good: lineage and inherited withdrawal must be clean. */
export function finishedGoodSaleGate(
  state: FarmState,
  lot: InventoryLotState,
  clock: SimClock,
): FinishedGoodSaleBlockWithSpoilage {
  if (!lot.productId.startsWith('processed_')) return null;
  const batch = state.extendedSystems?.valueAdded?.batches.find(
    (entry) => entry.outputLotId === lot.id,
  );
  if (batch?.spoiled === true) return 'EXPIRED_PRODUCT';
  if (batch !== undefined) {
    const now = clock.yearIndex * 365 + clock.day;
    const expires =
      batch.producedYearIndex * 365 +
      batch.producedDay +
      effectiveShelfLifeDays(state, batch);
    if (now >= expires) return 'EXPIRED_PRODUCT';
  }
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
  /** Monotonic id high-water mark, retained when sold batches are pruned. */
  readonly batchSequence?: number;
  /** Monotonic line-id high-water mark, retained when a line is decommissioned. */
  readonly lineHighWater?: number;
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
        readonly outputKg?: number;
        readonly packagingCostCents?: number;
        readonly sourceLotId?: string;
        readonly sourceValueCents?: number;
        readonly outputValueCents?: number;
        readonly sourceUnit?: string;
        readonly remainingSourceQuantity?: number;
        readonly remainingSourceKg?: number;
        readonly remainingCapacityKg?: number;
        readonly writtenOffCents?: number;
        readonly disposalCostCents?: number;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, number>>;
    };

function activeProcessingBatches(
  state: FarmState,
  batches: readonly ProcessingBatchState[],
): readonly ProcessingBatchState[] {
  const activeOutputLotIds = new Set(
    state.inventory
      .filter((lot) => Number.isFinite(lot.quantity) && lot.quantity > 0)
      .map((lot) => lot.id),
  );
  return batches.filter((batch) => activeOutputLotIds.has(batch.outputLotId));
}

/**
 * Buys a processing line and records it as a NAV-bearing structure. Purpose:
 * one owned line per kind is the authority for daily capacity and the capital
 * charge; Owner: value-added processing; Sync: the per-kind `ALREADY_INSTALLED`
 * guard must stay ahead of the ledger posting and the separate six-line cap.
 */
export function buildProcessingLine(
  state: FarmState,
  kind: ProcessingLineId,
  clock: SimClock,
): ValueAddedResult {
  const profile = PROCESSING_LINES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const lines = state.extendedSystems?.valueAdded?.lines ?? [];
  // One owned line per kind: a repeat build would post capital twice and
  // append a second NAV-bearing structure for the same physical line.
  if (lines.some((line) => line.kind === kind)) {
    return { ok: false, code: 'ALREADY_INSTALLED' };
  }
  if (lines.length >= MAX_PROCESSING_LINES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  // High-water allocation: a decommissioned line frees a slot without letting
  // a rebuild reuse the id of a structure or batch that still remembers it.
  const nextLineSequence =
    lines.reduce(
      (max, line) => {
        const match = /(\d+)$/.exec(line.id);
        return match === null ? max : Math.max(max, Number(match[1]));
      },
      Math.max(0, state.extendedSystems?.valueAdded?.lineHighWater ?? 0),
    ) + 1;
  const id = `VAL-${kind}-${clock.yearIndex}-${clock.day}-${nextLineSequence}`;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Processing line: ${profile.label}`,
    [
      {
        accountId: 'structures',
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
          ...state.extendedSystems?.valueAdded,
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
          lineHighWater: nextLineSequence,
        },
      },
    },
    data: { id, costCents: profile.capitalCents },
  };
}

/** Result of decommissioning one owned line. */
export type LineDecommissionResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lineId: string;
        readonly kind: ProcessingLineId;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/**
 * Decommissions one owned value-added line, the supported release while its
 * NAV-bearing structure shares the id; the structure row is retained so
 * `sell_structure` stays the single salvage path. Refused while a batch is active.
 */
export function decommissionProcessingLine(
  state: FarmState,
  lineId: string,
): LineDecommissionResult {
  const valueAdded = state.extendedSystems?.valueAdded;
  const line = valueAdded?.lines.find((entry) => entry.id === lineId);
  if (line === undefined) {
    return { ok: false, code: 'UNKNOWN_ID', data: { lineId } };
  }
  const liveBatchIds = activeProcessingBatches(state, valueAdded?.batches ?? [])
    .filter((batch) => batch.lineId === lineId)
    .map((batch) => batch.id);
  if (liveBatchIds.length > 0) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: {
        lineId,
        activeBatchIds: liveBatchIds,
        enablingTool: 'sell_direct',
      },
    };
  }
  const processedTodayKgByLine = Object.fromEntries(
    Object.entries(valueAdded?.processedTodayKgByLine ?? {}).filter(
      ([id]) => id !== lineId,
    ),
  );
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          ...valueAdded,
          lines: (valueAdded?.lines ?? []).filter(
            (entry) => entry.id !== lineId,
          ),
          batches: valueAdded?.batches ?? [],
          ...(valueAdded?.processedTodayKgByLine === undefined
            ? {}
            : { processedTodayKgByLine }),
        },
      },
    },
    data: { lineId, kind: line.kind },
  };
}

// @lat: [[livestock-systems#Livestock systems#Weaning and young-stock sale]]
/** Processes one raw lot into a graded finished lot on an owned line. */
export function processValueAddedBatch(
  state: FarmState,
  lineId: string,
  lotId: string,
  clock: SimClock,
  packaged = false,
): ValueAddedResult {
  const valueAdded = state.extendedSystems?.valueAdded;
  const line = valueAdded?.lines.find((entry) => entry.id === lineId);
  if (line === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const profile = PROCESSING_LINES[line.kind];
  const source = state.inventory.find((lot) => lot.id === lotId);
  if (source === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  // A graded lot's dated shelf life is an intake gate, not only a sale gate:
  // processing a spoiled or expired graded lot would mint a fresh finished lot
  // from condemned produce. The refusal precedes every mutation.
  if (isGradedLotId(source.id)) {
    const gradedBlock = gradedLotSettlementBlock(state, source, clock);
    if (gradedBlock?.code === 'EXPIRED_PRODUCT') {
      return { ok: false, code: 'EXPIRED_PRODUCT' };
    }
  }
  if (source.quantity <= 0) return { ok: false, code: 'INVALID_QUANTITY' };
  // A residue-failed, held, quarantined or condemned raw lot must never be
  // laundered into a saleable finished good. The same canonical block the sale
  // outlets read is the intake authority; caller grade labels cannot clear it.
  const sourceBlock = lotGradeHoldQuarantineBlock(source, clock);
  if (sourceBlock !== null) {
    return { ok: false, code: sourceBlock.code };
  }
  const residue = (
    source as InventoryLotState & {
      readonly residueTestResult?: {
        readonly tested?: boolean;
        readonly passed?: boolean;
      };
    }
  ).residueTestResult;
  if (residue?.tested === true && residue.passed !== true) {
    return { ok: false, code: 'RESIDUE_HOLD_ACTIVE' };
  }
  // A pledged lot cannot be consumed into an unpledged finished good: that
  // would silently erase the lender's lien. Same authority as every sale.
  if (lienSaleStatusForLot(state, source.id).saleBlocked) {
    return { ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' };
  }
  if (
    typeof source.grade === 'string' &&
    UNSOUND_LOT_GRADES.has(source.grade.toLowerCase())
  ) {
    return { ok: false, code: 'UNSOUND_LOT' };
  }
  const flowerSource = isFlowerLot(source) && source.unit === FLOWER_SALE_UNIT;
  const allBatches = valueAdded?.batches ?? [];
  const batches = activeProcessingBatches(state, allBatches);
  const sourceQuantityKg = rawLotQuantityKg(
    source.unit,
    source.quantity,
    source.productId,
  );
  if (!Number.isFinite(sourceQuantityKg) || sourceQuantityKg <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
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
  const sourceHerdId = (
    source as { readonly sourceHerdId?: unknown } | undefined
  )?.sourceHerdId;
  const sourceHerdIds =
    typeof sourceHerdId === 'string' && sourceHerdId.length > 0
      ? [sourceHerdId]
      : [];
  // Probe only the herd the consumed lot came from: another herd of the same
  // species inside a withdrawal cannot contaminate a clean source lot.
  if (
    matchingWithdrawalActive(
      state.livestock,
      source.productId,
      clock.ticks,
      sourceHerdIds,
    )
  ) {
    return { ok: false, code: 'WITHDRAWAL_BLOCKED' };
  }
  const inheritedWithdrawalTick = sourceWithdrawalUntilTick(
    state,
    source.productId,
    sourceHerdIds,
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
  if (batches.length >= MAX_PROCESSING_BATCHES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const kgPerUnit = sourceQuantityKg / source.quantity;
  const maximumUnits = Math.min(source.quantity, batchKg / kgPerUnit);
  const consumedUnits =
    source.unit === FLOWER_SALE_UNIT
      ? Math.min(source.quantity, Math.floor(maximumUnits + 1e-9))
      : maximumUnits;
  if (!Number.isFinite(consumedUnits) || consumedUnits <= 0) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        capacityKgPerDay: profile.capacityKgPerDay,
        remainingKg,
        minimumBatchKg: kgPerUnit,
      },
    };
  }
  const consumedKg = rawLotQuantityKg(
    source.unit,
    consumedUnits,
    source.productId,
  );
  if (
    !Number.isFinite(consumedKg) ||
    consumedKg <= 0 ||
    consumedKg > remainingKg + 1e-9
  ) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        capacityKgPerDay: profile.capacityKgPerDay,
        remainingKg,
      },
    };
  }
  const outputKg = Math.floor(consumedKg * profile.yieldRatio * 1_000) / 1_000;
  if (outputKg <= 0) {
    return {
      ok: false,
      code: 'INVALID_QUANTITY',
      data: { consumedKg, yieldRatio: profile.yieldRatio },
    };
  }
  const labourCostCents = Math.round(
    consumedKg *
      profile.labourMinutesPerKg *
      VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
  );
  const energyCostCents = Math.round(consumedKg * profile.energyCentsPerKg);
  const packagingCostCents = packaged
    ? Math.round(consumedKg * PACKAGING_COST_CENTS_PER_KG)
    : 0;
  const totalCostCents = labourCostCents + energyCostCents + packagingCostCents;
  if (state.finance.cashCents < totalCostCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  // Provenance is the consumed lot's booked value. The published register
  // price is what a conforming batch might *realise on sale*, not a licence to
  // mint inventory value at booking time; without a valued source the batch
  // cannot be booked at all.
  if (!Number.isFinite(source.valueCents) || source.valueCents <= 0) {
    return { ok: false, code: 'NO_PROVENANCE' };
  }
  const rawConsumedValueCents =
    consumedUnits >= source.quantity
      ? source.valueCents
      : Math.round((source.valueCents * consumedUnits) / source.quantity);
  // The source grade travels into the finished good: a downgraded raw lot
  // cannot mint a full-value premium batch just because the line has a static
  // grade. Only labour/energy/packaging are capitalised at par.
  const sourceGradeFactor = gradeMultiplier(source.grade);
  const consumedValueCents = Math.round(
    rawConsumedValueCents * sourceGradeFactor,
  );
  const consumedWeanedPremiumCents = Math.round(
    weanedPremiumCentsFromLot(source, consumedUnits) * sourceGradeFactor,
  );
  const outputValueCents =
    consumedValueCents + consumedWeanedPremiumCents + totalCostCents;
  const finishedGrade =
    flowerSource && source.grade !== null && source.grade !== undefined
      ? source.grade
      : sourceGradeFactor < 1 && typeof source.grade === 'string'
        ? source.grade
        : profile.grade;
  const processedKgThisBatch = consumedKg;
  const inventory = consumeInventoryQuantity(
    state.inventory,
    lotId,
    consumedUnits,
  );
  const sequence = nextSequenceAfter(
    'VAL-BATCH',
    allBatches,
    valueAdded?.batchSequence,
  );
  const outputLotId = `VAL-LOT-${lineId}-${clock.yearIndex}-${clock.day}-${sequence}`;
  const batch: ProcessingBatchState = {
    id: `VAL-BATCH-${sequence}`,
    lineId,
    outputLotId,
    sourceLotId: source.id,
    sourceProductId: source.productId,
    ...(typeof source.grade === 'string' && source.grade.length > 0
      ? { sourceGrade: source.grade }
      : {}),
    sourceValueCents: consumedValueCents,
    ...(inheritedWithdrawalTick === undefined
      ? {}
      : { sourceWithdrawalUntilTick: inheritedWithdrawalTick }),
    withdrawalCheckedTick: clock.ticks,
    kind: line.kind,
    producedYearIndex: clock.yearIndex,
    producedDay: clock.day,
    shelfLifeDays:
      profile.shelfLifeDays + (packaged ? PACKAGED_SHELF_LIFE_BONUS_DAYS : 0),
    spoiled: false,
    processedKg: processedKgThisBatch,
    ...(packaged
      ? { packagingState: { packaged: true, costCents: packagingCostCents } }
      : {}),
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
          `Value-added processing: ${profile.label} [${batch.id}] (labour ${labourCostCents}c, energy ${energyCostCents}c${packaged ? `, packaging ${packagingCostCents}c` : ''})`,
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
          `VALUE-ADDED-COST:${batch.id}`,
        )
      : state.ledger;
  const remainingSource = inventory.find((lot) => lot.id === lotId);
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
            grade: finishedGrade,
            preProcessingGrade: source.grade ?? null,
            ...(source.residueTestResult === undefined
              ? {}
              : { residueTestResult: source.residueTestResult }),
            ...(flowerSource && source.storageQuality !== undefined
              ? { storageQuality: source.storageQuality }
              : {}),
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
            batchSequence: sequence,
            processedDayKey: dayKey,
            processedTodayKgByLine: {
              ...(valueAdded?.processedDayKey === dayKey
                ? valueAdded.processedTodayKgByLine
                : {}),
              [lineId]: Math.min(
                profile.capacityKgPerDay,
                Math.round((processedKg + processedKgThisBatch) * 1_000) /
                  1_000,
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
      outputKg,
      ...(packaged ? { packagingCostCents } : {}),
      sourceLotId: source.id,
      sourceValueCents: consumedValueCents,
      outputValueCents,
      sourceUnit: source.unit,
      remainingSourceQuantity: remainingSource?.quantity ?? 0,
      remainingSourceKg:
        remainingSource === undefined
          ? 0
          : rawLotQuantityKg(
              remainingSource.unit,
              remainingSource.quantity,
              remainingSource.productId,
            ),
      remainingCapacityKg: Math.max(
        0,
        profile.capacityKgPerDay - processedKg - processedKgThisBatch,
      ),
    },
  };
}

/**
 * Haircuts expired finished lots and posts the matching cash-neutral write-down so
 * NAV stays balanced; an already-spoiled batch is never written down twice.
 */
export function advanceProcessingNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const batches = state.extendedSystems?.valueAdded?.batches;
  if (batches === undefined) return state;
  const now = clock.yearIndex * 365 + clock.day;
  const retainedBatches = activeProcessingBatches(state, batches);
  const expiryOrdinal = (batch: ProcessingBatchState): number =>
    batch.producedYearIndex * 365 +
    batch.producedDay +
    effectiveShelfLifeDays(state, batch);
  const expired = retainedBatches.filter(
    (batch) => !batch.spoiled && now >= expiryOrdinal(batch),
  );
  const deadlineBatches = retainedBatches.filter((batch) => {
    if (batch.spoiled) return false;
    const daysToExpiry = expiryOrdinal(batch) - now;
    return daysToExpiry >= 0 && daysToExpiry <= PROCESSING_EXPIRY_WARNING_DAYS;
  });
  if (
    expired.length === 0 &&
    deadlineBatches.length === 0 &&
    retainedBatches.length === batches.length
  ) {
    return state;
  }
  const spoiledIds = new Set(expired.map((batch) => batch.outputLotId));
  // Cash-neutral write-down: inventory asset falls by exactly the haircut and
  // the matching loss expense is recognised once, so NAV reconciles with the
  // ledger instead of drifting silently when a finished lot expires.
  const writeDownCents = state.inventory.reduce((total, lot) => {
    if (!spoiledIds.has(lot.id)) return total;
    return (
      total +
      (lot.valueCents -
        Math.round(lot.valueCents * (1 - SHELF_LIFE_SPOILAGE_SHARE)))
    );
  }, 0);
  const ledger =
    writeDownCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Value-added shelf-life write-down (${expired.length} lot(s))`,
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
  let next: FarmState = {
    ...state,
    ledger,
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
        batches: retainedBatches.map((batch) =>
          spoiledIds.has(batch.outputLotId)
            ? { ...batch, spoiled: true }
            : batch,
        ),
      },
    },
  };
  // Deadline notices: a curing line is a cure deadline, every other line is a
  // shelf-life deadline. The id is per batch, so repeated Nights keep one row.
  for (const batch of deadlineBatches) {
    const curing = batch.kind === 'curing';
    next = recordNightNotice(next, clock, {
      id: `NOTICE-VALUE-ADDED-${curing ? 'CURE-DEADLINE' : 'EXPIRY-DEADLINE'}-${batch.id}`,
      code: curing
        ? 'VALUE_ADDED_CURE_DEADLINE'
        : 'VALUE_ADDED_EXPIRY_DEADLINE',
      message: `${batch.outputLotId} batch ${batch.id} (${batch.kind}) expires in ${expiryOrdinal(batch) - now} day(s); sell or dispose before the shelf-life haircut`,
      ...cropYearDeadline(expiryOrdinal(batch)),
      enablingTool: 'sell_direct',
    });
  }
  // Settlement notices: the expired batch has already been written down, so
  // this row is the Inbox receipt for that settlement, keyed by batch id.
  for (const batch of expired) {
    next = recordNightNotice(next, clock, {
      id: `NOTICE-VALUE-ADDED-EXPIRED-${batch.id}`,
      code: 'VALUE_ADDED_BATCH_EXPIRED',
      message: `Value-added batch ${batch.id} (${batch.kind}) expired; finished lot ${batch.outputLotId} settled at the shelf-life write-down`,
      ...cropYearDeadline(expiryOrdinal(batch)),
      enablingTool: 'dispose_expired_finished_good',
    });
  }
  return next;
}

/** Removes one expired finished lot and its batch at a posted disposal cost. */
export function disposeExpiredFinishedGood(
  state: FarmState,
  lotId: string,
  clock: SimClock,
): ValueAddedResult {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  // Disposal writes the lot off; a pledged lot must be released first.
  if (lienSaleStatusForLot(state, lot.id).saleBlocked) {
    return { ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' };
  }
  if (!lot.productId.startsWith('processed_')) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const valueAdded = state.extendedSystems?.valueAdded;
  if (valueAdded === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const batch = valueAdded.batches.find(
    (candidate) => candidate.outputLotId === lotId,
  );
  if (batch === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (!batch.spoiled) return { ok: false, code: 'PRECONDITION_FAILED' };

  const writtenOffCents = Math.max(0, Math.round(lot.valueCents));
  const entries = [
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
  ];
  const posted = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    `Expired finished-good disposal: ${lotId}`,
    entries,
    `value-added-expired-disposal:${lotId}`,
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
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          ...valueAdded,
          batches: valueAdded.batches.filter(
            (candidate) => candidate.outputLotId !== lotId,
          ),
        },
      },
    },
    data: {
      id: lotId,
      writtenOffCents,
      disposalCostCents: LOT_DISPOSAL_COST_CENTS,
    },
  };
}
