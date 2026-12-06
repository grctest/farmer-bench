import { canonicalHash } from '../core/canonical.ts';
import { uniform } from '../core/rng.ts';
import {
  FLOWER_CROP_IDS,
  FLOWER_SALE_UNIT,
  type FlowerCropId,
  type FlowerGrade,
  isFlowerCropId,
  isFlowerLot,
} from './flower-contract.ts';
import { persistedFlowerSaleGrade } from './flower-quality.ts';
import { flowerLotHoldingFailed } from './infrastructure-assets.ts';
import {
  accountBalanceCents,
  FLOWER_COOLER_OPERATING_MEMO_PREFIX,
  postLedgerEntry,
} from './ledger.ts';
import {
  bushelOnlyLotBlock,
  hasOpenBuyerContract,
  lotQualityPricingInputs,
  settledLotPriceCents,
} from './market-sale-paths.ts';
import { marketPriceForLot } from './markets.ts';
import type { FarmState } from './state/types.ts';
import { consumeInventoryQuantity } from './storage-logistics.ts';

export const FLORIST_DEMAND_MIN_BUNCHES = 120;
export const FLORIST_DEMAND_MAX_BUNCHES = 480;

/**
 * Provisional paid flower-disposal cost per disposed bunch (cents,
 * estimate/low). Purpose: destroying a refused cull lot must cost cash and
 * mint nothing, so failed grades cannot become free revenue through donation,
 * processing, or a forced sale. Owner: flower-enterprise. Sync: the disposal
 * posting below is the sole reader.
 */
export const FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25;

/** Code returned when a flower lot reaches a mass-denominated path. */
export const FLOWER_BUNCH_ONLY_CODE = 'FLOWER_BUNCH_ONLY' as const;

/**
 * Flower-side alias of the shared bushel-only gate for mass paths.
 * Purpose: bushel, test-weight, self-heating, crush, and mass callers reject
 * bunch lots through the same canonical gate the grain outlets use, so
 * ornamental revenue stays bunch-only. Returns null when the lot is not a
 * flower lot and may proceed down the mass path.
 */
export function flowerLotMassPathRefusal(
  lot: {
    readonly productId?: string;
    readonly unit?: string;
    readonly id?: string;
    readonly storageQuality?: { readonly handlingClass?: string | null };
  },
  path: string,
):
  | {
      readonly code: typeof FLOWER_BUNCH_ONLY_CODE;
      readonly reason: string;
      readonly path: string;
      readonly enablingTool: 'sell_direct';
      readonly lotId?: string;
    }
  | null {
  const block = bushelOnlyLotBlock(lot);
  if (block === null) return null;
  return {
    code: FLOWER_BUNCH_ONLY_CODE,
    reason: block.reason,
    path,
    enablingTool: 'sell_direct',
    ...(lot.id === undefined ? {} : { lotId: lot.id }),
  };
}

declare module './state/advanced-systems-state.ts' {
  interface RunConfigState {
    readonly weatherSeed?: string;
  }
}

export interface FlowerDemandSettlement {
  readonly key: string;
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly day: number;
  readonly soldBunches: number;
  readonly culledBunches: number;
  readonly revenueCents: number;
}

export interface FlowerDemandState {
  readonly settlements: readonly FlowerDemandSettlement[];
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly flowerDemand?: FlowerDemandState;
  }
}

export interface FlowerDemandHeadroom {
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
}

export type FloristSettlementCode =
  | 'OK'
  | 'UNKNOWN_ID'
  | 'VALIDATION_ERROR'
  | 'CAPACITY_EXCEEDED'
  | 'ALREADY_SETTLED'
  | 'NO_INVENTORY'
  | 'QUALITY_REFUSED';

export interface FloristSettlementData {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly requestedBunches: number;
  readonly soldBunches: number;
  readonly culledBunches: number;
  readonly revenueCents: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  /** Registered tool that clears the refusal, present only on refusals. */
  readonly enablingTool?: string;
}

export interface FloristSettlementResult {
  readonly ok: boolean;
  readonly code: FloristSettlementCode;
  readonly state: FarmState;
  readonly data: FloristSettlementData;
}

function flowerDemandSeed(state: FarmState): string {
  const published = state.runConfig?.weatherSeed;
  if (typeof published === 'string' && published.length > 0) return published;
  return canonicalHash({
    regime: state.climate?.regime?.kind ?? 'neutral',
    fields: state.fields.map((field) => field.id),
  }).slice(0, 16);
}

export interface FlowerEnterpriseBudget {
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly revenueCents: number;
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cutCount: number;
  readonly bunchesOnHand: number;
  readonly cullBunches: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
}

export interface FlowerEnterpriseObservation {
  readonly byCrop: readonly FlowerEnterpriseBudget[];
  readonly revenueCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  readonly enablingTools: readonly string[];
}

function cropRevenueCents(state: FarmState, cropId: FlowerCropId): number {
  return state.ledger.postings.reduce((total, posting) => {
    if (!posting.memo.endsWith(`: ${cropId}`)) return total;
    return (
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'crop_sales' && entry.direction === 'credit'
            ? entry.amountCents
            : 0),
        0,
      )
    );
  }, 0);
}

function coolerCostCents(state: FarmState): number {
  return state.ledger.postings.reduce((total, posting) => {
    if (
      !posting.memo.startsWith('Build flower cooler') &&
      !posting.memo.startsWith(FLOWER_COOLER_OPERATING_MEMO_PREFIX)
    ) {
      return total;
    }
    return (
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'cash' && entry.direction === 'credit'
            ? entry.amountCents
            : 0),
        0,
      )
    );
  }, 0);
}

export function floristDemandCapBunches(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
): number {
  if (!isFlowerCropId(cropId)) return 0;
  const draw = uniform(
    flowerDemandSeed(state),
    'marketing',
    yearIndex,
    `florist-demand:${cropId}`,
    0,
  );
  const span = FLORIST_DEMAND_MAX_BUNCHES - FLORIST_DEMAND_MIN_BUNCHES + 1;
  return FLORIST_DEMAND_MIN_BUNCHES + Math.floor(draw * span);
}

export function flowerDemandHeadroom(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
): FlowerDemandHeadroom | null {
  if (!isFlowerCropId(cropId)) return null;
  const demandCapBunches = floristDemandCapBunches(state, cropId, yearIndex);
  const settledBunches = (
    state.extendedSystems?.flowerDemand?.settlements ?? []
  )
    .filter(
      (record) => record.cropId === cropId && record.yearIndex === yearIndex,
    )
    .reduce((total, record) => total + record.soldBunches, 0);
  return {
    cropId,
    yearIndex,
    demandCapBunches,
    settledBunches,
    headroomBunches: Math.max(0, demandCapBunches - settledBunches),
  };
}

export function settleFloristDemand(
  state: FarmState,
  cropId: FlowerCropId | string,
  requestedBunches: number,
  yearIndex: number = state.clock.yearIndex,
): FloristSettlementResult {
  const headroom = flowerDemandHeadroom(state, cropId, yearIndex);
  const data = (
    patch: Partial<FloristSettlementData>,
  ): FloristSettlementData => ({
    cropId,
    yearIndex,
    requestedBunches,
    soldBunches: 0,
    culledBunches: 0,
    revenueCents: 0,
    demandCapBunches: headroom?.demandCapBunches ?? 0,
    settledBunches: headroom?.settledBunches ?? 0,
    headroomBunches: headroom?.headroomBunches ?? 0,
    ...patch,
  });
  const fail = (
    code: Exclude<FloristSettlementCode, 'OK'>,
    patch: Partial<FloristSettlementData> = {},
  ): FloristSettlementResult => ({ ok: false, code, state, data: data(patch) });
  if (headroom === null) return fail('UNKNOWN_ID');
  const onceKey = `${yearIndex}:${headroom.cropId}:${state.clock.day}`;
  const settlements = state.extendedSystems?.flowerDemand?.settlements ?? [];
  if (settlements.some((record) => record.key === onceKey)) {
    return fail('ALREADY_SETTLED');
  }
  if (
    !Number.isFinite(requestedBunches) ||
    requestedBunches <= 0 ||
    Math.floor(requestedBunches) !== requestedBunches
  ) {
    return fail('VALIDATION_ERROR');
  }
  if (requestedBunches > headroom.headroomBunches) {
    return fail('CAPACITY_EXCEEDED');
  }
  const flowerLots = state.inventory.filter(
    (lot) =>
      lot.productId === headroom.cropId &&
      lot.unit === FLOWER_SALE_UNIT &&
      isFlowerLot(lot) &&
      lot.quantity > 0,
  );
  if (flowerLots.length === 0) return fail('NO_INVENTORY');
  // Sale-grade resolution: the persisted lot grade (decayed by Night passes)
  // is authoritative; a lot stamped to a failed cooler settles at cull.
  // Holding time has no separate proration — the persisted grade already
  // carries vase-life decay, and florist settlement is same-day (instant-sale
  // design), so the grade is the whole holding-time seam consumed here.
  const effectiveSaleGrade = (
    lot: (typeof flowerLots)[number],
  ): FlowerGrade =>
    flowerLotHoldingFailed(state, lot) ? 'cull' : persistedFlowerSaleGrade(lot);
  const isSaleable = (lot: (typeof flowerLots)[number]): boolean =>
    effectiveSaleGrade(lot) !== 'cull';
  const saleableLots = flowerLots.filter((lot) => isSaleable(lot));
  const onHandBunches = saleableLots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  // Quality-refusal gate: cull-only or failed-holding inventory settles
  // nothing here; the dedicated cull channel via `sell_direct` (or paid
  // disposal) clears it instead of minting florist revenue.
  if (onHandBunches <= 0) {
    return fail('QUALITY_REFUSED', { enablingTool: 'sell_direct' });
  }
  const soldBunches = Math.min(requestedBunches, onHandBunches);
  const unitPriceCents =
    state.market === undefined
      ? 0
      : marketPriceForLot(state.market, {
          productId: headroom.cropId,
          unit: FLOWER_SALE_UNIT,
        });
  // Persisted-grade settlement: each taken bunch prices through the engine's
  // graded quote, so a Night decay downgrade reaches cash. The booked lot
  // value is only a cost basis and can never exceed the grade-adjusted quote.
  let remaining = soldBunches;
  let revenueCents = 0;
  const takePrices: { readonly lotId: string; readonly take: number }[] = [];
  for (const lot of saleableLots) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, lot.quantity);
    if (take <= 0) continue;
    const bookValueCents =
      Number.isFinite(lot.valueCents) && lot.valueCents > 0
        ? Math.max(1, Math.round((lot.valueCents / lot.quantity) * take))
        : Math.max(0, Math.round(take * unitPriceCents));
    const pricing = settledLotPriceCents({
      quantity: take,
      valueCents: bookValueCents,
      grade: effectiveSaleGrade(lot),
      marketPriceCentsPerUnit: unitPriceCents,
      ...lotQualityPricingInputs(
        lot,
        hasOpenBuyerContract(state.market?.contracts, lot.productId),
      ),
    });
    if (pricing.refusal !== undefined) continue;
    remaining -= take;
    revenueCents += pricing.priceCentsPerUnit * take;
    takePrices.push({ lotId: lot.id, take });
  }
  const settledBunchCount = takePrices.reduce(
    (total, entry) => total + entry.take,
    0,
  );
  let culledBunches = 0;
  const takenByLot = new Map(takePrices.map((entry) => [entry.lotId, entry.take] as const));
  const inventory = state.inventory.flatMap((lot) => {
    if (!flowerLots.includes(lot)) return [lot];
    if (!isSaleable(lot)) return [lot];
    const taken = takenByLot.get(lot.id) ?? 0;
    if (taken <= 0) return [lot];
    const leftover = lot.quantity - taken;
    if (leftover <= 1e-9) return [];
    culledBunches += leftover;
    return [
      {
        ...lot,
        quantity: leftover,
        grade: 'cull',
        storageQuality: {
          ...lot.storageQuality,
          flowerQuality: {
            ...(lot.storageQuality?.flowerQuality ?? {
              grade: 'florist_c',
              turgorPct: 0,
              stemLengthCm: 0,
              bloomCount: 0,
              damagePct: 100,
              initialVaseLifeDays: 0,
              remainingVaseLifeDays: 0,
            }),
            grade: 'cull' as const,
          },
        },
      },
    ];
  });
  const ledger =
    revenueCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Florist sale ${yearIndex}/${state.clock.day}: ${headroom.cropId}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: revenueCents,
            },
            {
              accountId: 'crop_sales',
              direction: 'credit',
              amountCents: revenueCents,
            },
          ],
        )
      : state.ledger;
  const next: FarmState = {
    ...state,
    inventory,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      flowerDemand: {
        settlements: [
          ...settlements,
          {
            key: onceKey,
            cropId: headroom.cropId,
            yearIndex,
            day: state.clock.day,
            soldBunches: settledBunchCount,
            culledBunches: Math.round(culledBunches),
            revenueCents,
          },
        ],
      },
    },
  };
  return {
    ok: true,
    code: 'OK',
    state: next,
    data: data({
      soldBunches: settledBunchCount,
      culledBunches: Math.round(culledBunches),
      revenueCents,
      headroomBunches: headroom.headroomBunches - settledBunchCount,
    }),
  };
}

/**
 * Destroys refused flower bunches at a paid per-bunch cost. Purpose: the
 * single paid disposal authority behind the florist quality-refusal gate, so
 * donation, processing, and forced-sale callers share one cost that mints no
 * revenue and books no sale. Posts to `losses` and removes the disposed
 * bunches; only ornamental bunch lots are accepted.
 */
export function disposeFlowerLot(
  state: FarmState,
  lotId: string,
  bunches?: number,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly lotId: string;
        readonly cropId: string;
        readonly disposedBunches: number;
        readonly grade: string;
        readonly costCents: number;
      };
    }
  | { readonly ok: false; readonly code: string } {
  const lot = state.inventory.find((item) => item.id === lotId);
  if (lot === undefined) return { ok: false, code: 'NO_SUCH_LOT' };
  if (!isFlowerLot(lot) || lot.unit !== FLOWER_SALE_UNIT) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const disposeQty = bunches ?? lot.quantity;
  if (
    !Number.isFinite(disposeQty) ||
    disposeQty <= 0 ||
    disposeQty - lot.quantity > 1e-9
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const costCents = Math.max(
    1,
    Math.round(disposeQty * FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH),
  );
  if (!Number.isSafeInteger(costCents)) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Flower disposal: ${lot.productId} (${lot.id})`,
    [
      { accountId: 'losses', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      inventory: consumeInventoryQuantity(state.inventory, lot.id, disposeQty),
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      lotId: lot.id,
      cropId: lot.productId,
      disposedBunches: disposeQty,
      grade: persistedFlowerSaleGrade(lot),
      costCents,
    },
  };
}

/**
 * Replay-stable rollover snapshot for one crop year. Purpose: the rollover
 * caller pins these counters, cull totals, and settlement keys so a season
 * boundary can assert counters, cull, and settlement keys survive replay.
 * Owner: flower-enterprise. Sync: keys keep the persisted
 * `${yearIndex}:${cropId}:${day}` shape; only persisted settlements feed it.
 */
export interface FlowerDemandRolloverSnapshot {
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  readonly settlementCount: number;
  readonly settlementKeys: readonly string[];
  readonly culledBunches: number;
}

export function flowerDemandRolloverSnapshot(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): readonly FlowerDemandRolloverSnapshot[] {
  return FLOWER_CROP_IDS.map((cropId) => {
    const headroom = flowerDemandHeadroom(state, cropId, yearIndex);
    const records = (
      state.extendedSystems?.flowerDemand?.settlements ?? []
    ).filter(
      (record) => record.cropId === cropId && record.yearIndex === yearIndex,
    );
    return {
      cropId,
      yearIndex,
      demandCapBunches: headroom?.demandCapBunches ?? 0,
      settledBunches: headroom?.settledBunches ?? 0,
      headroomBunches: headroom?.headroomBunches ?? 0,
      settlementCount: records.length,
      settlementKeys: records.map((record) => record.key).sort(),
      culledBunches: records.reduce(
        (total, record) => total + record.culledBunches,
        0,
      ),
    };
  });
}

export function flowerEnterpriseBudget(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
): FlowerEnterpriseBudget | null {
  if (!isFlowerCropId(cropId)) return null;
  const lots = state.inventory.filter(
    (lot) =>
      lot.productId === cropId &&
      lot.unit === FLOWER_SALE_UNIT &&
      isFlowerLot(lot),
  );
  const bunchesOnHand = lots.reduce(
    (total, lot) => total + Math.max(0, lot.quantity),
    0,
  );
  const cullBunches = lots.reduce(
    (total, lot) =>
      total +
      ((lot.grade ?? lot.storageQuality?.flowerQuality?.grade) === 'cull'
        ? Math.max(0, lot.quantity)
        : 0),
    0,
  );
  const labourCents = (
    state.extendedSystems?.flowerCutLabour?.postings ?? []
  ).reduce(
    (total, posting) =>
      total +
      (posting.cropId === cropId && posting.yearIndex === yearIndex
        ? posting.payCents
        : 0),
    0,
  );
  const labourPostings = (
    state.extendedSystems?.flowerCutLabour?.postings ?? []
  ).filter(
    (posting) => posting.cropId === cropId && posting.yearIndex === yearIndex,
  );
  const fieldCuts = state.fields.filter(
    (field) =>
      field.cropStand?.cropId === cropId &&
      field.cropStand.flowerCutting?.cycleStartYearIndex === yearIndex,
  ).length;
  const postedCuts = new Set(labourPostings.map((posting) => posting.cut)).size;
  const coolerCents = coolerCostCents(state);
  const revenueCents = cropRevenueCents(state, cropId);
  const costCents = labourCents + coolerCents;
  const headroom = flowerDemandHeadroom(state, cropId, yearIndex);
  return {
    cropId,
    yearIndex,
    revenueCents,
    labourCents,
    coolerCents,
    costCents,
    marginCents: revenueCents - costCents,
    cutCount: Math.max(fieldCuts, postedCuts),
    bunchesOnHand,
    cullBunches,
    cullSharePct:
      bunchesOnHand > 0
        ? Math.round((cullBunches / bunchesOnHand) * 1000) / 10
        : 0,
    demandCapBunches: headroom?.demandCapBunches ?? 0,
    settledBunches: headroom?.settledBunches ?? 0,
    headroomBunches: headroom?.headroomBunches ?? 0,
  };
}

export function flowerEnterpriseObservation(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): FlowerEnterpriseObservation {
  const byCrop: FlowerEnterpriseBudget[] = [];
  for (const cropId of FLOWER_CROP_IDS) {
    const budget = flowerEnterpriseBudget(state, cropId, yearIndex);
    if (budget !== null) byCrop.push(budget);
  }
  const revenueCents = byCrop.reduce(
    (total, budget) => total + budget.revenueCents,
    0,
  );
  const costCents =
    byCrop.reduce((total, budget) => total + budget.labourCents, 0) +
    (byCrop[0]?.coolerCents ?? 0);
  const bunchesOnHand = byCrop.reduce(
    (total, budget) => total + budget.bunchesOnHand,
    0,
  );
  const cullBunches = byCrop.reduce(
    (total, budget) => total + budget.cullBunches,
    0,
  );
  return {
    byCrop,
    revenueCents,
    costCents,
    marginCents: revenueCents - costCents,
    cullSharePct:
      bunchesOnHand > 0
        ? Math.round((cullBunches / bunchesOnHand) * 1000) / 10
        : 0,
    demandCapBunches: byCrop.reduce(
      (total, budget) => total + budget.demandCapBunches,
      0,
    ),
    settledBunches: byCrop.reduce(
      (total, budget) => total + budget.settledBunches,
      0,
    ),
    headroomBunches: byCrop.reduce(
      (total, budget) => total + budget.headroomBunches,
      0,
    ),
    enablingTools: ['manage_storage action=hold_flowers', 'sell_direct'],
  };
}
