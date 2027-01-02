import marketsCatalog from '../catalog/data/markets/markets.json' with {
  type: 'json',
};
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { uniform } from '../core/rng.ts';
import { getBuyerStanding, recordBuyerSale } from './buyer-standing.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import {
  clampStanding,
  consumeDeliveryBookings,
  directLabourCostCents,
  directSaleDeliveryOutcome,
  directSalePriceCents,
  directSalesCounterKey,
  directStandingDelta,
} from './direct-channels.ts';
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
import { lienSaleStatusForLot } from './lender.ts';
import { lotFoodSafetyBlock } from './livestock-sale-gate.ts';
import {
  bushelOnlyLotBlock,
  hasOpenBuyerContract,
  lotQualityPricingInputs,
  settledLotPriceCents,
} from './market-sale-paths.ts';
import { marketPriceForLot } from './markets.ts';
import { POSTHARVEST_LINES } from './postharvest.ts';
import type { FarmState } from './state/types.ts';
import {
  consumeInventoryQuantity,
  storagePestBuyerGate,
} from './storage-logistics.ts';
import { isTransplantCrop, TRANSPLANT_CROPS } from './transplants.ts';
import {
  cropYearDeadline,
  gradedLotSaleGate,
  isGradedLotId,
  recordNightNotice,
} from './value-added-processing.ts';

// @lat: [[flowers#Ornamental flower enterprise#Cooler capacity and enterprise budget]]
// @lat: [[flowers#Ornamental flower enterprise#Markets and settlement]]
export const FLORIST_DEMAND_MIN_BUNCHES = 120;
export const FLORIST_DEMAND_MAX_BUNCHES = 480;

/**
 * Per-acre share of the published florist direct-channel daily capacity that
 * the named standing-order path may absorb. Purpose: the demand cap scales
 * with the acreage actually growing the crop, so a 1-acre stand is not capped
 * at the old farm-wide 480-bunch band, and the florist path shares one
 * demand authority with `sell_direct`. Owner: engine/flower-enterprise.ts.
 * Sync: the resulting cap is always bounded by the channel's own daily
 * capacity from the markets catalog.
 */
export const FLORIST_DEMAND_MIN_SHARE_PER_ACRE = 0.5;
export const FLORIST_DEMAND_MAX_SHARE_PER_ACRE = 1;

/** The single direct florist buyer channel every flower sale settles through. */
export const FLORIST_DIRECT_CHANNEL_ID = 'florist_direct';

interface FloristDirectChannelTerms {
  readonly name: string;
  readonly pricePremiumPct: number;
  readonly dailyCapacityUnits: number;
  readonly labourMinutesPerUnit: number;
}

/**
 * Resolves the published florist direct-channel terms from the catalog so the
 * annual-demand settlement and `sell_direct` share one premium, daily cap and
 * labour table instead of a forked flat-price path.
 */
export function floristDirectChannelTerms(): FloristDirectChannelTerms {
  const channels = (
    marketsCatalog as {
      readonly channels?: readonly {
        readonly id: string;
        readonly name?: string;
        readonly price_premium_pct?: number;
        readonly daily_capacity_units?: number;
        readonly labour_minutes_per_unit?: number;
      }[];
    }
  ).channels;
  const channel = channels?.find(
    (candidate) => candidate.id === FLORIST_DIRECT_CHANNEL_ID,
  );
  return {
    name: channel?.name ?? 'Direct florist buyer',
    pricePremiumPct: channel?.price_premium_pct ?? 0,
    dailyCapacityUnits: channel?.daily_capacity_units ?? 0,
    labourMinutesPerUnit: channel?.labour_minutes_per_unit ?? 0,
  };
}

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
  readonly day: number;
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
  | 'COOLING_REQUIRED'
  | 'INSUFFICIENT_FUNDS'
  | 'SALE_REQUIRES_LIEN_RELEASE'
  | 'UNPRICED_CROP'
  | 'EXPIRED_PRODUCT'
  | 'WITHDRAWAL_ACTIVE'
  | 'LOT_QUARANTINED'
  | 'FEED_SAFETY_HOLD';

export interface FloristSettlementData {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly requestedBunches: number;
  readonly soldBunches: number;
  readonly culledBunches: number;
  readonly revenueCents: number;
  readonly labourCents?: number;
  readonly priceCentsPerUnit?: number;
  readonly standing?: number;
  readonly nextStanding?: number;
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
  readonly line:
    | 'labour'
    | 'cooler'
    | 'packing'
    | 'cullLoss'
    | 'transplants'
    | 'protected'
    | 'irrigation'
    | 'pollination'
    | 'postharvest'
    | 'cutter'
    | 'seed'
    | 'fertilizer'
    | 'lime'
    | 'cropProtection'
    | 'machinery';
  readonly amountCents: number;
  readonly ledgerPostingIds: readonly string[];
  readonly labourPostingKeys: readonly string[];
}

/** One cut row of the flower enterprise margin: bunches, revenue and cost. */
export interface FlowerCutBudgetRow {
  readonly cut: number;
  readonly bunches: number;
  readonly revenueCents: number;
  readonly costCents: number;
}

export interface FlowerEnterpriseBudget {
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly revenueCents: number;
  readonly revenuePostingIds: readonly string[];
  /** Realised grading value premium (other_income credit), cents. */
  readonly gradingValueCents: number;
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly transplantCents: number;
  readonly protectedCents: number;
  readonly irrigationCents: number;
  readonly pollinationCents: number;
  readonly postharvestCents: number;
  readonly cutterCents: number;
  readonly seedCents: number;
  readonly fertilizerCents: number;
  readonly limeCents: number;
  readonly cropProtectionCents: number;
  readonly machineryCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly costStack: readonly FlowerCostProvenance[];
  /** Per-cut revenue and cost rows; sums reconcile to the crop totals. */
  readonly cuts: readonly FlowerCutBudgetRow[];
  readonly cutCount: number;
  /** Total budget cost divided by completed cuts, when any cut was recorded. */
  readonly costPerCutCents?: number;
  /** Labour cost per bunch, from the persisted cut postings' bunch counts. */
  readonly costPerBunchCents?: number;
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

/** Aggregate of the flower-cut labour postings for the observed crop year. */
export interface FlowerCutLabourSummary {
  readonly postings: number;
  readonly hours: number;
  readonly payCents: number;
  readonly heatExposed: number;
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
  /** Realised grading value premium across crops, cents. */
  readonly gradingValueCents: number;
  readonly labourCents: number;
  /** Per-cut crew applications booked this crop year, from the postings seam. */
  readonly flowerCutLabour: FlowerCutLabourSummary;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly transplantCents: number;
  readonly protectedCents: number;
  readonly irrigationCents: number;
  readonly pollinationCents: number;
  readonly postharvestCents: number;
  readonly cutterCents: number;
  readonly seedCents: number;
  readonly fertilizerCents: number;
  readonly limeCents: number;
  readonly cropProtectionCents: number;
  readonly machineryCents: number;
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
  yearIndex: number,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter(
    (posting) =>
      clockAtTick(posting.tick).yearIndex === yearIndex &&
      posting.memo.endsWith(`: ${cropId}`) &&
      posting.entries.some(
        (entry) =>
          entry.accountId === 'crop_sales' && entry.direction === 'credit',
      ),
  );
}

function cropRevenueCents(
  state: FarmState,
  cropId: FlowerCropId,
  yearIndex: number,
): number {
  return salePostings(state, cropId, yearIndex).reduce(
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

/**
 * Operating (not capital) flower-cooler postings for one crop-year. Purpose:
 * the cooler build is a NAV asset, so including its 400,000c cash debit in the
 * enterprise operating cost would double-count the same money. Owner:
 * flower-enterprise. Sync: only the year's operating memos are attributed.
 */
function coolerPostings(
  state: FarmState,
  yearIndex: number,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter(
    (posting) =>
      clockAtTick(posting.tick).yearIndex === yearIndex &&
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

function coolerCostCents(state: FarmState, yearIndex: number): number {
  return coolerPostings(state, yearIndex).reduce(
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
  const pool = coolerCostCents(state, yearIndex);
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
  // Only the batch's own processing cost posting names the packaging charge;
  // a later grade-haircut posting carries the same batch tag but no packaging.
  return state.ledger.postings.filter(
    (posting) =>
      posting.memo.startsWith('Value-added processing:') &&
      posting.memo.includes(`[${batchId}]`),
  );
}

function cullLossPostings(
  state: FarmState,
  cropId: FlowerCropId,
  yearIndex: number,
): readonly FarmState['ledger']['postings'][number][] {
  return state.ledger.postings.filter(
    (posting) =>
      clockAtTick(posting.tick).yearIndex === yearIndex &&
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
  return state.ledger.postings.filter((posting) => {
    // Direct-market bunching labour is posted by `sell_direct` with the crop
    // suffix so the flower budget sees the same cost the cash ledger debited.
    if (
      posting.memo.startsWith('Direct-market labour:') &&
      posting.memo.endsWith(` (${cropId})`)
    ) {
      return true;
    }
    return (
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
        })())
    );
  });
}

export function floristDemandCapBunches(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
  day: number = state.clock.day,
): number {
  if (!isFlowerCropId(cropId)) return 0;
  const draw = uniform(
    flowerDemandSeed(state),
    'marketing',
    yearIndex,
    `florist-demand:${cropId}:${day}`,
    0,
  );
  const channel = floristDirectChannelTerms();
  const share =
    FLORIST_DEMAND_MIN_SHARE_PER_ACRE +
    draw *
      (FLORIST_DEMAND_MAX_SHARE_PER_ACRE - FLORIST_DEMAND_MIN_SHARE_PER_ACRE);
  // A stand that is already cut still has inventory to clear, so the demand
  // band never drops below one acre's worth.
  const acres = Math.max(1, flowerProducingAcres(state, cropId));
  const bandBunches = Math.round(
    Math.max(FLORIST_DEMAND_MIN_BUNCHES, channel.dailyCapacityUnits * share) *
      acres,
  );
  return Math.max(
    1,
    channel.dailyCapacityUnits > 0
      ? Math.min(channel.dailyCapacityUnits, bandBunches)
      : bandBunches,
  );
}

/**
 * Acreage currently growing one flower crop, whole-field stands and zoned
 * stands alike. Purpose: the florist standing-order demand band scales with
 * the acreage that actually produces the bunches. Owner:
 * engine/flower-enterprise.ts.
 */
export function flowerProducingAcres(
  state: FarmState,
  cropId: FlowerCropId | string,
): number {
  return state.fields.reduce((total, field) => {
    if (field.cropStand?.cropId === cropId) {
      return total + Math.max(0, field.acres ?? 0);
    }
    const zoneAcres = (field.zones ?? [])
      .filter((zone) => zone.cropStand?.cropId === cropId)
      .reduce((sum, zone) => sum + Math.max(0, zone.acres ?? 0), 0);
    return total + zoneAcres;
  }, 0);
}

export function flowerDemandHeadroom(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
  day: number = state.clock.day,
): FlowerDemandHeadroom | null {
  if (!isFlowerCropId(cropId)) return null;
  const demandCapBunches = floristDemandCapBunches(
    state,
    cropId,
    yearIndex,
    day,
  );
  const settledBunches = (
    state.extendedSystems?.flowerDemand?.settlements ?? []
  )
    .filter(
      (record) =>
        record.cropId === cropId &&
        record.yearIndex === yearIndex &&
        record.day === day,
    )
    .reduce((total, record) => total + record.soldBunches, 0);
  return {
    cropId,
    yearIndex,
    day,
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
  // Same channel daily cap `sell_direct` enforces: the daily demand headroom
  // must not let a second path bypass the 2,400-bunch/day channel ceiling.
  const channel = floristDirectChannelTerms();
  const priorSalePaths = state.extendedSystems?.marketSalePaths;
  const sameSaleDay =
    priorSalePaths?.directSalesDay === state.clock.day &&
    priorSalePaths?.directSalesYearIndex === state.clock.yearIndex;
  const priorDirectSales = sameSaleDay
    ? (priorSalePaths?.directSales ?? {})
    : {};
  const channelSoldToday = Object.entries(priorDirectSales)
    .filter(([entryKey]) =>
      entryKey.startsWith(`${FLORIST_DIRECT_CHANNEL_ID}:`),
    )
    .reduce(
      (total, [, value]) => total + (typeof value === 'number' ? value : 0),
      0,
    );
  if (channelSoldToday + requestedBunches > channel.dailyCapacityUnits) {
    return fail('CAPACITY_EXCEEDED', {
      enablingTool: 'advance_one_day',
    });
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
    isHeldInCooler(lot) &&
    effectiveSaleGrade(lot) !== 'cull' &&
    isGradedLotId(lot.id);
  const saleableLots = flowerLots.filter((lot) => isSaleable(lot));
  const onHandBunches = saleableLots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  // Quality-refusal gate: cull-only or failed-holding inventory settles
  // nothing here; the dedicated cull channel via `sell_direct` (or paid
  // disposal) clears it instead of minting florist revenue. A sound but
  // ungraded bunch is refused until the grading line has run.
  if (onHandBunches <= 0) {
    const ungradedHeld = flowerLots.some(
      (lot) =>
        isHeldInCooler(lot) &&
        effectiveSaleGrade(lot) !== 'cull' &&
        !isGradedLotId(lot.id),
    );
    return fail('QUALITY_REFUSED', {
      enablingTool: ungradedHeld ? 'process_harvest_lot' : 'sell_direct',
    });
  }
  const soldBunches = Math.min(requestedBunches, onHandBunches);
  // Shared outlet parity: the lots this settlement would actually take must
  // pass the same lien, graded-lot and food-safety gates `sell_direct` runs,
  // so a pledged or held bunch cannot reach cash through the florist path.
  const candidateLots: (typeof saleableLots)[number][] = [];
  let remainingCandidate = soldBunches;
  for (const lot of saleableLots) {
    if (remainingCandidate <= 0) break;
    candidateLots.push(lot);
    remainingCandidate -= lot.quantity;
  }
  for (const lot of candidateLots) {
    const lien = lienSaleStatusForLot(state, lot.id);
    if (lien.saleBlocked) {
      return fail('SALE_REQUIRES_LIEN_RELEASE', {
        ...(lien.enablingTool === undefined
          ? {}
          : { enablingTool: lien.enablingTool }),
      });
    }
    const gradedBlock = gradedLotSaleGate(state, lot, state.clock);
    if (gradedBlock !== null) {
      return fail(gradedBlock, {
        enablingTool:
          gradedBlock === 'WITHDRAWAL_ACTIVE'
            ? 'get_food_safety_status'
            : 'dispose_expired_finished_good',
      });
    }
    const hold = lotFoodSafetyBlock([lot]);
    if (hold !== null) {
      return fail(
        hold.code === 'LOT_QUARANTINED'
          ? 'LOT_QUARANTINED'
          : 'FEED_SAFETY_HOLD',
        {
          enablingTool: 'get_food_safety_status',
        },
      );
    }
    const pest = storagePestBuyerGate(state, lot.id);
    if (!pest.ok) {
      return fail('QUALITY_REFUSED', {
        enablingTool: pest.data.enablingTool,
      });
    }
  }
  const unitPriceCents =
    state.market === undefined
      ? 0
      : marketPriceForLot(state.market, {
          productId: headroom.cropId,
          unit: FLOWER_SALE_UNIT,
        });
  // An absent market quote is a refusal, never a 1c sale: the caller cannot
  // settle unpriced bunches and must wait for a market repricing.
  if (!(unitPriceCents > 0)) {
    return fail('UNPRICED_CROP', { enablingTool: 'get_market_channels' });
  }
  // Shared direct-channel quote: standing scales the catalog premium exactly
  // as `sell_direct` prices a bunch lot.
  const standingBefore = getBuyerStanding(
    state,
    FLORIST_DIRECT_CHANNEL_ID,
  ).score;
  const channelPriceCentsPerUnit = directSalePriceCents(
    unitPriceCents,
    channel.pricePremiumPct,
    standingBefore,
  );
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
        : Math.max(0, Math.round(take * channelPriceCentsPerUnit));
    const pricing = settledLotPriceCents({
      quantity: take,
      valueCents: bookValueCents,
      grade: effectiveSaleGrade(lot),
      marketPriceCentsPerUnit: channelPriceCentsPerUnit,
      // The channel premium is engine-derived; the booked lot value is a cost
      // basis and must not cap the advertised florist price.
      bookValueIsCostBasisOnly: true,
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
  // Nothing priced means nothing settled: refuse before the settlement row or
  // cash posting, so the same-day retry is not locked behind a once-key.
  if (takePrices.length === 0 || settledBunchCount <= 0) {
    return fail('QUALITY_REFUSED', { enablingTool: 'sell_direct' });
  }
  // Bunching labour is a real cash cost of the florist settlement, identical
  // to `sell_direct`, so the two flower sale paths cannot drift on margin.
  const labourCents =
    settledBunchCount > 0
      ? directLabourCostCents(channel.labourMinutesPerUnit, settledBunchCount)
      : 0;
  if (labourCents > state.finance.cashCents) {
    return fail('INSUFFICIENT_FUNDS', {
      enablingTool: 'borrow_operating_line',
      labourCents,
    });
  }
  const culledBunches = 0;
  const takenByLot = new Map(
    takePrices.map((entry) => [entry.lotId, entry.take] as const),
  );
  // Selling a subset of a lot never rewrites its grade: the leftover bunches
  // keep the grade they earned, and their book value scales by the fraction
  // retained so a 50-of-300 sale cannot leave 250 bunches at the pre-sale
  // value. Only decayed lots (persisted sale grade cull) or an explicit
  // disposal are culled, never a live premium lot just because demand ran out.
  const inventory = state.inventory.flatMap((lot) => {
    if (!flowerLots.includes(lot)) return [lot];
    if (!isSaleable(lot)) return [lot];
    const taken = takenByLot.get(lot.id) ?? 0;
    if (taken <= 0) return [lot];
    const leftover = lot.quantity - taken;
    if (leftover <= 1e-9) return [];
    const scaledValueCents = Math.max(
      0,
      Math.round(lot.valueCents * (leftover / lot.quantity)),
    );
    return [
      {
        ...lot,
        quantity: leftover,
        valueCents: scaledValueCents,
      },
    ];
  });
  let ledger =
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
  if (labourCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      state.clock,
      `Direct-market labour: ${channel.name} (${headroom.cropId})`,
      [
        {
          accountId: 'labor',
          direction: 'debit',
          amountCents: labourCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: labourCents,
        },
      ],
    );
  }
  const deliveryOutcome =
    settledBunchCount > 0
      ? directSaleDeliveryOutcome(
          { ...state, ledger },
          FLORIST_DIRECT_CHANNEL_ID,
          settledBunchCount,
        )
      : { fulfilled: false, deliveredOnTime: false, daysLate: 0 };
  const standingAfter = clampStanding(
    standingBefore +
      directStandingDelta(
        deliveryOutcome.fulfilled,
        deliveryOutcome.deliveredOnTime,
      ),
  );
  const dayKey = `${directSalesCounterKey(
    FLORIST_DIRECT_CHANNEL_ID,
    headroom.cropId,
    FLOWER_SALE_UNIT,
  )}:${state.clock.yearIndex}:${state.clock.day}`;
  const salePathsBefore = state.extendedSystems?.marketSalePaths;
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
      marketSalePaths: {
        contracts: salePathsBefore?.contracts ?? 0,
        ...salePathsBefore,
        directSales: {
          ...priorDirectSales,
          [dayKey]: (priorDirectSales[dayKey] ?? 0) + settledBunchCount,
        },
        directSalesDay: state.clock.day,
        directSalesYearIndex: state.clock.yearIndex,
        counterpartyStanding: {
          ...(salePathsBefore?.counterpartyStanding ?? {}),
          [FLORIST_DIRECT_CHANNEL_ID]: standingAfter,
        },
      },
    },
  };
  const settledNext =
    settledBunchCount > 0
      ? recordBuyerSale(
          next,
          FLORIST_DIRECT_CHANNEL_ID,
          Math.max(0, revenueCents - labourCents),
        )
      : next;
  const nextStanding = getBuyerStanding(
    settledNext,
    FLORIST_DIRECT_CHANNEL_ID,
  ).score;
  return {
    ok: true,
    code: 'OK',
    state:
      settledBunchCount > 0
        ? consumeDeliveryBookings(settledNext, FLORIST_DIRECT_CHANNEL_ID).state
        : settledNext,
    data: data({
      soldBunches: settledBunchCount,
      culledBunches: Math.round(culledBunches),
      revenueCents,
      labourCents,
      priceCentsPerUnit: channelPriceCentsPerUnit,
      standing: standingBefore,
      nextStanding,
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
  const settledCulledBunches = (
    state.extendedSystems?.flowerDemand?.settlements ?? []
  )
    .filter(
      (record) => record.cropId === cropId && record.yearIndex === yearIndex,
    )
    .reduce((total, record) => total + record.culledBunches, 0);
  const cullBunches =
    lots.reduce(
      (total, lot) =>
        total +
        // The sale grade (worst label, snapshot decay included) is the one the
        // outlet will pay, so the budget must not read an optimistic label.
        (persistedFlowerSaleGrade(lot) === 'cull'
          ? Math.max(0, lot.quantity)
          : 0),
      0,
    ) + settledCulledBunches;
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
  const postingBunches = labourPostings.reduce(
    (total, posting) => total + (posting.bunches ?? 0),
    0,
  );
  const costPerBunchCents =
    postingBunches > 0
      ? Math.round(labourPostingCents / postingBunches)
      : undefined;
  // Zoned cuts post one labour key per (field/zone) cut, so the distinct key
  // count is the real number of cuts; a whole-field stand posts one key per
  // cut. When no labour postings exist yet, fall back to the persisted
  // whole-field cut counters.
  const fieldCuts = state.fields.reduce((total, field) => {
    const stand = field.cropStand;
    if (
      stand?.cropId !== cropId ||
      stand.flowerCutting?.cycleStartYearIndex !== yearIndex
    ) {
      return total;
    }
    return total + stand.flowerCutting.cutsThisYear;
  }, 0);
  const postedCuts = new Set(labourPostings.map((posting) => posting.key)).size;
  const coolerCents = flowerCoolerAllocation(state, yearIndex)[cropId];
  const coolerPostingIds = coolerPostings(state, yearIndex).map(
    (posting) => posting.id,
  );
  const salePostingIds = salePostings(state, cropId, yearIndex).map(
    (posting) => posting.id,
  );
  const revenueCents = cropRevenueCents(state, cropId, yearIndex);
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
  const cullPostings = cullLossPostings(state, cropId, yearIndex);
  const cullLossCentsTotal = cullLossCents(cullPostings);
  // High-input enabling costs: transplants, protected cover and energy,
  // irrigation, pollination, the grading line and the flower cutter all belong
  // to the crop that actually grows/uses them, never to unrelated crops.
  const yearPostings = state.ledger.postings.filter(
    (posting) => clockAtTick(posting.tick).yearIndex === yearIndex,
  );
  const postingDebitCents = (
    posting: FarmState['ledger']['postings'][number],
    accountId: string,
  ): number =>
    posting.entries.reduce(
      (sum, entry) =>
        sum +
        (entry.accountId === accountId && entry.direction === 'debit'
          ? entry.amountCents
          : 0),
      0,
    );
  const fieldGrowsCrop = (
    field: FarmState['fields'][number],
    id: string,
  ): boolean =>
    field.cropStand?.cropId === id ||
    (field.fieldHistory ?? []).some(
      (entry) => entry.cropId === id && entry.yearIndex === yearIndex,
    ) ||
    Object.values(field.zoneHistories ?? {}).some((entries) =>
      entries.some(
        (entry) => entry.cropId === id && entry.yearIndex === yearIndex,
      ),
    );
  const cropFieldIds = new Set(
    state.fields
      .filter((field) => fieldGrowsCrop(field, cropId))
      .map((field) => field.id),
  );
  const transplantLabel = isTransplantCrop(cropId)
    ? TRANSPLANT_CROPS[cropId].label
    : undefined;
  const transplantPostings =
    transplantLabel === undefined
      ? []
      : yearPostings.filter(
          (posting) =>
            posting.memo === `Transplant raising: ${transplantLabel}`,
        );
  const transplantCents = transplantPostings.reduce(
    (total, posting) => total + postingDebitCents(posting, 'seed'),
    0,
  );
  const orderIdFromMemo = (memo: string): string | undefined => {
    const open = memo.indexOf('(');
    const close = memo.lastIndexOf(')');
    const orderId =
      open >= 0 && close > open ? memo.slice(open + 1, close) : '';
    return orderId.length > 0 ? orderId : undefined;
  };
  const orderIdOwnsCrop = (
    posting: FarmState['ledger']['postings'][number],
  ): boolean => {
    const orderId = orderIdFromMemo(posting.memo);
    if (orderId === undefined) return false;
    const order = state.workOrders.find(
      (candidate) => candidate.id === orderId,
    );
    return order !== undefined && cropFieldIds.has(order.fieldId);
  };
  const seedPostings = yearPostings.filter((posting) =>
    posting.memo.startsWith(`Crop seed use ${cropId} (`),
  );
  const seedCents = seedPostings.reduce(
    (total, posting) => total + postingDebitCents(posting, 'seed'),
    0,
  );
  const fertilizerPostings = yearPostings.filter(
    (posting) =>
      posting.memo.startsWith('Apply ') &&
      !posting.memo.startsWith('Apply lime ') &&
      orderIdOwnsCrop(posting),
  );
  const fertilizerCents = fertilizerPostings.reduce(
    (total, posting) => total + postingDebitCents(posting, 'fertilizer'),
    0,
  );
  const limePostings = yearPostings.filter(
    (posting) =>
      posting.memo.startsWith('Apply lime (') && orderIdOwnsCrop(posting),
  );
  const limeCents = limePostings.reduce(
    (total, posting) => total + postingDebitCents(posting, 'fertilizer'),
    0,
  );
  const cropProtectionPostings = yearPostings.filter(
    (posting) => posting.memo.startsWith('Spray ') && orderIdOwnsCrop(posting),
  );
  const cropProtectionCents = cropProtectionPostings.reduce(
    (total, posting) => total + postingDebitCents(posting, 'crop_protection'),
    0,
  );
  const machineryPostings = yearPostings.filter(
    (posting) =>
      posting.fieldId !== undefined && cropFieldIds.has(posting.fieldId),
  );
  const machineryCents = machineryPostings.reduce(
    (total, posting) =>
      total +
      postingDebitCents(posting, 'fuel') +
      postingDebitCents(posting, 'repairs'),
    0,
  );
  const protectedStructures = state.extendedSystems?.protectedStructures ?? [];
  const cropStructures = protectedStructures.filter((structure) =>
    cropFieldIds.has(structure.fieldId),
  );
  const structureShare =
    protectedStructures.length === 0
      ? 0
      : cropStructures.length / protectedStructures.length;
  const protectedPostings = yearPostings.filter((posting) => {
    if (posting.memo.startsWith('Protected structure: ')) {
      const marker = ' on ';
      const index = posting.memo.lastIndexOf(marker);
      if (index < 0) return false;
      return cropFieldIds.has(posting.memo.slice(index + marker.length));
    }
    if (posting.memo.startsWith('Greenhouse energy: ')) {
      return cropFieldIds.has(posting.memo.slice('Greenhouse energy: '.length));
    }
    return false;
  });
  const protectedFieldCents = protectedPostings.reduce(
    (total, posting) =>
      total +
      postingDebitCents(posting, 'structures') +
      postingDebitCents(posting, 'utilities'),
    0,
  );
  const aggregateProtectedEnergyPostings = yearPostings.filter(
    (posting) => posting.memo === 'Protected-structure energy',
  );
  const protectedEnergyShareCents = Math.round(
    aggregateProtectedEnergyPostings.reduce(
      (total, posting) => total + postingDebitCents(posting, 'utilities'),
      0,
    ) * structureShare,
  );
  const protectedCents = protectedFieldCents + protectedEnergyShareCents;
  const protectedPostingIds = [
    ...protectedPostings.map((posting) => posting.id),
    ...(structureShare > 0
      ? aggregateProtectedEnergyPostings.map((posting) => posting.id)
      : []),
  ];
  const irrigationPostings = yearPostings.filter((posting) => {
    if (!posting.memo.startsWith('Irrigate ')) return false;
    const orderId = posting.memo.slice('Irrigate '.length);
    const order = state.workOrders.find(
      (candidate) => candidate.id === orderId,
    );
    return order !== undefined && cropFieldIds.has(order.fieldId);
  });
  const irrigationCents = irrigationPostings.reduce(
    (total, posting) => total + postingDebitCents(posting, 'utilities'),
    0,
  );
  const flowerCropsWithFields = FLOWER_CROP_IDS.filter((id) =>
    state.fields.some((field) => fieldGrowsCrop(field, id)),
  );
  const pollinationShare =
    flowerCropsWithFields.length === 0 ? 0 : 1 / flowerCropsWithFields.length;
  const pollinationPostings = yearPostings.filter(
    (posting) =>
      posting.memo.startsWith('Establish apiary colony') ||
      posting.memo === 'Bee winter feed' ||
      posting.memo.startsWith('Apiary winter loss write-off') ||
      posting.memo.startsWith('Dispose colony'),
  );
  const pollinationCents = Math.round(
    pollinationPostings.reduce(
      (total, posting) =>
        total +
        posting.entries.reduce(
          (sum, entry) =>
            sum + (entry.direction === 'debit' ? entry.amountCents : 0),
          0,
        ),
      0,
    ) * pollinationShare,
  );
  const gradingLabel = POSTHARVEST_LINES.flower_grading.label;
  const gradingMemoPrefix = `Post-harvest ${gradingLabel}: `;
  // A per-lot grading posting is attributed through its structured
  // enterpriseId or the graded lot's source. The shared line build is
  // attributed only to a crop that actually grows on the farm this year, so
  // it is not duplicated onto every flower crop.
  const postharvestPostings = yearPostings.filter((posting) => {
    if (posting.memo === `Post-harvest line: ${gradingLabel}`) {
      return cropFieldIds.size > 0;
    }
    if (!posting.memo.startsWith(gradingMemoPrefix)) return false;
    if (posting.enterpriseId === cropId) return true;
    const lotId = posting.memo.slice(gradingMemoPrefix.length);
    return state.inventory.some(
      (lot) =>
        lot.productId === cropId &&
        (lot.id === lotId || lot.sourceLotId === lotId),
    );
  });
  const postharvestCents = postharvestPostings.reduce(
    (total, posting) =>
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.direction === 'debit' &&
          entry.accountId !== 'cash' &&
          entry.accountId !== 'inventory'
            ? entry.amountCents
            : 0),
        0,
      ),
    0,
  );
  // The grading value premium is a realised margin gain posted to other_income
  // at grading time; expose it as its own labelled line so the flower margin
  // reconciles to the ledger without double-counting the inventory debit.
  const gradingValueCents = postharvestPostings.reduce(
    (total, posting) =>
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'other_income' && entry.direction === 'credit'
            ? entry.amountCents
            : 0),
        0,
      ),
    0,
  );
  const cutterPostings = yearPostings.filter(
    (posting) =>
      posting.memo === 'Equipment purchase flower_cutter' ||
      posting.memo.startsWith('Equipment lease flower_cutter '),
  );
  const cutterCents = cutterPostings.reduce(
    (total, posting) =>
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.direction === 'debit' && entry.accountId !== 'cash'
            ? entry.amountCents
            : 0),
        0,
      ),
    0,
  );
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
    {
      line: 'transplants',
      amountCents: transplantCents,
      ledgerPostingIds: transplantPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'protected',
      amountCents: protectedCents,
      ledgerPostingIds: [...new Set(protectedPostingIds)],
      labourPostingKeys: [],
    },
    {
      line: 'irrigation',
      amountCents: irrigationCents,
      ledgerPostingIds: irrigationPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'pollination',
      amountCents: pollinationCents,
      ledgerPostingIds: pollinationPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'postharvest',
      amountCents: postharvestCents,
      ledgerPostingIds: postharvestPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'cutter',
      amountCents: cutterCents,
      ledgerPostingIds: cutterPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'seed',
      amountCents: seedCents,
      ledgerPostingIds: seedPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'fertilizer',
      amountCents: fertilizerCents,
      ledgerPostingIds: fertilizerPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'lime',
      amountCents: limeCents,
      ledgerPostingIds: limePostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'cropProtection',
      amountCents: cropProtectionCents,
      ledgerPostingIds: cropProtectionPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
    {
      line: 'machinery',
      amountCents: machineryCents,
      ledgerPostingIds: machineryPostings.map((posting) => posting.id),
      labourPostingKeys: [],
    },
  ];
  const costCents = costStack.reduce(
    (total, line) => total + line.amountCents,
    0,
  );
  const headroom = flowerDemandHeadroom(state, cropId, yearIndex);
  const cutCount = Math.max(fieldCuts, postedCuts);
  // Per-cut rows: each cut's bunches come from its labour posting (the harvest
  // mint count) and any cut-numbered lot still on hand; revenue is allocated
  // by sold bunches, so an unsold cut shows cost but no revenue, and the rows
  // always sum to the crop's revenue and cost.
  const producedByCut = new Map<number, number>();
  const onHandByCut = new Map<number, number>();
  for (const posting of labourPostings) {
    producedByCut.set(
      posting.cut,
      (producedByCut.get(posting.cut) ?? 0) + (posting.bunches ?? 0),
    );
  }
  for (const lot of lots) {
    if (typeof lot.cutNumber !== 'number') continue;
    onHandByCut.set(
      lot.cutNumber,
      (onHandByCut.get(lot.cutNumber) ?? 0) + Math.max(0, lot.quantity),
    );
  }
  const cutNumbers = [
    ...new Set([...producedByCut.keys(), ...onHandByCut.keys()]),
  ]
    .filter((cut) => Number.isFinite(cut))
    .sort((left, right) => left - right);
  const cutProduced = cutNumbers.map((cut) => {
    const produced = producedByCut.get(cut) ?? 0;
    const onHand = onHandByCut.get(cut) ?? 0;
    return { cut, produced: produced > 0 ? produced : onHand, onHand };
  });
  const cutSold = cutProduced.map((row) =>
    Math.max(0, row.produced - row.onHand),
  );
  const totalCutSold = cutSold.reduce((sum, value) => sum + value, 0);
  const revenueShares = allocateCents(
    revenueCents,
    totalCutSold > 0 ? cutSold : cutProduced.map((row) => row.produced),
  );
  const costShares = allocateCents(
    costCents,
    cutProduced.map((row) => row.produced),
  );
  const cuts: FlowerCutBudgetRow[] = cutProduced.map((row, index) => ({
    cut: row.cut,
    bunches: row.produced,
    revenueCents: revenueShares[index] ?? 0,
    costCents: costShares[index] ?? 0,
  }));
  return {
    cropId,
    yearIndex,
    revenueCents,
    revenuePostingIds: salePostingIds,
    gradingValueCents,
    labourCents,
    coolerCents,
    packingCents,
    cullLossCents: cullLossCentsTotal,
    transplantCents,
    protectedCents,
    irrigationCents,
    pollinationCents,
    postharvestCents,
    cutterCents,
    seedCents,
    fertilizerCents,
    limeCents,
    cropProtectionCents,
    machineryCents,
    costCents,
    marginCents: revenueCents + gradingValueCents - costCents,
    costStack,
    cuts,
    cutCount,
    ...(cutCount > 0
      ? { costPerCutCents: Math.round(costCents / cutCount) }
      : {}),
    ...(costPerBunchCents === undefined ? {} : { costPerBunchCents }),
    bunchesOnHand,
    cullBunches,
    cullSharePct:
      bunchesOnHand + settledCulledBunches > 0
        ? Math.round(
            (cullBunches / (bunchesOnHand + settledCulledBunches)) * 1000,
          ) / 10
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
  const gradingValueCents = total((budget) => budget.gradingValueCents);
  const labourCents = total((budget) => budget.labourCents);
  const coolerCents = total((budget) => budget.coolerCents);
  const packingCents = total((budget) => budget.packingCents);
  const cullLossCentsTotal = total((budget) => budget.cullLossCents);
  const transplantCents = total((budget) => budget.transplantCents);
  const protectedCents = total((budget) => budget.protectedCents);
  const irrigationCents = total((budget) => budget.irrigationCents);
  const pollinationCents = total((budget) => budget.pollinationCents);
  const postharvestCents = total((budget) => budget.postharvestCents);
  const cutterCents = total((budget) => budget.cutterCents);
  const seedCents = total((budget) => budget.seedCents);
  const fertilizerCents = total((budget) => budget.fertilizerCents);
  const limeCents = total((budget) => budget.limeCents);
  const cropProtectionCents = total((budget) => budget.cropProtectionCents);
  const machineryCents = total((budget) => budget.machineryCents);
  const costCents = total((budget) => budget.costCents);
  const bunchesOnHand = total((budget) => budget.bunchesOnHand);
  const cullBunches = total((budget) => budget.cullBunches);
  const settledCulledBunches = (
    state.extendedSystems?.flowerDemand?.settlements ?? []
  )
    .filter((record) => record.yearIndex === yearIndex)
    .reduce((sum, record) => sum + record.culledBunches, 0);
  const totalCuts = total((budget) => budget.cutCount);
  const cutPostings = (
    state.extendedSystems?.flowerCutLabour?.postings ?? []
  ).filter((posting) => posting.yearIndex === yearIndex);
  const flowerCutLabour: FlowerCutLabourSummary = {
    postings: cutPostings.length,
    hours:
      Math.round(cutPostings.reduce((sum, p) => sum + p.hours, 0) * 100) / 100,
    payCents: cutPostings.reduce((sum, p) => sum + p.payCents, 0),
    heatExposed: cutPostings.filter((p) => p.heatExposure !== undefined).length,
  };
  return {
    byCrop,
    gradeLadder: FLOWER_GRADES.map((grade) => ({
      grade,
      haircutPct: Math.round((GRADE_DISCOUNTS[grade] ?? 0) * 1000) / 10,
    })),
    revenueCents,
    gradingValueCents,
    labourCents,
    flowerCutLabour,
    coolerCents,
    packingCents,
    cullLossCents: cullLossCentsTotal,
    transplantCents,
    protectedCents,
    irrigationCents,
    pollinationCents,
    postharvestCents,
    cutterCents,
    seedCents,
    fertilizerCents,
    limeCents,
    cropProtectionCents,
    machineryCents,
    costCents,
    marginCents: revenueCents + gradingValueCents - costCents,
    ...(totalCuts > 0
      ? { costPerCutCents: Math.round(costCents / totalCuts) }
      : {}),
    cullSharePct:
      bunchesOnHand + settledCulledBunches > 0
        ? Math.round(
            (cullBunches / (bunchesOnHand + settledCulledBunches)) * 1000,
          ) / 10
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
      }; grade ${quality.grade}; sell sound bunches with sell_direct, compost cull bunches with manage_manure or dispose them with dispose_flower_lot`,
      ...cropYearDeadline(expiryOrdinal),
      enablingTool: 'dispose_flower_lot',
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
