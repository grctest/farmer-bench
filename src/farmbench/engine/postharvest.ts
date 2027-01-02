/**
 * Specialty-crop post-harvest lines: wash/pack, cooling and grading.
 *
 * Lines are capital structures with bounded daily capacity. Processing a lot
 * charges labour and utilities, trims a small loss and raises the lot's grade
 * and value — the premium a real packhouse earns for handling and cooling.
 */

import { assertNonNegativeInteger } from '../core/money.ts';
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
import {
  flowerBenchPromotedGrade,
  flowerDecayProfile,
  persistedFlowerSaleGrade,
} from './flower-quality.ts';
import {
  LOT_DISPOSAL_COST_CENTS,
  livestockProductSpeciesIds,
} from './food-safety.ts';
import { flowerLotCoolingGate } from './infrastructure-assets.ts';
import { recordOperatorHoursWorked } from './labor.ts';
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
    // Calibrated to the published crop-value bands: on a 55 c/kg sunflower lot
    // the 18% packhouse premium (≈9 c/kg) clears 0.1 min/kg of labour (3 c/kg)
    // plus 1 c/kg of energy, while cheap pumpkin/sugar-beet lots stay negative.
    labourMinutesPerKg: 0.1,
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
    labourMinutesPerKg: 0.1,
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
    labourMinutesPerKg: 0.05,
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
    labourMinutesPerKg: 0.1,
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
    labourMinutesPerKg: 4,
    energyCentsPerKg: 1,
    valuePremiumPct: 15,
    trimLossPct: 0,
    // The bench never upgrades a bunch to a static grade: it reads the
    // persisted flower-quality snapshot (one-step promotion, cull never).
    grade: 'florist_a',
    gradeFromPersistedQuality: true,
    packagingCentsPerBunch: 2,
    packedShelfLifeBonusDays: 4,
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
  /** Monotonic line-id high-water mark, retained when a line is decommissioned. */
  readonly lineHighWater?: number;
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
  /** Durable replay key so a retried grading call returns this graded lot. */
  readonly idempotencyKey?: string;
  /** True when the bench packed the bunch into a protective sleeve/bundle. */
  readonly packed?: boolean;
  /** Harvest-day provenance carried from the consumed raw bunch lot. */
  readonly sourceCutAtYearIndex?: number;
  readonly sourceCutAtDay?: number;
  /** Stem-quality snapshot at the time the bunch entered the bench. */
  readonly sourceStemQuality?: {
    readonly grade?: string;
    readonly turgorPct?: number;
    readonly stemLengthCm?: number;
    readonly bloomCount?: number;
    readonly damagePct?: number;
    readonly initialVaseLifeDays?: number;
    readonly remainingVaseLifeDays?: number;
  };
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

/** Published per-bunch economics of the flower grading line. */
export interface FlowerGradingMargin {
  readonly referenceBunchPriceCents: number;
  readonly netWeightLbPerBunch: number;
  readonly netWeightKgPerBunch: number;
  readonly labourCentsPerBunch: number;
  readonly energyCentsPerBunch: number;
  readonly costCentsPerBunch: number;
  readonly premiumCentsPerBunch: number;
  readonly netCentsPerBunch: number;
  readonly breakEvenBunchPriceCents: number;
}

export function flowerGradingMarginPerBunch(
  referenceBunchPriceCents = 650,
): FlowerGradingMargin {
  const profile = POSTHARVEST_LINES.flower_grading;
  const netWeightLb = FLOWER_NET_WEIGHT_LB_PER_BUNCH.cut_flowers ?? 0.8;
  const kg = netWeightLb * 0.45359237;
  const labourCentsPerBunch = Math.round(
    profile.labourMinutesPerKg * kg * POSTHARVEST_LABOUR_CENTS_PER_MINUTE,
  );
  const energyCentsPerBunch =
    Math.round(profile.energyCentsPerKg * kg * 100) / 100;
  const costCentsPerBunch =
    Math.round((labourCentsPerBunch + energyCentsPerBunch) * 100) / 100;
  const premiumCentsPerBunch = Math.round(
    referenceBunchPriceCents * (profile.valuePremiumPct / 100),
  );
  return {
    referenceBunchPriceCents,
    netWeightLbPerBunch: netWeightLb,
    netWeightKgPerBunch: Math.round(kg * 10000) / 10000,
    labourCentsPerBunch,
    energyCentsPerBunch,
    costCentsPerBunch,
    premiumCentsPerBunch,
    netCentsPerBunch:
      Math.round((premiumCentsPerBunch - costCentsPerBunch) * 100) / 100,
    breakEvenBunchPriceCents: Math.ceil(
      costCentsPerBunch / (profile.valuePremiumPct / 100),
    ),
  };
}

/**
 * Graded flower shelf life derives from the lot's persisted vase life and
 * holding tier. A no-cooler lot therefore expires faster than a cooler-held
 * lot of the same quality instead of both sharing a hard seven-day clock.
 */
function gradedFlowerShelfLifeDays(
  state: FarmState,
  lot: InventoryLotState,
  packedShelfLifeBonusDays = 0,
): number {
  const flower = lot.storageQuality?.flowerQuality;
  if (flower === undefined) {
    return POSTHARVEST_GRADED_SHELF_LIFE_DAYS + packedShelfLifeBonusDays;
  }
  const gate = flowerLotCoolingGate(state, lot);
  const mode = gate.ok ? gate.mode : 'no_cooler';
  const decay = flowerDecayProfile({
    quality: flower,
    days: 1,
    holdingMode: mode,
    ...(gate.ok
      ? {
          holdingTemperatureC: gate.holdingTempC,
          holdingRhPct: gate.holdingRhPct,
        }
      : {}),
  });
  return (
    Math.max(1, Math.ceil(flower.remainingVaseLifeDays / decay.decayPerDay)) +
    packedShelfLifeBonusDays
  );
}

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
      return Math.round(kilograms);
    case 'lb':
      return Math.round(kilogramsToPounds(kilograms));
    case 'cwt':
      return Math.round(kilogramsToHundredweights(kilograms));
    case 'short_ton':
      return Math.round(kilogramsToShortTons(kilograms));
    case 't':
    case 'tonne':
    case 'metric_ton':
      return Math.round(kilogramsToTonnes(kilograms));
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

/**
 * Live condition of an installed line. Purpose: wear is written to the shared
 * structure row, so every reader (processing, status, observation, alerts)
 * resolves the same condition instead of trusting the line's stale copy.
 * Owner: post-harvest; Sync: falls back to the line copy only when the
 * structure row is missing.
 */
export function postharvestLineCondition(
  line: PostharvestLineState,
  structure: { readonly condition?: number } | undefined,
): number {
  const condition = structure?.condition ?? line.conditionPct;
  return Number.isFinite(condition) ? condition : 100;
}

/**
 * Effective daily throughput of one line after structure wear. Purpose: the
 * capacity alert and status readouts must agree with the kg
 * `processHarvestLot` will actually accept today. Owner: post-harvest; Sync:
 * `processHarvestLot` and every readout call this one helper.
 */
export function postharvestLineCapacityKg(
  line: PostharvestLineState,
  structure: { readonly condition?: number } | undefined,
): number {
  const profile = POSTHARVEST_LINES[line.kind];
  if (profile === undefined) return 0;
  const factor = Math.max(
    0,
    Math.min(1, postharvestLineCondition(line, structure) / 100),
  );
  return profile.capacityKgPerDay * factor;
}

/** Remaining daily capacity for one line given today's processed kilograms. */
export function postharvestLineRemainingKg(
  line: PostharvestLineState,
  structure: { readonly condition?: number } | undefined,
  processedTodayKg: number,
): number {
  return Math.max(
    0,
    postharvestLineCapacityKg(line, structure) - processedTodayKg,
  );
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
 * each installed line is its own capacity authority (duplicated kinds are
 * allowed), and `MAX_POSTHARVEST_LINES` is the reachable record cap; Owner:
 * post-harvest; Sync: the record-cap guard must precede the ledger posting.
 */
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
  // Allocate from a high-water suffix so a decommissioned line can free a slot
  // without letting a rebuild reuse the id of a structure row that is retained
  // for salvage (`decommissionPostharvestLine` keeps `state.structures`).
  const nextLineIndex = (() => {
    const suffixFloor = Math.max(
      0,
      state.extendedSystems?.postharvest?.lineHighWater ?? 0,
    );
    const lineFloor = lines.reduce((max, line) => {
      const match = /^POST-\d+-(\d+)$/.exec(line.id);
      return match === null ? max : Math.max(max, Number(match[1]));
    }, 0);
    const structureFloor = state.structures.reduce((max, structure) => {
      const match = /^POST-\d+-(\d+)$/.exec(structure.id);
      return match === null ? max : Math.max(max, Number(match[1]));
    }, 0);
    return Math.max(suffixFloor, lineFloor, structureFloor) + 1;
  })();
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
          lineHighWater: nextLineIndex,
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
          ...(postharvest?.lineHighWater === undefined
            ? {}
            : { lineHighWater: postharvest.lineHighWater }),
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
  idempotencyKey?: string,
  packed = false,
): PostharvestResult {
  // Durable replay: a retried call carrying the same key returns the graded
  // lot it already minted instead of grading the remaining raw lot again and
  // re-charging labour/energy. A key bound to a different lot is a conflict.
  const replayKey =
    typeof idempotencyKey === 'string' && idempotencyKey.trim().length > 0
      ? idempotencyKey.trim()
      : undefined;
  if (replayKey !== undefined) {
    const replayed = state.inventory.find(
      (candidate) => (candidate as GradedLotState).idempotencyKey === replayKey,
    ) as GradedLotState | undefined;
    if (replayed !== undefined) {
      if (replayed.sourceLotId !== lotId) {
        return { ok: false, code: 'CALL_ID_CONFLICT' };
      }
      return {
        ok: true,
        revenueCents: 0,
        costCents: 0,
        lotId: replayed.id,
        state,
      };
    }
  }
  const handGrading = lineId.toLowerCase() === 'hand';
  const line = (state.extendedSystems?.postharvest?.lines ?? []).find(
    (entry) => entry.id === lineId,
  );
  if (!handGrading && line === undefined)
    return { ok: false, code: 'UNKNOWN_ID' };
  // Condition is owned by the shared structure row so the wear pass actually
  // degrades line capacity; the line's own copy is a legacy fallback only.
  const lineStructure =
    line === undefined
      ? undefined
      : state.structures.find((structure) => structure.id === lineId);
  const conditionPct =
    line === undefined
      ? (lineStructure?.condition ?? 100)
      : postharvestLineCondition(line, lineStructure);
  if (!handGrading && conditionPct <= 0) {
    // A broken line is a real structure, not a missing id: name the failure
    // so the agent repairs it instead of hunting for a nonexistent line.
    return {
      ok: false,
      code: 'STRUCTURE_FAILED',
      data: { lineId, conditionPct },
    };
  }
  const profile = line === undefined ? undefined : POSTHARVEST_LINES[line.kind];
  const index = state.inventory.findIndex((lot) => lot.id === lotId);
  const lot = state.inventory[index];
  if (lot === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  // Post-harvest lines handle produce and ornamental bunches only. A dairy or
  // livestock lot (milk, meat, eggs, wool, honey) cannot be washed/cooled into
  // a graded lot: that would mint a value premium and a -GRADED id for a
  // product the line does not process.
  if (
    livestockProductSpeciesIds(lot.productId).length > 0 ||
    lot.productId === 'honey_extracted' ||
    lot.productId.startsWith('processed_')
  ) {
    return {
      ok: false,
      code: 'UNKNOWN_PRODUCT',
      data: { lotId, productId: lot.productId },
    };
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
  if (line === undefined && !handGrading) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  const flowerLot = isFlowerLot(lot) && lot.unit === FLOWER_SALE_UNIT;
  if (handGrading && !flowerLot) {
    return { ok: false, code: 'NON_ORNAMENTAL_LOT' };
  }
  if (line?.kind === 'flower_grading' && !flowerLot) {
    return { ok: false, code: 'NON_ORNAMENTAL_LOT' };
  }
  // An ornamental bunch lot is only eligible for the florist grading line:
  // produce lines would re-price it on the grain/produce ladder and apply
  // trim/premium math that has no meaning for a bunch count.
  if (flowerLot && line !== undefined && line.kind !== 'flower_grading') {
    return { ok: false, code: 'NON_ORNAMENTAL_LOT' };
  }
  // Condemned (cull) bunches cannot earn a grading premium: the bench would
  // otherwise stamp its value premium on unsellable stock. Refuse
  // non-destructively and name the disposal outlet.
  if (flowerLot && persistedFlowerSaleGrade(lot) === 'cull') {
    return {
      ok: false,
      code: 'UNSOUND_LOT',
      data: { lotId, enablingTool: 'dispose_flower_lot' },
    };
  }
  if (handGrading) {
    if (!flowerLot) return { ok: false, code: 'NON_ORNAMENTAL_LOT' };
    const handGrade = persistedFlowerSaleGrade(lot);
    const handStorageQuality =
      lot.storageQuality === undefined
        ? undefined
        : {
            ...lot.storageQuality,
            ...(lot.storageQuality.flowerQuality === undefined
              ? {}
              : {
                  flowerQuality: {
                    ...lot.storageQuality.flowerQuality,
                    grade: handGrade,
                  },
                }),
          };
    let gradedId = `${lot.id}-GRADED`;
    for (
      let suffix = 2;
      state.inventory.some((entry) => entry.id === gradedId);
      suffix += 1
    ) {
      gradedId = `${lot.id}-GRADED-hand-${clock.yearIndex}-${clock.day}-${suffix}`;
    }
    const gradedLot: GradedLotState = {
      id: gradedId,
      productId: lot.productId,
      unit: lot.unit,
      quantity: lot.quantity,
      valueCents: lot.valueCents,
      grade: handGrade,
      preProcessingGrade: lot.grade ?? null,
      ...(handStorageQuality === undefined
        ? {}
        : { storageQuality: handStorageQuality }),
      ...(lot.seedLotId === undefined ? {} : { seedLotId: lot.seedLotId }),
      ...(lot.sourceHerdId === undefined
        ? {}
        : { sourceHerdId: lot.sourceHerdId }),
      ...(lot.origin === undefined ? {} : { origin: lot.origin }),
      gradedAtYearIndex: clock.yearIndex,
      gradedAtDay: clock.day,
      gradedShelfLifeDays: gradedFlowerShelfLifeDays(state, lot),
      gradedSpoiled: false,
      sourceLotId: lot.id,
      ...(lot.storageStructureId === undefined
        ? {}
        : { storageStructureId: lot.storageStructureId }),
      ...(lot.storageQuality?.storedYearIndex === undefined
        ? {}
        : { sourceCutAtYearIndex: lot.storageQuality.storedYearIndex }),
      ...(lot.storageQuality?.storedDay === undefined
        ? {}
        : { sourceCutAtDay: lot.storageQuality.storedDay }),
      ...(lot.storageQuality?.flowerQuality === undefined
        ? {}
        : { sourceStemQuality: { ...lot.storageQuality.flowerQuality } }),
      ...(replayKey === undefined ? {} : { idempotencyKey: replayKey }),
    };
    const handHours = Math.max(0.01, (lot.quantity * 0.25) / 60);
    const workingState = recordOperatorHoursWorked(
      state,
      'W-owner',
      handHours,
      clock.yearIndex * 365 + clock.day,
    );
    return {
      ok: true,
      revenueCents: 0,
      costCents: 0,
      lotId: gradedId,
      state: {
        ...workingState,
        inventory: [
          ...state.inventory.slice(0, index),
          gradedLot,
          ...state.inventory.slice(index + 1),
        ],
      },
    };
  }
  if (line === undefined || profile === undefined) {
    return { ok: false, code: 'UNKNOWN_ID' };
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
  const rawRemaining =
    postharvestLineCapacityKg(line, lineStructure) - (processed[lineId] ?? 0);
  // Float residue from an earlier near-capacity pass must read as no capacity,
  // not as a 1e-12 kg pass that would post a zero-cost ledger entry.
  const remaining = rawRemaining <= 1e-9 ? 0 : rawRemaining;
  const consumedUnitsRaw = kgToLotUnit(
    Math.min(lotKg, remaining),
    lot.unit,
    lot.productId,
  );
  if (consumedUnitsRaw === undefined) {
    return { ok: false, code: 'INVALID_UNIT' };
  }
  // Stored lot quantities must be whole units. Rounding to the nearest unit
  // can land just above the line capacity, so step down until the converted
  // mass fits the remaining capacity and the lot itself.
  let consumedUnits = consumedUnitsRaw;
  let consumedKg = lotQuantityKg(lot.unit, lot.productId, consumedUnits);
  while (
    consumedUnits > 0 &&
    (consumedKg === undefined ||
      consumedKg > remaining + 1e-9 ||
      consumedKg > lotKg + 1e-9)
  ) {
    consumedUnits -= 1;
    consumedKg = lotQuantityKg(lot.unit, lot.productId, consumedUnits);
  }
  if (consumedUnits <= 0) {
    return { ok: false, code: 'CAPACITY_EXCEEDED' };
  }
  assertNonNegativeInteger(consumedUnits, 'post-harvest consumed quantity');
  if (consumedKg === undefined || consumedKg <= 0) {
    return { ok: false, code: 'CAPACITY_EXCEEDED' };
  }
  const labourCents = Math.round(
    profile.labourMinutesPerKg *
      consumedKg *
      POSTHARVEST_LABOUR_CENTS_PER_MINUTE,
  );
  const energyCents = Math.round(profile.energyCentsPerKg * consumedKg);
  const packagingCentsPerBunch =
    'packagingCentsPerBunch' in profile ? profile.packagingCentsPerBunch : 0;
  const packagingCents =
    packed && flowerLot ? consumedUnits * packagingCentsPerBunch : 0;
  const costCents = labourCents + energyCents + packagingCents;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const targetKeptKg = consumedKg * (1 - profile.trimLossPct);
  const keptUnitsRaw = kgToLotUnit(targetKeptKg, lot.unit, lot.productId);
  if (keptUnitsRaw === undefined) return { ok: false, code: 'INVALID_UNIT' };
  const keptUnits = Math.min(keptUnitsRaw, consumedUnits);
  if (keptUnits <= 0) return { ok: false, code: 'INVALID_QUANTITY' };
  assertNonNegativeInteger(keptUnits, 'post-harvest graded quantity');
  const keptKg = lotQuantityKg(lot.unit, lot.productId, keptUnits);
  if (keptKg === undefined || keptKg <= 0 || keptKg > consumedKg + 1e-9) {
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
  // A graded lot keeps the persisted truth of its source: a caller grade label
  // must never upgrade a flower bunch at the grading bench. An ornamental lot
  // may step up one grade when its own persisted quality meets the next
  // grade's bench threshold, and the promoted grade is stamped on both the lot
  // and its flower-quality snapshot so every outlet prices it.
  const benchGrade = flowerLot
    ? flowerBenchPromotedGrade(lot)
    : postharvestProduceGrade(lot, profile.grade);
  const benchStorageQuality =
    flowerLot && lot.storageQuality !== undefined
      ? {
          ...lot.storageQuality,
          ...(lot.storageQuality.flowerQuality === undefined
            ? {}
            : {
                flowerQuality: {
                  ...lot.storageQuality.flowerQuality,
                  grade: benchGrade,
                },
              }),
        }
      : undefined;
  const gradedLot: GradedLotState = {
    id: gradedId,
    productId: lot.productId,
    unit: lot.unit,
    quantity: keptUnits,
    valueCents: processedValue,
    grade: benchGrade,
    preProcessingGrade: lot.grade ?? null,
    ...(benchStorageQuality === undefined
      ? {}
      : { storageQuality: benchStorageQuality }),
    ...(lot.seedLotId === undefined ? {} : { seedLotId: lot.seedLotId }),
    ...(lot.sourceHerdId === undefined
      ? {}
      : { sourceHerdId: lot.sourceHerdId }),
    ...(lot.origin === undefined ? {} : { origin: lot.origin }),
    gradedAtYearIndex: clock.yearIndex,
    gradedAtDay: clock.day,
    gradedShelfLifeDays: flowerLot
      ? gradedFlowerShelfLifeDays(
          state,
          lot,
          packed && 'packedShelfLifeBonusDays' in profile
            ? profile.packedShelfLifeBonusDays
            : 0,
        )
      : POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
    gradedSpoiled: false,
    sourceLotId: lot.id,
    ...(lot.storageStructureId === undefined
      ? {}
      : { storageStructureId: lot.storageStructureId }),
    ...(packed && flowerLot ? { packed: true } : {}),
    ...(replayKey === undefined ? {} : { idempotencyKey: replayKey }),
    ...(flowerLot && lot.storageQuality?.storedYearIndex !== undefined
      ? { sourceCutAtYearIndex: lot.storageQuality.storedYearIndex }
      : {}),
    ...(flowerLot && lot.storageQuality?.storedDay !== undefined
      ? { sourceCutAtDay: lot.storageQuality.storedDay }
      : {}),
    ...(flowerLot && lot.storageQuality?.flowerQuality !== undefined
      ? { sourceStemQuality: { ...lot.storageQuality.flowerQuality } }
      : {}),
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
  const ledger =
    costCents === 0 && premiumCents === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          clock,
          `Post-harvest ${profile.label}: ${lotId}`,
          [
            ...(costCents > 0
              ? ([
                  {
                    accountId: 'labor',
                    direction: 'debit',
                    amountCents: labourCents,
                  },
                  {
                    accountId: 'utilities',
                    direction: 'debit',
                    amountCents: energyCents,
                  },
                  ...(packagingCents > 0
                    ? ([
                        {
                          accountId: 'storage',
                          direction: 'debit',
                          amountCents: packagingCents,
                        },
                      ] as const)
                    : []),
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: costCents,
                  },
                ] as const)
              : []),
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
          undefined,
          lot.fieldId,
          isFlowerCropId(lot.productId) ? lot.productId : undefined,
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
          ...(state.extendedSystems?.postharvest?.lineHighWater === undefined
            ? {}
            : {
                lineHighWater: state.extendedSystems.postharvest.lineHighWater,
              }),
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
