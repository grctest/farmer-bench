import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import {
  FLOWER_CROP_IDS,
  FLOWER_GRADES,
  FLOWER_SALE_UNIT,
  type FlowerCropId,
  type FlowerGrade,
  isFlowerCropId,
  isFlowerLot,
} from './flower-contract.ts';
import { persistedFlowerSaleGrade } from './flower-quality.ts';
import { GRADE_DISCOUNTS } from './grade-discounts.ts';
import {
  flowerLotCoolingGate,
  flowerLotHoldingFailed,
} from './infrastructure-assets.ts';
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
import {
  cropYearDeadline,
  recordNightNotice,
} from './value-added-processing.ts';

// @lat: [[flowers#Ornamental flower enterprise#Cooler capacity and enterprise budget]]
// @lat: [[flowers#Ornamental flower enterprise#Markets and settlement]]
export const FLORIST_DEMAND_MIN_BUNCHES = 120;
export const FLORIST_DEMAND_MAX_BUNCHES = 480;

// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Frost, cooler, and lot settlement]]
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
): {
  readonly code: typeof FLOWER_BUNCH_ONLY_CODE;
  readonly reason: string;
  readonly path: string;
  readonly enablingTool: 'sell_direct';
  readonly lotId?: string;
} | null {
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
  | 'QUALITY_REFUSED'
  | 'COOLING_REQUIRED';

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

/**
 * One cost line of the flower enterprise stack with its provenance: every
 * displayed cent must name the engine record that produced it, so a UI can
 * open the ledger line instead of re-deriving a margin. `ledgerPostingIds` are
 * ids in `state.ledger.postings`; `labourPostingKeys` are persisted posting keys.
 */
export interface FlowerCostProvenance {
  readonly line: 'labour' | 'cooler' | 'packing' | 'cullLoss';
  readonly amountCents: number;
  readonly ledgerPostingIds: readonly string[];
  readonly labourPostingKeys: readonly string[];
}

export interface FlowerEnterpriseBudget {
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly revenueCents: number;
  readonly revenuePostingIds: readonly string[];
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly costStack: readonly FlowerCostProvenance[];
  readonly cutCount: number;
  /** Total budget cost divided by completed cuts, when any cut was recorded. */
  readonly costPerCutCents?: number;
  readonly bunchesOnHand: number;
  readonly cullBunches: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
}

/** One rung of the published florist grade ladder with its price haircut. */
export interface FlowerGradeLadderRow {
  readonly grade: FlowerGrade;
  /** Share of the reference price docked at this grade, in percent. */
  readonly haircutPct: number;
}

export interface FlowerEnterpriseObservation {
  readonly byCrop: readonly FlowerEnterpriseBudget[];
  /**
   * The canonical A/B/C/cull ladder with each rung's haircut. The settled
   * price of a lot also applies the market quote and its own quality, so this
   * is the ladder only - never a per-grade price.
   */
  readonly gradeLadder: readonly FlowerGradeLadderRow[];
  readonly revenueCents: number;
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  /** Aggregate budget cost divided by completed cuts, when any cut exists. */
  readonly costPerCutCents?: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  readonly enablingTools: readonly string[];
}

function salePostings(
  state: FarmState,
  cropId: FlowerCropId,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter(
    (posting) =>
      posting.memo.endsWith(`: ${cropId}`) &&
      posting.entries.some(
        (entry) =>
          entry.accountId === 'crop_sales' && entry.direction === 'credit',
      ),
  );
}

function cropRevenueCents(state: FarmState, cropId: FlowerCropId): number {
  return salePostings(state, cropId).reduce(
    (total, posting) =>
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'crop_sales' && entry.direction === 'credit'
            ? entry.amountCents
            : 0),
        0,
      ),
    0,
  );
}

function coolerPostings(
  state: FarmState,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter(
    (posting) =>
      posting.memo.startsWith('Build flower cooler') ||
      posting.memo.startsWith(FLOWER_COOLER_OPERATING_MEMO_PREFIX),
  );
}

function coolerPostingCostCents(
  posting: FarmState['ledger']['postings'][number],
): number {
  return posting.entries.reduce(
    (sum, entry) =>
      sum +
      (entry.accountId === 'cash' && entry.direction === 'credit'
        ? entry.amountCents
        : 0),
    0,
  );
}

function coolerCostCents(state: FarmState): number {
  return coolerPostings(state).reduce(
    (total, posting) => total + coolerPostingCostCents(posting),
    0,
  );
}

/**
 * Splits one integer cent pool across weighted buckets without losing a cent.
 * Purpose: shared cooler cost has no per-crop identity, so the projection must
 * allocate it deterministically and still have rows sum to the posted pool.
 * Owner: flower-enterprise. Sync: floors first, remainder to the largest
 * fractional parts (ties by bucket order), so the result is replay-stable.
 */
function allocateCents(
  totalCents: number,
  weights: readonly number[],
): readonly number[] {
  if (weights.length === 0) return [];
  if (!Number.isFinite(totalCents) || totalCents <= 0) {
    return weights.map(() => 0);
  }
  const safeWeights = weights.map((weight) =>
    Number.isFinite(weight) && weight > 0 ? weight : 0,
  );
  const weightSum = safeWeights.reduce((sum, weight) => sum + weight, 0);
  const effective = weightSum > 0 ? safeWeights : safeWeights.map(() => 1);
  const effectiveSum = effective.reduce((sum, weight) => sum + weight, 0);
  const exact = effective.map((weight) => (totalCents * weight) / effectiveSum);
  const shares = exact.map((value) => Math.floor(value));
  let remainder = totalCents - shares.reduce((sum, share) => sum + share, 0);
  const byRemainder = exact
    .map((value, index) => ({ fraction: value - Math.floor(value), index }))
    .sort(
      (left, right) =>
        right.fraction - left.fraction || left.index - right.index,
    );
  for (const { index } of byRemainder) {
    if (remainder <= 0) break;
    shares[index] = (shares[index] ?? 0) + 1;
    remainder -= 1;
  }
  return shares;
}

/**
 * Per-crop activity weight used only to split the shared cooler pool.
 * Purpose: a crop holding or settling more bunches carries more cooler cost.
 * Owner: flower-enterprise. Sync: when no crop has activity the whole pool
 * stays on the first catalog crop, matching the pre-split total.
 */
function flowerActivityWeights(
  state: FarmState,
  yearIndex: number,
): Readonly<Record<FlowerCropId, number>> {
  const weights = {} as Record<FlowerCropId, number>;
  for (const cropId of FLOWER_CROP_IDS) {
    const bunchesOnHand = state.inventory.reduce(
      (total, lot) =>
        total +
        (lot.productId === cropId &&
        lot.unit === FLOWER_SALE_UNIT &&
        isFlowerLot(lot)
          ? Math.max(0, lot.quantity)
          : 0),
      0,
    );
    const settledBunches =
      flowerDemandHeadroom(state, cropId, yearIndex)?.settledBunches ?? 0;
    weights[cropId] = bunchesOnHand + settledBunches;
  }
  return weights;
}

function flowerCoolerAllocation(
  state: FarmState,
  yearIndex: number,
): Readonly<Record<FlowerCropId, number>> {
  const pool = coolerCostCents(state);
  const weights = flowerActivityWeights(state, yearIndex);
  const hasActivity = FLOWER_CROP_IDS.some((cropId) => weights[cropId] > 0);
  const shares = allocateCents(
    pool,
    FLOWER_CROP_IDS.map((cropId) =>
      hasActivity ? weights[cropId] : cropId === FLOWER_CROP_IDS[0] ? 1 : 0,
    ),
  );
  const allocation = {} as Record<FlowerCropId, number>;
  FLOWER_CROP_IDS.forEach((cropId, index) => {
    allocation[cropId] = shares[index] ?? 0;
  });
  return allocation;
}

function packingPostings(
  state: FarmState,
  batchId: string,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter((posting) =>
    posting.memo.includes(`[${batchId}]`),
  );
}

function cullLossPostings(
  state: FarmState,
  cropId: FlowerCropId,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter((posting) =>
    posting.memo.startsWith(`Flower disposal: ${cropId} (`),
  );
}

function cullLossCents(
  postings: readonly FarmState['ledger']['postings'][number][],
): number {
  return postings.reduce(
    (total, posting) =>
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'losses' && entry.direction === 'debit'
            ? entry.amountCents
            : 0),
        0,
      ),
    0,
  );
}

function labourLedgerPostings(
  state: FarmState,
  cropId: FlowerCropId,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter(
    (posting) =>
      posting.memo.startsWith('Flower cut labour (') &&
      (posting.memo.endsWith(` ${cropId}`) ||
        (() => {
          const orderId = posting.memo.slice(
            'Flower cut labour ('.length,
            posting.memo.lastIndexOf(')'),
          );
          const order = state.workOrders.find((entry) => entry.id === orderId);
          const effect = order?.effectData;
          return (
            effect !== undefined &&
            'cropId' in effect &&
            effect.cropId === cropId
          );
        })()),
  );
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
  // is authoritative; a lot stamped to a failed cooler settles at cull. No
  // separate holding-time proration: the grade already carries vase-life
  // decay and florist settlement is same-day.
  const effectiveSaleGrade = (lot: (typeof flowerLots)[number]): FlowerGrade =>
    flowerLotHoldingFailed(state, lot) ? 'cull' : persistedFlowerSaleGrade(lot);
  const isHeldInCooler = (lot: (typeof flowerLots)[number]): boolean =>
    flowerLotCoolingGate(state, lot).ok;
  if (!flowerLots.some((lot) => isHeldInCooler(lot))) {
    return fail('COOLING_REQUIRED', {
      enablingTool: 'manage_storage action=hold_flowers',
    });
  }
  const isSaleable = (lot: (typeof flowerLots)[number]): boolean =>
    isHeldInCooler(lot) && effectiveSaleGrade(lot) !== 'cull';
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
  const takenByLot = new Map(
    takePrices.map((entry) => [entry.lotId, entry.take] as const),
  );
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

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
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
      // The sale grade (worst label, snapshot decay included) is the one the
      // outlet will pay, so the budget must not read an optimistic label.
      (persistedFlowerSaleGrade(lot) === 'cull' ? Math.max(0, lot.quantity) : 0),
    0,
  );
  const labourPostings = (
    state.extendedSystems?.flowerCutLabour?.postings ?? []
  ).filter(
    (posting) => posting.cropId === cropId && posting.yearIndex === yearIndex,
  );
  const labourPostingKeys = labourPostings.map((posting) => posting.key);
  const labourPostingCents = labourPostings.reduce(
    (total, posting) => total + posting.payCents,
    0,
  );
  const labourLedger = labourLedgerPostings(state, cropId);
  const labourLedgerCents = labourLedger.reduce(
    (total, posting) =>
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'labor' && entry.direction === 'debit'
            ? entry.amountCents
            : 0),
        0,
      ),
    0,
  );
  const labourCents = labourPostingCents + labourLedgerCents;
  const fieldCuts = state.fields.filter(
    (field) =>
      field.cropStand?.cropId === cropId &&
      field.cropStand.flowerCutting?.cycleStartYearIndex === yearIndex,
  ).length;
  const postedCuts = new Set(labourPostings.map((posting) => posting.cut)).size;
  const coolerCents = flowerCoolerAllocation(state, yearIndex)[cropId];
  const coolerPostingIds = coolerPostings(state).map((posting) => posting.id);
  const salePostingIds = salePostings(state, cropId).map(
    (posting) => posting.id,
  );
  const revenueCents = cropRevenueCents(state, cropId);
  const packingBatches = (
    state.extendedSystems?.valueAdded?.batches ?? []
  ).filter(
    (batch) =>
      batch.sourceProductId === cropId &&
      batch.producedYearIndex === yearIndex &&
      (batch.packagingState?.costCents ?? 0) > 0,
  );
  const packingCents = packingBatches.reduce(
    (total, batch) => total + (batch.packagingState?.costCents ?? 0),
    0,
  );
  const packingPostingIds = packingBatches.flatMap((batch) =>
    packingPostings(state, batch.id).map((posting) => posting.id),
  );
  const cullPostings = cullLossPostings(state, cropId);
  const cullLossCentsTotal = cullLossCents(cullPostings);
  const costStack: readonly FlowerCostProvenance[] = [
    {
      line: 'labour',
      amountCents: labourCents,
      ledgerPostingIds: labourLedger.map((posting) => posting.id),
      labourPostingKeys,
    },
    {
      line: 'cooler',
      amountCents: coolerCents,
      ledgerPostingIds: coolerPostingIds,
      labourPostingKeys: [],
    },
    {
      line: 'packing',
      amountCents: packingCents,
      ledgerPostingIds: [...new Set(packingPostingIds)],
      labourPostingKeys: [],
    },
    {
      line: 'cullLoss',
      amountCents: cullLossCentsTotal,
      ledgerPostingIds: cullPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
  ];
  const costCents = costStack.reduce(
    (total, line) => total + line.amountCents,
    0,
  );
  const headroom = flowerDemandHeadroom(state, cropId, yearIndex);
  const cutCount = Math.max(fieldCuts, postedCuts);
  return {
    cropId,
    yearIndex,
    revenueCents,
    revenuePostingIds: salePostingIds,
    labourCents,
    coolerCents,
    packingCents,
    cullLossCents: cullLossCentsTotal,
    costCents,
    marginCents: revenueCents - costCents,
    costStack,
    cutCount,
    ...(cutCount > 0 ? { costPerCutCents: Math.round(costCents / cutCount) } : {}),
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
  const total = (pick: (budget: FlowerEnterpriseBudget) => number): number =>
    byCrop.reduce((sum, budget) => sum + pick(budget), 0);
  const revenueCents = total((budget) => budget.revenueCents);
  const labourCents = total((budget) => budget.labourCents);
  const coolerCents = total((budget) => budget.coolerCents);
  const packingCents = total((budget) => budget.packingCents);
  const cullLossCentsTotal = total((budget) => budget.cullLossCents);
  const costCents = total((budget) => budget.costCents);
  const bunchesOnHand = total((budget) => budget.bunchesOnHand);
  const cullBunches = total((budget) => budget.cullBunches);
  const totalCuts = total((budget) => budget.cutCount);
  return {
    byCrop,
    gradeLadder: FLOWER_GRADES.map((grade) => ({
      grade,
      haircutPct: Math.round((GRADE_DISCOUNTS[grade] ?? 0) * 1000) / 10,
    })),
    revenueCents,
    labourCents,
    coolerCents,
    packingCents,
    cullLossCents: cullLossCentsTotal,
    costCents,
    marginCents: revenueCents - costCents,
    ...(totalCuts > 0
      ? { costPerCutCents: Math.round(costCents / totalCuts) }
      : {}),
    cullSharePct:
      bunchesOnHand > 0
        ? Math.round((cullBunches / bunchesOnHand) * 1000) / 10
        : 0,
    demandCapBunches: total((budget) => budget.demandCapBunches),
    settledBunches: total((budget) => budget.settledBunches),
    headroomBunches: total((budget) => budget.headroomBunches),
    enablingTools: ['manage_storage action=hold_flowers', 'sell_direct'],
  };
}

// @lat: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]]
/** Days before a flower lot's vase life ends when a Night notice is raised. */
export const FLOWER_EXPIRY_WARNING_DAYS = 2;

/**
 * Night delivery for the flower enterprise: expiry deadlines and settlements
 * reach the Inbox and deadline wall. Every notice id is the event key
 * (`lot.id` or persisted settlement key), so replaying the same Night updates
 * instead of duplicating. Nothing here settles or prices a sale.
 */
export function advanceFlowerEnterpriseNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const now = clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day;
  let next = state;
  for (const lot of state.inventory) {
    if (!isFlowerLot(lot) || lot.unit !== FLOWER_SALE_UNIT) continue;
    const quality = lot.storageQuality?.flowerQuality;
    const storedYearIndex = lot.storageQuality?.storedYearIndex;
    const storedDay = lot.storageQuality?.storedDay;
    if (
      quality === undefined ||
      storedYearIndex === undefined ||
      storedDay === undefined
    ) {
      continue;
    }
    const storedOrdinal = storedYearIndex * DAYS_PER_CROP_YEAR + storedDay;
    if (now < storedOrdinal) continue;
    // Remaining vase life is already decayed to the current Night, so the
    // deadline is today plus what is left, not the entry day plus what is left.
    const expiryOrdinal =
      now + Math.max(0, Math.ceil(quality.remainingVaseLifeDays));
    const daysToExpiry = expiryOrdinal - now;
    const cull = quality.grade === 'cull';
    if (!cull && daysToExpiry > FLOWER_EXPIRY_WARNING_DAYS) continue;
    next = recordNightNotice(next, clock, {
      id: `NOTICE-FLOWER-EXPIRY-${lot.id}`,
      code:
        cull || daysToExpiry <= 0 ? 'FLOWER_EXPIRED' : 'FLOWER_EXPIRY_DEADLINE',
      message: `Flower lot ${lot.id} (${lot.productId}) ${
        cull || daysToExpiry <= 0
          ? 'is at the end of its vase life'
          : `expires in ${daysToExpiry} day(s)`
      }; grade ${quality.grade}; sell with sell_direct or hold with manage_storage`,
      ...cropYearDeadline(expiryOrdinal),
      enablingTool: 'sell_direct',
    });
  }
  for (const settlement of state.extendedSystems?.flowerDemand?.settlements ??
    []) {
    if (
      settlement.yearIndex !== clock.yearIndex ||
      settlement.day !== clock.day
    ) {
      continue;
    }
    next = recordNightNotice(next, clock, {
      id: `NOTICE-FLOWER-SETTLEMENT-${settlement.key}`,
      code: 'FLOWER_SETTLEMENT',
      message: `Florist settlement ${settlement.cropId}: ${settlement.soldBunches} bunch(es) sold for ${settlement.revenueCents}c, ${settlement.culledBunches} culled`,
      enablingTool: 'settle_florist_demand',
    });
  }
  return next;
}
