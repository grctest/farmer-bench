/**
 * Managed orchard and vineyard blocks.
 *
 * Blocks are optional field records with code-level profiles: orchard crop ids
 * are not in the annual crop catalog, so blocks never enter catalog-validated
 * planting paths. Fields without a block return a neutral quality factor.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { lienSaleGuard } from './lender.ts';
import { sellSpotLot } from './markets.ts';
import type { FieldState, PerennialBlockState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crops#Orchard and perennial husbandry]]
declare module './state/field-state.ts' {
  interface PerennialYieldRecord {
    /** Advisory caller observations never enter the biennial yield factor. */
    readonly advisory?: boolean;
  }
}

// @lat: [[crops#Orchard and perennial husbandry]]
/** Published perennial profiles with provisional management bands. */
export const PERENNIAL_PROFILES = {
  apple: {
    label: 'Apple orchard',
    chillHours: 900,
    dormantStartDay: 350,
    dormantEndDay: 70,
    thinStartDay: 100,
    thinEndDay: 160,
    bearingAgeYears: 4,
    biennialStrength: 0.18,
    targetCropLoadPct: 65,
    establishmentCostCentsPerAcre: 1_800_000,
    pruneCostCentsPerAcre: 24_000,
    thinCostCentsPerAcre: 32_000,
    yieldLbPerAcreAtBearing: 20_000,
    priceCentsPerLb: 45,
  },
  grape: {
    label: 'Vineyard',
    chillHours: 700,
    dormantStartDay: 345,
    dormantEndDay: 60,
    thinStartDay: 110,
    thinEndDay: 170,
    bearingAgeYears: 3,
    biennialStrength: 0.07,
    targetCropLoadPct: 70,
    establishmentCostCentsPerAcre: 2_200_000,
    pruneCostCentsPerAcre: 28_000,
    thinCostCentsPerAcre: 26_000,
    yieldLbPerAcreAtBearing: 8_000,
    priceCentsPerLb: 80,
  },
  peach: {
    label: 'Peach orchard',
    chillHours: 800,
    dormantStartDay: 350,
    dormantEndDay: 60,
    thinStartDay: 90,
    thinEndDay: 150,
    bearingAgeYears: 3,
    biennialStrength: 0.12,
    targetCropLoadPct: 60,
    establishmentCostCentsPerAcre: 1_500_000,
    pruneCostCentsPerAcre: 22_000,
    thinCostCentsPerAcre: 30_000,
    yieldLbPerAcreAtBearing: 15_000,
    priceCentsPerLb: 50,
  },
  cherry: {
    label: 'Cherry orchard',
    chillHours: 1000,
    dormantStartDay: 355,
    dormantEndDay: 65,
    thinStartDay: 105,
    thinEndDay: 165,
    bearingAgeYears: 5,
    biennialStrength: 0.1,
    targetCropLoadPct: 68,
    establishmentCostCentsPerAcre: 2_000_000,
    pruneCostCentsPerAcre: 26_000,
    thinCostCentsPerAcre: 28_000,
    yieldLbPerAcreAtBearing: 10_000,
    priceCentsPerLb: 90,
  },
  /**
   * Deliberately one-year-bearing: the audit horizon cannot repay apple,
   * grape, peach or cherry establishment, so a real in-window option is
   * published instead of an arbitrary yield override on a juvenile block.
   */
  strawberry: {
    label: 'Strawberry planting',
    chillHours: 400,
    dormantStartDay: 340,
    dormantEndDay: 60,
    thinStartDay: 90,
    thinEndDay: 150,
    bearingAgeYears: 1,
    biennialStrength: 0.05,
    targetCropLoadPct: 75,
    establishmentCostCentsPerAcre: 600_000,
    pruneCostCentsPerAcre: 12_000,
    thinCostCentsPerAcre: 18_000,
    yieldLbPerAcreAtBearing: 14_000,
    priceCentsPerLb: 110,
  },
} as const;

/**
 * Provisional-binding disclosure for the one-year-bearing profile. The yield
 * and price are tagged plan estimates, not a hidden source of free yield: the
 * same quality, care-window and training factors govern every harvest.
 */
export const FAST_BEARING_PERENNIAL_PROVISIONAL = {
  cropId: 'strawberry',
  constantId: 'perennial-fast-bearing-yield-price',
  owner: 'perennial-blocks',
  issue: 'perennial-bearing-unverified',
  limitation:
    'First-year bearing and yield/price bands are plan-supplied provisional estimates pending a sourced variety trial; no multi-year profile is accelerated.',
} as const;

/** Published training systems for perennial blocks. */
export const TRAINING_SYSTEMS = [
  'open_center',
  'vertical_shoot',
  'pergola',
  'spur_pruned',
] as const;

/** Published yield and establishment-cost effects of each training system. */
export const TRAINING_SYSTEM_FACTORS: Readonly<
  Record<
    TrainingSystem,
    { readonly yieldFactor: number; readonly costFactor: number }
  >
> = {
  open_center: { yieldFactor: 1, costFactor: 1 },
  vertical_shoot: { yieldFactor: 1.08, costFactor: 1.05 },
  pergola: { yieldFactor: 1.15, costFactor: 1.18 },
  spur_pruned: { yieldFactor: 0.96, costFactor: 0.92 },
};

/** One orchard crop id. */
export type PerennialCropId = keyof typeof PERENNIAL_PROFILES;

/** One training system id. */
export type TrainingSystem = (typeof TRAINING_SYSTEMS)[number];

/** Upper bound on retained annual yield observations per block. */
export const MAX_BLOCK_YIELD_HISTORY = 4;

/** True when a string names a published perennial crop. */
export function isPerennialCropId(value: string): value is PerennialCropId {
  return Object.hasOwn(PERENNIAL_PROFILES, value);
}

/** True when a string names a published training system. */
export function isTrainingSystem(value: string): value is TrainingSystem {
  return (TRAINING_SYSTEMS as readonly string[]).includes(value);
}

/** Structure id that carries an established block in the existing NAV bucket. */
function blockStructureId(fieldId: string): string {
  return `PERENNIAL-${fieldId}`;
}

/** Undepreciated establishment cost, carried as a NAV-bearing structure. */
export function perennialBlockValueCents(
  field: FieldState,
  cropId: PerennialCropId,
  trainingSystem: TrainingSystem,
): number {
  const profile = PERENNIAL_PROFILES[cropId];
  const costFactor = TRAINING_SYSTEM_FACTORS[trainingSystem]?.costFactor ?? 1;
  return Math.max(
    1,
    Math.round(
      field.acres * profile.establishmentCostCentsPerAcre * costFactor,
    ),
  );
}

/** Result of a block action. */
export type PerennialResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: Readonly<Record<string, unknown>> & {
        readonly fieldId: string;
      };
    }
  | { readonly ok: false; readonly code: string };

/** True when a day falls inside an inclusive wrap-around window. */
function inWindow(day: number, start: number, end: number): boolean {
  return start <= end ? day >= start && day <= end : day >= start || day <= end;
}

/** Establishes one priced perennial block on a field. */
export function establishBlock(
  state: FarmState,
  fieldId: string,
  cropId: PerennialCropId,
  trainingSystem: TrainingSystem,
  clock: SimClock,
): PerennialResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = PERENNIAL_PROFILES[cropId];
  if (profile === undefined || !isTrainingSystem(trainingSystem)) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  if (field.perennialBlock !== undefined) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const costCents = perennialBlockValueCents(field, cropId, trainingSystem);
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    perennialBlock: {
      cropId,
      trainingSystem,
      establishedYearIndex: clock.yearIndex,
      establishedDay: clock.day,
      cropLoadPct: profile.targetCropLoadPct,
      yieldHistory: [],
    },
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Perennial establishment: ${profile.label}`,
    [
      {
        accountId: 'equipment',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const blockAsset = {
    id: blockStructureId(fieldId),
    name: `${profile.label} block (${fieldId})`,
    capacity: Math.round(field.acres),
    capacityUnit: 'ac',
    condition: 100,
    resaleValueCents: perennialBlockValueCents(field, cropId, trainingSystem),
  };
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      structures: [...state.structures, blockAsset],
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { fieldId, costCents, navAssetId: blockAsset.id },
  };
}

/** Performs one dormant-season pruning pass. */
export function pruneBlock(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): PerennialResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (!inWindow(clock.day, profile.dormantStartDay, profile.dormantEndDay)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (block.lastPruneYearIndex === clock.yearIndex) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.pruneCostCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  return applyBlockWork(
    state,
    index,
    field,
    block,
    clock,
    costCents,
    {
      lastPruneYearIndex: clock.yearIndex,
      lastPruneDay: clock.day,
    },
    `Dormant pruning: ${profile.label}`,
  );
}

/** Sets a fruit thinning target inside the crop's thinning window. */
export function thinFruit(
  state: FarmState,
  fieldId: string,
  cropLoadPct: number,
  clock: SimClock,
): PerennialResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (!Number.isFinite(cropLoadPct) || cropLoadPct < 0 || cropLoadPct > 100) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  if (!inWindow(clock.day, profile.thinStartDay, profile.thinEndDay)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (block.lastThinYearIndex === clock.yearIndex) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.thinCostCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  return applyBlockWork(
    state,
    index,
    field,
    block,
    clock,
    costCents,
    {
      lastThinYearIndex: clock.yearIndex,
      lastThinDay: clock.day,
      cropLoadPct: Math.round(cropLoadPct),
    },
    `Fruit thinning: ${profile.label}`,
  );
}

/** Shared paid ledger posting and block patch for pruning and thinning. */
function applyBlockWork(
  state: FarmState,
  index: number,
  field: FieldState,
  block: PerennialBlockState,
  clock: SimClock,
  costCents: number,
  patch: Partial<PerennialBlockState>,
  memo: string,
): PerennialResult {
  const fields = [...state.fields];
  fields[index] = { ...field, perennialBlock: { ...block, ...patch } };
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    {
      accountId: 'labor',
      direction: 'debit',
      amountCents: costCents,
    },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { fieldId: field.id, costCents },
  };
}

/** Records one annual yield observation for biennial-bearing decisions. */
export function recordBlockYield(
  state: FarmState,
  fieldId: string,
  yieldScore: number,
  clock: SimClock,
  advisory = false,
): FarmState {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  const block = field?.perennialBlock;
  if (field === undefined || block === undefined) return state;
  if (
    !Number.isFinite(yieldScore) ||
    yieldScore < 0 ||
    block.yieldHistory.at(-1)?.year === clock.yearIndex
  ) {
    return state;
  }
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    perennialBlock: {
      ...block,
      yieldHistory: [
        ...block.yieldHistory,
        {
          year: clock.yearIndex,
          score: Math.round(yieldScore * 100) / 100,
          ...(advisory ? { advisory: true as const } : {}),
        },
      ].slice(-MAX_BLOCK_YIELD_HISTORY),
    },
  };
  return { ...state, fields };
}

/** Harvests one bearing block into a catalog-independent, value-bearing fruit lot. */
export function harvestBlock(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  seed = 'farmbench',
): PerennialResult {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const block = field.perennialBlock;
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const age = clock.yearIndex - block.establishedYearIndex + 1;
  if (age < profile.bearingAgeYears) return { ok: false, code: 'NOT_BEARING' };
  if (block.yieldHistory.at(-1)?.year === clock.yearIndex) {
    return { ok: false, code: 'ALREADY_HARVESTED' };
  }
  const qualityFactor = perennialBlockFactor(field, clock, seed);
  const yieldFactor =
    TRAINING_SYSTEM_FACTORS[block.trainingSystem as TrainingSystem]
      ?.yieldFactor ?? 1;
  const quantityLb = Math.max(
    1,
    Math.round(
      field.acres *
        profile.yieldLbPerAcreAtBearing *
        qualityFactor *
        yieldFactor,
    ),
  );
  const grade =
    qualityFactor >= 0.85
      ? 'US No. 1'
      : qualityFactor >= 0.7
        ? 'US No. 2'
        : 'sample';
  const gradeFactor =
    grade === 'US No. 1' ? 1 : grade === 'US No. 2' ? 0.85 : 0.65;
  const valueCents = Math.round(
    quantityLb * profile.priceCentsPerLb * gradeFactor,
  );
  const recorded = recordBlockYield(state, fieldId, qualityFactor, clock);
  const lot = {
    id: `FRUIT-${fieldId}-${clock.yearIndex}`,
    productId: block.cropId,
    quantity: quantityLb,
    unit: 'lb',
    valueCents,
    grade,
  };
  return {
    ok: true,
    state: { ...recorded, inventory: [...recorded.inventory, lot] },
    data: {
      fieldId,
      cropId: block.cropId,
      lotId: lot.id,
      quantityLb,
      unit: lot.unit,
      valueCents,
      grade,
      qualityFactor,
      trainingSystemYieldFactor: yieldFactor,
      saleRedirect: ['sell_perennial_fruit'],
    },
  };
}

/**
 * Settles a harvested fruit lot for cash at its recorded book value. Fruit ids
 * are block-level and have no catalog quote, so the lot's own quality-adjusted
 * value is the authoritative price; no caller-supplied mark enters settlement.
 */
export function sellPerennialFruitLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lotId: string;
        readonly cropId: string;
        readonly quantity: number;
        readonly priceCentsPerUnit: number;
        readonly revenueCents: number;
        readonly grade: string;
      };
    }
  | { readonly ok: false; readonly code: string } {
  const lot = state.inventory.find((item) => item.id === lotId);
  if (
    lot === undefined ||
    !isPerennialCropId(lot.productId) ||
    lot.quantity <= 0
  ) {
    return { ok: false, code: 'NO_SUCH_LOT' };
  }
  const lien = lienSaleGuard(state.programsState?.applications ?? [], lot.id);
  if (!lien.allowed) {
    return { ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' };
  }
  const priceCentsPerUnit = Math.round(lot.valueCents / lot.quantity);
  if (!Number.isSafeInteger(priceCentsPerUnit) || priceCentsPerUnit <= 0) {
    return { ok: false, code: 'INVALID_SALE' };
  }
  const sale = sellSpotLot(
    state,
    lot.id,
    lot.productId,
    lot.quantity,
    priceCentsPerUnit,
    clock,
    0,
    lot.quantity,
    `Perennial fruit sale: ${lot.productId} (${lot.id})`,
  );
  return {
    ok: true,
    state: {
      ...sale.state,
      inventory: sale.state.inventory.filter(
        (item) => item.id !== lot.id || item.quantity > 0,
      ),
    },
    data: {
      lotId: lot.id,
      cropId: lot.productId,
      quantity: lot.quantity,
      priceCentsPerUnit,
      revenueCents: sale.revenueCents,
      grade: lot.grade ?? 'US No. 1',
    },
  };
}

/** Removes a block, releases its NAV asset and recovers its book value as cash. */
export function removeBlock(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): PerennialResult {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const block = field.perennialBlock;
  if (block === undefined) return { ok: false, code: 'NO_PERENNIAL_BLOCK' };
  const cropId = block.cropId as PerennialCropId;
  if (PERENNIAL_PROFILES[cropId] === undefined) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  const salvageValueCents = perennialBlockValueCents(
    field,
    cropId,
    block.trainingSystem as TrainingSystem,
  );
  const fields = state.fields.map((candidate) => {
    if (candidate.id !== fieldId) return candidate;
    const { perennialBlock: _removed, ...rest } = candidate;
    void _removed;
    return rest;
  });
  const structureId = blockStructureId(fieldId);
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Perennial block removal: ${block.cropId} on ${fieldId}`,
    [
      { accountId: 'cash', direction: 'debit', amountCents: salvageValueCents },
      {
        accountId: 'equipment',
        direction: 'credit',
        amountCents: salvageValueCents,
      },
    ],
  );
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      structures: state.structures.filter(
        (candidate) => candidate.id !== structureId,
      ),
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      fieldId,
      cropId,
      salvageValueCents,
      removedStructureId: structureId,
    },
  };
}

/** Whole-field quality multiplier from perennial management (1 when absent). */
export function perennialBlockFactor(
  field: FieldState,
  clock: SimClock,
  seed: string,
): number {
  const block = field.perennialBlock;
  if (block === undefined) return 1;
  const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
  if (profile === undefined) return 1;
  const age = Math.max(1, clock.yearIndex - block.establishedYearIndex + 1);
  let factor = 0.25 + age / (profile.bearingAgeYears * 1.5);
  if (block.lastPruneYearIndex !== clock.yearIndex) factor *= 0.85;
  const load = block.cropLoadPct ?? profile.targetCropLoadPct;
  if (load > profile.targetCropLoadPct) {
    factor *= 1 - Math.min(0.25, (load - profile.targetCropLoadPct) * 0.005);
  }
  const history = block.yieldHistory.filter((entry) => entry.advisory !== true);
  if (profile.biennialStrength > 0 && history.length >= 2) {
    const last = history.at(-1)?.score ?? 0;
    const mean =
      history.reduce((sum, entry) => sum + entry.score, 0) / history.length;
    if (last > mean) factor *= 1 - profile.biennialStrength;
  }
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    'night',
    'perennial',
    field.id,
  );
  const noise = uniform(seed, 'agronomy.yield_noise', clock.day, phase, 0);
  factor *= 0.97 + noise * 0.03;
  return Math.round(Math.max(0.6, Math.min(1.2, factor)) * 1000) / 1000;
}

/** Days past the end of an inclusive wrap-around window, zero while inside it. */
function daysPastWindow(day: number, start: number, end: number): number {
  if (start <= end) {
    if (day > end) return day - end;
    return day < start ? 365 - end + day : 0;
  }
  return day > end && day < start ? day - end : 0;
}

/** Agent-visible alerts for overdue perennial work. */
export function perennialBlockAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly expectedWindow: {
    readonly startDay: number;
    readonly endDay: number;
  };
  readonly nextOpenDay: number;
  readonly nextOpenYearIndex: number;
  readonly enablingTool: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    expectedWindow: { readonly startDay: number; readonly endDay: number };
    nextOpenDay: number;
    nextOpenYearIndex: number;
    enablingTool: string;
  }[] = [];
  const day = state.clock.day;
  const yearIndex = state.clock.yearIndex;
  for (const field of state.fields) {
    const block = field.perennialBlock;
    if (block === undefined) continue;
    const profile = PERENNIAL_PROFILES[block.cropId as PerennialCropId];
    if (profile === undefined) continue;
    if (block.lastPruneYearIndex !== yearIndex) {
      const startDay = profile.dormantStartDay;
      const endDay = profile.dormantEndDay;
      const late = daysPastWindow(day, startDay, endDay);
      alerts.push({
        id: `perennial:prune:${field.id}`,
        kind: 'event',
        message: `${block.cropId} block on ${field.id} needs dormant pruning (days ${startDay}-${endDay})${late > 0 ? `; ${late} day(s) late` : ''}`,
        severity: late > 30 ? 'high' : 'medium',
        expectedWindow: { startDay, endDay },
        nextOpenDay: startDay,
        nextOpenYearIndex: late > 0 ? yearIndex + 1 : yearIndex,
        enablingTool: 'prune_perennial_block',
      });
    }
    if (block.lastThinYearIndex !== yearIndex) {
      const startDay = profile.thinStartDay;
      const endDay = profile.thinEndDay;
      const late = daysPastWindow(day, startDay, endDay);
      alerts.push({
        id: `perennial:thin:${field.id}`,
        kind: 'event',
        message: `${block.cropId} block on ${field.id} needs fruit thinning (days ${startDay}-${endDay})${late > 0 ? `; ${late} day(s) late` : ''}`,
        severity: late > 30 ? 'medium' : 'low',
        expectedWindow: { startDay, endDay },
        nextOpenDay: startDay,
        nextOpenYearIndex: late > 0 ? yearIndex + 1 : yearIndex,
        enablingTool: 'thin_perennial_fruit',
      });
    }
  }
  return alerts;
}
