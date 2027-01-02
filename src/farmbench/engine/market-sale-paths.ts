/** Classifies sale routes and their settlement behavior for farm products. */
import { ToolInputError } from '../core/errors.ts';
import {
  barleyMoistureDockCentsPerBu,
  type CropQualityRefusal,
  cropQualityRefusal,
  DRY_BEAN_SEVERE_MOISTURE_PCT,
  dryBeanDockCentsPerLb,
  MALTING_DON_REJECT_RISK_PCT,
  maltingClaimForLot,
} from './crop-quality.ts';
import {
  FLOWER_SALE_UNIT,
  isFlowerCropId,
  isFlowerLot,
} from './flower-contract.ts';
import {
  ignoredLotOutletArgs,
  type RefusedLotDisposal,
  refusedLotDisposal,
} from './food-safety.ts';
import {
  gradeDiscountRateForCrop,
  DEFAULT_GRADE_DISCOUNT as NEUTRAL_DEFAULT_GRADE_DISCOUNT,
  GRADE_DISCOUNTS as NEUTRAL_GRADE_DISCOUNTS,
} from './grade-discounts.ts';
import { CROP_SHARE_SETTLEMENT_KIND } from './lease-shared.ts';
import {
  type ForcedLiquidationRealization,
  forcedLiquidationRealization,
  type NavHaircutBucket,
} from './liquidation-haircuts.ts';
import { reputationPriceMultiplier } from './reputation.ts';
import type { FarmState } from './state/types.ts';
import { CONTRACT_FALLBACK_FACTOR, contractSaleMode } from './timing-curves.ts';

// @lat: [[events-markets#Markets and risks#Markets and prices]]
export const NO_CONTRACT_CODE = 'NO_CONTRACT';
export const UNSELLABLE_CROP_CODE = 'UNSELLABLE_CROP';
// @lat: [[crop-operations#Crop operations#Quality grading]]
export const CROP_QUALITY_REFUSED_CODE = 'CROP_QUALITY_REFUSED';
export const STRAW_INCOME_POST_KEY = 'straw-bedding:other_income';
export { CROP_SHARE_SETTLEMENT_KIND } from './lease-shared.ts';

// @lat: [[land-water#Land, leases, and water#Leases]]
/** Quantity already promised to pending crop-share deliveries for one lot. */
export function cropShareReservedQuantity(
  state: FarmState,
  inventoryLotId: string,
  exceptScheduledId?: string,
): number {
  return state.scheduled.reduce((total, item) => {
    if (
      item.kind !== CROP_SHARE_SETTLEMENT_KIND ||
      item.inventoryLotId !== inventoryLotId ||
      item.id === exceptScheduledId
    ) {
      return total;
    }
    const quantity = item.quantity ?? 0;
    return total + (Number.isFinite(quantity) && quantity > 0 ? quantity : 0);
  }, 0);
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Storage logistics and market settlement]]
/** Quantity committed to non-terminal grain haul work orders for one lot. */
export function haulReservedQuantity(
  state: FarmState,
  inventoryLotId: string,
): number {
  return state.workOrders.reduce((total, order) => {
    const effect = order.effectData;
    if (
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed' ||
      effect?.kind !== 'haul_grain' ||
      effect.lotId !== inventoryLotId
    ) {
      return total;
    }
    return (
      total +
      (Number.isFinite(effect.bushels) && effect.bushels > 0
        ? effect.bushels
        : 0)
    );
  }, 0);
}

export interface SaleRefusal {
  readonly code:
    | typeof NO_CONTRACT_CODE
    | typeof UNSELLABLE_CROP_CODE
    | typeof CROP_QUALITY_REFUSED_CODE;
  readonly reason: string;
  readonly crop?: string;
  readonly lotId?: string;
  readonly enablingTool?: string;
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly incomePostedStamp?: string | null;
    readonly refusalReason?: string | null;
  }
}

/** Persists a crop-explicit refusal reason on the lot so no caller label clears it. */
export function withPersistedRefusalReason<
  Lot extends { readonly refusalReason?: string | null },
>(lot: Lot, refusal: SaleRefusal | null): Lot {
  if (refusal === null || refusal.reason.length === 0) return lot;
  if (lot.refusalReason === refusal.reason) return lot;
  return { ...lot, refusalReason: refusal.reason };
}

/**
 * Writes a state-derived sale refusal back onto the refused lot. Purpose: a
 * strict-contract NO_CONTRACT refusal must leave durable evidence so the
 * disposal path (`dispose_refused_lot`) recognises the lot; value and quantity
 * are untouched and no cash moves. Owner: sale settlement; Sync: every outlet
 * that returns a `settledLotPriceCents` refusal calls this with its own state.
 */
export function withSaleRefusalPersisted<State extends FarmState>(
  state: State,
  lotId: string | undefined,
  refusal: SaleRefusal | null | undefined,
): State {
  if (lotId === undefined || refusal === null || refusal === undefined) {
    return state;
  }
  if (refusal.code !== NO_CONTRACT_CODE) return state;
  let changed = false;
  const inventory = state.inventory.map((lot) => {
    if (lot.id !== lotId) return lot;
    const next = withPersistedRefusalReason(lot, refusal);
    if (next !== lot) changed = true;
    return next;
  });
  return changed ? { ...state, inventory } : state;
}

function noContractRefusal(cropId: string, lotId?: string): SaleRefusal {
  return {
    code: NO_CONTRACT_CODE,
    reason: `${cropId} requires a signed open buyer contract before it can be sold`,
    ...(cropId.length > 0 ? { crop: cropId } : {}),
    ...(lotId === undefined ? {} : { lotId }),
    enablingTool: 'sign_marketing_contract',
  };
}

export function contractSaleRefusal(input: {
  readonly contracts?: ReadonlyArray<{
    readonly cropId: string;
    readonly status: string;
  }>;
  /** Direct buyer verdict when the caller already resolved contract state. */
  readonly hasSignedBuyer?: boolean;
  readonly cropId: string;
  readonly lotId?: string;
}): SaleRefusal | null {
  const hasSignedBuyer =
    input.hasSignedBuyer ?? hasOpenBuyerContract(input.contracts, input.cropId);
  return contractSaleMode(input.cropId, hasSignedBuyer) === 'no_contract'
    ? noContractRefusal(input.cropId, input.lotId)
    : null;
}

export function hasOpenBuyerContract(
  contracts:
    | ReadonlyArray<{ readonly cropId: string; readonly status: string }>
    | undefined,
  cropId: string,
): boolean {
  return (contracts ?? []).some(
    (contract) => contract.cropId === cropId && contract.status === 'open',
  );
}

export function unsellableCropRefusal(
  cropId: string,
  lotId?: string,
): SaleRefusal {
  return {
    code: UNSELLABLE_CROP_CODE,
    reason: `${cropId || 'crop'} has no quoted base price and cannot be settled as a saleable lot`,
    ...(cropId.length > 0 ? { crop: cropId } : {}),
    ...(lotId === undefined ? {} : { lotId }),
  };
}

/** Adapts the shared crop-quality refusal into a sale refusal descriptor. */
function saleRefusalFor(decision: CropQualityRefusal): SaleRefusal {
  return {
    code: CROP_QUALITY_REFUSED_CODE,
    reason: decision.reason,
    ...(decision.cropId.length > 0 ? { crop: decision.cropId } : {}),
    ...(decision.lotId === undefined ? {} : { lotId: decision.lotId }),
  };
}

type LotQualityPricingEvidence = {
  readonly id: string;
  readonly productId: string;
  readonly grade?: string | null;
  readonly moisturePct?: number | null;
  readonly donRiskPct?: number | null;
  readonly germinationPct?: number | null;
  readonly bruisePct?: number | null;
  readonly splitsPct?: number | null;
  readonly foreignMaterialPct?: number | null;
  readonly proteinPct?: number | null;
  readonly settledValueFactor?: number | null;
  readonly harvestReport?: {
    readonly proteinPct?: number | null;
    readonly germinationPct?: number | null;
  } | null;
  readonly heatDamageApplied?: unknown;
  readonly refusalReason?: string | null;
  readonly storageQuality?: SettledStorageQuality | null;
};

/**
 * Root-lot storage truth that must reach settlement even when the lot is sold
 * before a Night decay pass has rewritten `valueCents`. Bound: only the
 * persisted state-derived shares, never a caller price claim.
 */
export interface SettledStorageQuality {
  readonly clampCondition?: 'protected' | 'warm' | 'wet' | 'frozen' | null;
  readonly cellarRotPct?: number | null;
  readonly storageLossPct?: number | null;
  readonly settledLossPct?: number | null;
  readonly sugarContentPct?: number | null;
  readonly tarePct?: number | null;
}

/** Bounded clamp/rot dock from persisted root storage truth (0 = no dock). */
export function rootStorageSettlementDock(
  storage: SettledStorageQuality | null | undefined,
): number {
  if (storage === undefined || storage === null) return 0;
  const clampCondition = storage.clampCondition ?? null;
  const conditionDock =
    clampCondition === 'frozen'
      ? 0.1
      : clampCondition === 'wet'
        ? 0.07
        : clampCondition === 'warm'
          ? 0.04
          : 0;
  const rotShare = Math.max(
    0,
    Math.min(0.6, (storage.cellarRotPct ?? 0) / 100),
  );
  const lossShare = Math.max(0, Math.min(0.95, storage.storageLossPct ?? 0));
  // A physical Night shrink pass already reduced the lot's quantity/value by
  // its settled share, so only the un-applied remainder is still owed at
  // settlement. The clamp condition and cellar rot stay payable because they
  // are independent of the physical shrink.
  const settledShare = Math.max(0, Math.min(0.95, storage.settledLossPct ?? 0));
  const lossRemainder = Math.max(0, lossShare - settledShare);
  return Math.max(
    0,
    Math.min(0.6, Math.max(lossRemainder, conditionDock + rotShare)),
  );
}

/** Resolves persisted lot quality into the shared settlement input. */
export function lotQualityPricingInputs(
  lot: LotQualityPricingEvidence,
  hasStateSignedBuyer: boolean,
): Pick<
  SettledLotPricingInput,
  | 'cropId'
  | 'lotId'
  | 'hasStateSignedBuyer'
  | 'donRiskPct'
  | 'germinationPct'
  | 'bruisePct'
  | 'moisturePct'
  | 'splitsPct'
  | 'foreignMaterialPct'
  | 'proteinPct'
  | 'overheated'
  | 'settledValueFactor'
  | 'stateDerivedValueFactor'
  | 'refusalReason'
  | 'storageQuality'
> {
  const proteinPct = lot.proteinPct ?? lot.harvestReport?.proteinPct;
  const germinationPct =
    lot.germinationPct ?? lot.harvestReport?.germinationPct;
  return {
    cropId: lot.productId,
    lotId: lot.id,
    hasStateSignedBuyer,
    ...(typeof lot.donRiskPct === 'number'
      ? { donRiskPct: lot.donRiskPct }
      : {}),
    ...(typeof germinationPct === 'number' ? { germinationPct } : {}),
    ...(typeof lot.bruisePct === 'number' ? { bruisePct: lot.bruisePct } : {}),
    ...(typeof lot.moisturePct === 'number'
      ? { moisturePct: lot.moisturePct }
      : {}),
    ...(typeof lot.splitsPct === 'number' ? { splitsPct: lot.splitsPct } : {}),
    ...(typeof lot.foreignMaterialPct === 'number'
      ? { foreignMaterialPct: lot.foreignMaterialPct }
      : {}),
    ...(typeof proteinPct === 'number' ? { proteinPct } : {}),
    ...(lot.heatDamageApplied === undefined ? {} : { overheated: true }),
    ...(typeof lot.settledValueFactor === 'number' &&
    Number.isFinite(lot.settledValueFactor) &&
    lot.settledValueFactor > 0
      ? {
          settledValueFactor: lot.settledValueFactor,
          stateDerivedValueFactor: true,
        }
      : {}),
    ...(typeof lot.refusalReason === 'string' && lot.refusalReason.length > 0
      ? { refusalReason: lot.refusalReason }
      : {}),
    ...(lot.storageQuality === undefined || lot.storageQuality === null
      ? {}
      : { storageQuality: lot.storageQuality }),
  };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover]]
/**
 * Zero-value fallback for a sale refused by the shared crop-quality gate.
 * Purpose: a refused lot pays zero at the spot/forward/limit outlets just as it
 * does at donation, feed, salvage, insurance and collateral; the only clean
 * path is the one posted disposal cost. Owner: market-sale-paths. Sync: the
 * cost and code come from `refusedLotDisposal`, never from caller price keys.
 */
export function refusedSaleDisposal(
  refusal: SaleRefusal | null,
  overrides?: Record<string, unknown>,
): RefusedLotDisposal | null {
  return refusedLotDisposal(refusal, ignoredLotOutletArgs(overrides));
}

export function strawIncomeOnceKey(lotId: string): string {
  return `${STRAW_INCOME_POST_KEY}:${lotId}`;
}

export function strawIncomeAlreadyPosted(lot: {
  readonly incomePostedStamp?: string | null;
}): boolean {
  return lot.incomePostedStamp === STRAW_INCOME_POST_KEY;
}

/**
 * Bushel-only unit and the stable rejection code for ornamental inventory.
 * Purpose: spot, elevator, limit, futures, crop-plan, insurance and drying
 * outlets all price per bushel; a bunch must be refused instead of being read
 * as a bushel or a ton. Owner: market-sale-paths. Sync: tools return these
 * exact codes verbatim; do not restate the unit in a second constant.
 */
export const BUSHEL_ONLY_UNIT = 'bu';
export const NON_BUSHEL_LOT_CODE = 'NON_BUSHEL_LOT';
export const UNIT_MISMATCH_CODE = 'UNIT_MISMATCH';

/** Descriptor returned when a bushel-only outlet is offered ornamental lots. */
export interface NonBushelLotBlock {
  readonly code: typeof NON_BUSHEL_LOT_CODE;
  readonly reason: string;
  readonly expectedUnit: typeof BUSHEL_ONLY_UNIT;
  readonly actualUnit: string;
  readonly crop?: string;
  readonly lotId?: string;
}

/**
 * Fail-closed gate for bushel-only outlets. Purpose: one descriptor shared by
 * every bushel-denominated path, so a flower bunch can never be reinterpreted
 * as a bushel or a ton by a path that omits its own unit check. Owner:
 * market-sale-paths. Sync: uses the canonical flower identity from
 * flower-contract; oilseed pound lots stay on their published lb->bu path.
 */
export function bushelOnlyLotBlock(lot: {
  readonly productId?: string;
  readonly unit?: string;
  readonly id?: string;
  readonly storageQuality?: { readonly handlingClass?: string | null };
}): NonBushelLotBlock | null {
  // A processed finished good is a kg-denominated product even when it carries
  // the ornamental handling class from its flower input; it is not a bunch lot
  // for the bushel-only gate.
  if (lot.productId?.startsWith('processed_')) return null;
  if (
    !isFlowerLot(lot) &&
    !(lot.productId !== undefined && isFlowerCropId(lot.productId))
  ) {
    return null;
  }
  const crop = lot.productId ?? '';
  return {
    code: NON_BUSHEL_LOT_CODE,
    reason: `${crop || 'ornamental lot'} is a ${FLOWER_SALE_UNIT} lot; bushel-only outlets cannot settle bunches`,
    expectedUnit: BUSHEL_ONLY_UNIT,
    actualUnit: lot.unit ?? FLOWER_SALE_UNIT,
    ...(crop.length > 0 ? { crop } : {}),
    ...(lot.id === undefined ? {} : { lotId: lot.id }),
  };
}

/** Crop-only form of the bushel-only gate, for paths with no inventory lot. */
export function bushelOnlyCropBlock(cropId: string): NonBushelLotBlock | null {
  if (!isFlowerCropId(cropId)) return null;
  return {
    code: NON_BUSHEL_LOT_CODE,
    reason: `${cropId} is a ${FLOWER_SALE_UNIT} crop; bushel-only paths cannot settle bunches`,
    expectedUnit: BUSHEL_ONLY_UNIT,
    actualUnit: FLOWER_SALE_UNIT,
    crop: cropId,
  };
}

/** Throwing form of the gate for engine helpers that cannot return a block. */
export function assertBushelOnlyLot(lot: {
  readonly productId?: string;
  readonly unit?: string;
  readonly id?: string;
  readonly storageQuality?: { readonly handlingClass?: string | null };
}): void {
  const block = bushelOnlyLotBlock(lot);
  if (block !== null) {
    throw new ToolInputError(`${block.code}: ${block.reason}`);
  }
}

/**
 * Cited math symbols resolve at this path. Purpose: observation and tool
 * prompts cite `market-sale-paths` as the settlement authority, so the
 * canonical contract math is re-exported here without a second definition.
 * Owner: market-sale-paths. Sync: no divergent factor; both aliases forward
 * to the single definitions in specialty-contracts/timing-curves.
 */
export { contractSettlementCents } from './specialty-contracts.ts';
export { CONTRACT_FALLBACK_FACTOR } from './timing-curves.ts';

/** Published spot fallback price for a discounted crop with no contract. */
export function contractFallbackPriceCents(priceCentsPerUnit: number): number {
  return Math.max(0, Math.round(priceCentsPerUnit * CONTRACT_FALLBACK_FACTOR));
}
// NOTE: salePathSettlementCents and deferredPaymentDay were deleted
// (audit proved zero callers; wiring them would double-apply grade math).
// Settlement sites use qualityAdjustedPriceCents and sellSpotLot directly.
/** Named sale path variant used across market sale paths. */
export type SalePath =
  | 'spot'
  | 'limit'
  | 'futures'
  | 'forward'
  | 'hta'
  | 'basis'
  | 'min_price'
  | 'deferred_pay';

/**
 * Published grade haircuts as a share of reference price, aliasing the exact
 * object in grade-discounts.ts; do not restate or diverge the values.
 */
export const GRADE_DISCOUNTS: Readonly<Record<string, number>> =
  NEUTRAL_GRADE_DISCOUNTS;

/**
 * Safe haircut for an unrecognised grade: treat it as slightly suspect.
 * Purpose: defensive floor for grades the published table does not list.
 * Owner: engine/grade-discounts.ts. Sync: forwarded unchanged to every
 * grade-rate helper; keep in step with the canonical table.
 */
export const DEFAULT_GRADE_DISCOUNT = NEUTRAL_DEFAULT_GRADE_DISCOUNT;

/** Returns the grade haircut rate, defaulting safely for unknown grades. */
function gradeDiscountRate(grade: string, cropId?: string): number {
  return gradeDiscountRateForCrop(cropId, grade);
}

/**
 * Returns a quality discount in cents from a unit price and quantity.
 * Purpose: match the per-unit rounding order of `qualityAdjustedPriceCents`
 * so the settlement ticket haircut and the payable price agree exactly.
 * Owner: market sale paths. Sync: derive from the same adjusted unit price.
 */
export function gradeDiscountFromPriceCents(
  grade: string,
  priceCentsPerUnit: number,
  quantity: number,
  cropId?: string,
): number {
  const adjusted = qualityAdjustedPriceCents(priceCentsPerUnit, grade, cropId);
  return Math.max(
    0,
    Math.round(priceCentsPerUnit * quantity) - Math.round(adjusted * quantity),
  );
}

/** Backward-compatible alias; prefer the intent-named price helper. */
export const gradeDiscountCents = gradeDiscountFromPriceCents;

// @lat: [[enterprise-economics#Enterprise economics#Chains and sale paths]]
/** Returns a quality-adjusted price per unit. */
export function qualityAdjustedPriceCents(
  priceCentsPerUnit: number,
  grade: string,
  cropId?: string,
): number {
  return Math.max(
    0,
    Math.round(priceCentsPerUnit * (1 - gradeDiscountRate(grade, cropId))),
  );
}

/**
 * Wet-lot drying/shrink inputs. Every value is a published catalog
 * grain-handling profile number supplied by the caller tool, or a stamp read
 * from persisted lot state. Caller price marks are never inputs.
 */
export interface WetLotSettlementInput {
  readonly quantity: number;
  readonly moisturePct: number | null | undefined;
  /** Catalog `elevator_drying_gate_pct`; absent means no drying service. */
  readonly dryingGatePct?: number | null;
  /** Catalog drying fee cents per bu per moisture point (profile midpoint). */
  readonly dryingFeeCentsPerBuPerPoint?: number | null;
  /** Catalog scale-shrink percent per moisture point (profile midpoint). */
  readonly shrinkPctPerMoisturePoint?: number | null;
  /** Charge already paid by `dry_batch` and stamped on the lot. */
  readonly dryingFeePaidCents?: number | null;
  /** False for an outlet with no drier (direct/negotiated sale). */
  readonly hasDryingService?: boolean;
}

/** Published status of the drying charge, additive to existing readouts. */
export type WetLotDryingFeeStatus =
  | 'not_applicable'
  | 'unavailable'
  | 'not_required'
  | 'charged';

/** One authoritative wet-lot drying/shrink result shared by every outlet. */
export interface WetLotSettlementAdjustment {
  readonly dryingService: boolean;
  readonly dryingFeeStatus: WetLotDryingFeeStatus;
  /** Incremental charge after crediting any fee already paid on the lot. */
  readonly dryingFeeCents: number;
  readonly dryingFeeAlreadyPaidCents: number;
  readonly shrinkQuantityBu: number;
  readonly paidQuantityBu: number;
  readonly shrinkPct: number;
}

/**
 * One wet-lot settlement math for the elevator, spot, direct and negotiated
 * outlets. Owners: market-sale-paths (arithmetic) with catalog grain-handling
 * profiles as the only rate source; no outlet invents a fee or a scale shrink.
 * An outlet without drying service reports `dryingService: false`, a zero fee
 * and no shrink rather than fabricating a charge. The already-paid credit is
 * capped at the gross charge so a dried lot can never be paid to settle twice.
 */
export function wetLotSettlementAdjustment(
  input: WetLotSettlementInput,
): WetLotSettlementAdjustment {
  const quantity = input.quantity;
  const noAdjustment: WetLotSettlementAdjustment = {
    dryingService: false,
    dryingFeeStatus: 'not_applicable',
    dryingFeeCents: 0,
    dryingFeeAlreadyPaidCents: 0,
    shrinkQuantityBu: 0,
    paidQuantityBu: quantity,
    shrinkPct: 0,
  };
  if (
    !Number.isFinite(quantity) ||
    quantity < 0 ||
    input.hasDryingService === false
  ) {
    return noAdjustment;
  }
  const moisture = input.moisturePct;
  const gate = input.dryingGatePct;
  const feeRate = input.dryingFeeCentsPerBuPerPoint;
  const shrinkRate = input.shrinkPctPerMoisturePoint;
  if (
    typeof moisture !== 'number' ||
    !Number.isFinite(moisture) ||
    moisture < 0 ||
    moisture > 100 ||
    typeof gate !== 'number' ||
    !Number.isFinite(gate) ||
    gate < 0 ||
    gate > 100
  ) {
    return { ...noAdjustment, dryingFeeStatus: 'unavailable' };
  }
  const hasRate =
    (typeof feeRate === 'number' && Number.isFinite(feeRate) && feeRate >= 0) ||
    (typeof shrinkRate === 'number' &&
      Number.isFinite(shrinkRate) &&
      shrinkRate >= 0);
  if (!hasRate) return { ...noAdjustment, dryingFeeStatus: 'unavailable' };
  const points = Math.max(0, moisture - gate);
  if (points <= 0) {
    return {
      ...noAdjustment,
      dryingService: true,
      dryingFeeStatus: 'not_required',
    };
  }
  const grossFeeCents =
    typeof feeRate === 'number' && Number.isFinite(feeRate) && feeRate >= 0
      ? Math.round(quantity * feeRate * points)
      : 0;
  const paidValue = input.dryingFeePaidCents;
  const claimedPaid =
    typeof paidValue === 'number' && Number.isFinite(paidValue) && paidValue > 0
      ? Math.round(paidValue)
      : 0;
  const dryingFeeAlreadyPaidCents = Math.min(grossFeeCents, claimedPaid);
  const shrinkPct =
    typeof shrinkRate === 'number' &&
    Number.isFinite(shrinkRate) &&
    shrinkRate >= 0
      ? Math.min(99.999, points * shrinkRate)
      : 0;
  const shrinkQuantityBu = quantity * (shrinkPct / 100);
  return {
    dryingService: true,
    dryingFeeStatus:
      grossFeeCents > dryingFeeAlreadyPaidCents ? 'charged' : 'not_required',
    dryingFeeCents: grossFeeCents - dryingFeeAlreadyPaidCents,
    dryingFeeAlreadyPaidCents,
    shrinkQuantityBu,
    paidQuantityBu: quantity - shrinkQuantityBu,
    shrinkPct,
  };
}

/** Lot-carried fields that recover a quality-adjusted settled value at sale. */
export interface SettledLotPricingInput {
  readonly quantity: number;
  readonly valueCents?: number;
  readonly valueCentsPerUnit?: number | null;
  readonly settledValueFactor?: number | null;
  readonly stateDerivedValueFactor?: boolean;
  /**
   * Whether the lot carries verified lineage. Untraceable lots are docked a
   * published share so lineage has a real price effect even on grain, whose
   * spot path does not require a residue test. Absent = no lineage signal.
   */
  readonly traceable?: boolean;
  /**
   * True when the booked value is an accounting cost basis only and must never
   * cap the payable price (finished goods, graded packhouse registers and
   * premium direct channels whose engine-derived premium the book must not
   * swallow).
   */
  readonly bookValueIsCostBasisOnly?: boolean;
  /**
   * Active market-event price multiplier (for example a `price_spike` 1.32x
   * bump). Purpose: an event-driven quote must be able to pay above the
   * harvested book value; the book cap is lifted by the same published
   * multiplier so the spike's realised proceeds are not swallowed. Absent or
   * `<= 1` leaves the legacy book cap untouched.
   * Owner: markets; Sync: read `state.market.spikeMultiplier`.
   */
  readonly eventPriceMultiplier?: number;
  readonly qualityIndex?: number | null;
  readonly basePriceCentsPerUnit?: number | null;
  readonly grade?: string | null | undefined;
  readonly marketPriceCentsPerUnit: number;
  /** Buyer reputation score applied after the grade floor (neutral = 50). */
  readonly counterpartyScore?: number;
  /**
   * Resolved buyer-standing price multiplier (reputation blended with
   * delivery standing and regulator compliance), applied after the lot-value
   * cap exactly like `counterpartyScore`. Purpose: a sale outlet that has
   * already resolved its destination standing keeps the compliance factor and
   * can still pay the standing premium above a lot's harvested book value.
   * Owner: market sale paths; Sync: pass either this or `counterpartyScore`,
   * never both, or the buyer is multiplied twice.
   */
  readonly counterpartyPriceMultiplier?: number;
  /** Cash penalty from prior missed delivery windows, in cents. */
  readonly deliveryMissPenaltyCents?: number;
  readonly cropId?: string;
  readonly lotId?: string;
  readonly saleRefusal?: SaleRefusal | null;
  readonly hasStateSignedBuyer?: boolean;
  readonly incomePostedStamp?: string | null;
  /**
   * Lot-carried dock inputs, all state-derived from harvest/storage truth.
   * Purpose: DON, germination, bruise, moisture, splits and FM dock through
   * this choke point at every outlet instead of only where the grade ladder
   * reaches. Owner: market-sale-paths; Sync: magnitudes come from the
   * published crop-quality dock rows, never from a caller price claim.
   */
  readonly donRiskPct?: number | null;
  readonly germinationPct?: number | null;
  readonly bruisePct?: number | null;
  readonly moisturePct?: number | null;
  readonly splitsPct?: number | null;
  readonly foreignMaterialPct?: number | null;
  readonly severeMoisturePct?: number | null;
  readonly proteinPct?: number | null;
  readonly holdingDays?: number | null;
  readonly overheated?: boolean;
  /** Persisted crop-explicit refusal reason carried on the lot. */
  readonly refusalReason?: string | null;
  /** Persisted root-lot storage truth (clamp condition, rot, sugar/tare). */
  readonly storageQuality?: SettledStorageQuality | null;
  /**
   * When true, include the per-unit price-adjustment chain so a settlement
   * ticket can print each dock on its own line instead of folding the value
   * cap or reputation into the gross quote.
   */
  readonly includePriceBreakdown?: boolean;
  /**
   * True when the caller requested a forced-liquidation sale: proceeds are
   * capped at the published forced bucket mark of the lot's book value.
   */
  readonly liquidation?: boolean;
  /** Haircut bucket for a liquidation sale (defaults to `inventory`). */
  readonly liquidationBucket?: NavHaircutBucket;
}

/**
 * Per-unit price chain from the raw market quote through grade, lot-value cap,
 * storage dock, reputation, delivery penalty and crop dock, in the exact order
 * `settledLotPriceCents` applies them.
 */
export interface SettlementPriceBreakdown {
  readonly rawMarketCentsPerUnit: number;
  readonly gradeAdjustedCentsPerUnit: number;
  readonly afterValueCapCentsPerUnit: number;
  readonly afterStorageDockCentsPerUnit: number;
  readonly afterReputationCentsPerUnit: number;
  readonly afterDeliveryPenaltyCentsPerUnit: number;
  readonly afterTraceabilityCentsPerUnit: number;
  readonly finalCentsPerUnit: number;
}

/** Published discount applied to a lot with no verifiable lineage. */
export const UNTRACEABLE_LOT_DISCOUNT_SHARE = 0.02;

/** Resolved per-unit sale price and the state signals behind it. */
export interface SettledLotPrice {
  readonly priceCentsPerUnit: number;
  readonly settledValueCentsPerUnit: number | null;
  readonly gradeAdjustedMarketPriceCents: number;
  readonly grade: string;
  readonly source: 'lot-value' | 'market-grade';
  /**
   * True when the booked lot value capped the payable below the grade-adjusted
   * market quote. Purpose: publish the settlement basis so an agent can see
   * that a spiked market quote was not paid in full.
   */
  readonly bookCapped?: boolean;
  /**
   * Lot book value per unit that caps the payable when the market quote is
   * above it. Absent when the lot carries no persisted book value.
   */
  readonly bookValueCentsPerUnit?: number;
  /**
   * Published ceiling on the per-unit payable once the book-value cap is
   * applied (min of the book ceiling and the grade-adjusted market quote),
   * before storage dock, standing, delivery and traceability deductions.
   * Purpose: an agent can price the strongest close the lot can actually
   * realise instead of assuming the raw market quote is payable.
   */
  readonly maxPayableCentsPerUnit?: number;
  /** True when an active market event lifted the quote above the base close. */
  readonly eventAdjusted?: boolean;
  readonly refusal?: SaleRefusal;
  readonly refusalReason?: string;
  /** Shared zero-value disposal fallback when a sale is refused. */
  readonly disposal?: RefusedLotDisposal | null;
  /**
   * Exact total payable cents for the priced quantity, before per-unit whole
   * cent rounding. Purpose: a sub-12.5% storage loss on a low-priced produce
   * lot rounds a per-unit price back to the fresh quote; settling on this
   * total keeps the dock visible in the payment. Owner: market sale paths.
   */
  readonly totalPayableCents?: number;
  /** Per-unit deduction chain when the caller requests a ticket breakdown. */
  readonly priceBreakdown?: SettlementPriceBreakdown;
  /** Book × forced haircut realization record for a liquidation-mode sale. */
  readonly forcedLiquidation?: ForcedLiquidationRealization;
}

/** True when a field holds a usable positive finite number. */
function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/**
 * Resolves the price a lot must settle at: the engine quote is authoritative, the
 * lot's settled value is only a cost basis that can reduce but never exceed it
 * (finished goods, graded packhouse registers and premium direct channels
 * excepted: their engine-derived premium is the price authority, not the book).
 * No sale caller can set either input.
 */
export function settledLotPriceCents(
  input: SettledLotPricingInput,
): SettledLotPrice {
  // Lot-carried quality truth overrides the passed grade label: DON at or
  // above the malting reject risk refuses the lot to sample; malting barley
  // below 95% germination falls to feed; bruise caps sound grades; moisture
  // above the severe gate samples the lot. A caller label cannot clear these.
  const donRisk =
    typeof input.donRiskPct === 'number' && Number.isFinite(input.donRiskPct)
      ? input.donRiskPct
      : 0;
  const germination =
    typeof input.germinationPct === 'number' &&
    Number.isFinite(input.germinationPct)
      ? input.germinationPct
      : 100;
  const bruise =
    typeof input.bruisePct === 'number' && Number.isFinite(input.bruisePct)
      ? Math.max(0, input.bruisePct)
      : 0;
  const moisture =
    typeof input.moisturePct === 'number' && Number.isFinite(input.moisturePct)
      ? input.moisturePct
      : null;
  const severeMoisture =
    typeof input.severeMoisturePct === 'number' &&
    Number.isFinite(input.severeMoisturePct)
      ? input.severeMoisturePct
      : input.cropId === 'dry_bean'
        ? DRY_BEAN_SEVERE_MOISTURE_PCT
        : null;
  const rawGrade =
    typeof input.grade === 'string' && input.grade.length > 0
      ? input.grade
      : 'US No. 1';
  const resolvedGrade =
    donRisk >= MALTING_DON_REJECT_RISK_PCT
      ? 'sample'
      : rawGrade === 'malting' && germination < 95
        ? 'feed'
        : bruise >= 25 && (rawGrade === 'US No. 1' || rawGrade === 'US No. 2')
          ? 'sample'
          : bruise >= 10 && rawGrade === 'US No. 1'
            ? 'US No. 2'
            : severeMoisture !== null &&
                moisture !== null &&
                moisture > severeMoisture
              ? 'sample'
              : rawGrade;
  // Crop-explicit refusal matrix, evaluated before any settlement ticket is
  // built so hard refusals pay zero and malting refusals cap the grade. Caller
  // grade labels cannot clear a persisted refusal reason.
  const cropDecision = cropQualityRefusal({
    ...(input.cropId === undefined ? {} : { cropId: input.cropId }),
    ...(input.lotId === undefined ? {} : { lotId: input.lotId }),
    grade: resolvedGrade,
    ...(moisture === null ? {} : { moisturePct: moisture }),
    ...(typeof input.splitsPct === 'number'
      ? { splitsPct: input.splitsPct }
      : {}),
    ...(typeof input.foreignMaterialPct === 'number'
      ? { foreignMaterialPct: input.foreignMaterialPct }
      : {}),
    ...(typeof input.donRiskPct === 'number'
      ? { donRiskPct: input.donRiskPct }
      : {}),
    ...(typeof input.germinationPct === 'number'
      ? { germinationPct: input.germinationPct }
      : {}),
    ...(typeof input.proteinPct === 'number'
      ? { proteinPct: input.proteinPct }
      : {}),
    ...(typeof input.holdingDays === 'number'
      ? { holdingDays: input.holdingDays }
      : {}),
    ...(input.overheated === undefined ? {} : { overheated: input.overheated }),
  });
  const grade = cropDecision?.grade ?? resolvedGrade;
  // A finished good's book value is cost only: the register quote is its
  // price authority, so the book must never cap the payable price. The
  // `processed_*` product id is state-derived (it comes from the lot), not a
  // caller mark, so every finished-good outlet gets the same treatment.
  const bookValueIsCostBasisOnly =
    input.bookValueIsCostBasisOnly === true ||
    (typeof input.cropId === 'string' && input.cropId.startsWith('processed_'));
  const persistedRefusal: SaleRefusal | null =
    typeof input.refusalReason === 'string' && input.refusalReason.length > 0
      ? {
          code: CROP_QUALITY_REFUSED_CODE,
          reason: input.refusalReason,
          ...(input.cropId === undefined ? {} : { crop: input.cropId }),
          ...(input.lotId === undefined ? {} : { lotId: input.lotId }),
        }
      : null;
  const marketPrice = isPositive(input.marketPriceCentsPerUnit)
    ? Math.round(input.marketPriceCentsPerUnit)
    : 0;
  const gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(
    marketPrice,
    grade,
    input.cropId,
  );
  const saleRefusal =
    input.saleRefusal ??
    (cropDecision !== null && cropDecision.zeroPayable === true
      ? saleRefusalFor(cropDecision)
      : null) ??
    persistedRefusal ??
    contractSaleRefusal({
      cropId: input.cropId ?? '',
      hasSignedBuyer: input.hasStateSignedBuyer === true,
      ...(input.lotId === undefined ? {} : { lotId: input.lotId }),
    });
  const refusalReason =
    saleRefusal?.reason ??
    (cropDecision !== null && cropDecision.zeroPayable === false
      ? cropDecision.reason
      : undefined);
  if (saleRefusal !== null && saleRefusal !== undefined) {
    return {
      priceCentsPerUnit: 0,
      settledValueCentsPerUnit: null,
      gradeAdjustedMarketPriceCents,
      grade,
      source: 'market-grade',
      refusal: saleRefusal,
      ...(refusalReason === undefined ? {} : { refusalReason }),
      disposal: refusedSaleDisposal(saleRefusal),
    };
  }
  // An unsellable/unquoted crop has no payable price. A booked lot value or
  // counterparty floor must never turn a zero market quote into cash.
  if (
    input.basePriceCentsPerUnit === null ||
    gradeAdjustedMarketPriceCents <= 0
  ) {
    return {
      priceCentsPerUnit: 0,
      settledValueCentsPerUnit: null,
      gradeAdjustedMarketPriceCents,
      grade,
      source: 'market-grade',
      refusal: unsellableCropRefusal(input.cropId ?? '', input.lotId),
      ...(refusalReason === undefined ? {} : { refusalReason }),
      disposal: refusedSaleDisposal(
        unsellableCropRefusal(input.cropId ?? '', input.lotId),
      ),
    };
  }
  const resolvedStandingMultiplier =
    input.counterpartyPriceMultiplier !== undefined &&
    Number.isFinite(input.counterpartyPriceMultiplier) &&
    input.counterpartyPriceMultiplier > 0
      ? input.counterpartyPriceMultiplier
      : input.counterpartyScore === undefined
        ? null
        : reputationPriceMultiplier(input.counterpartyScore);
  const applyReputationOnly = (price: number): number =>
    resolvedStandingMultiplier === null
      ? price
      : Math.max(1, Math.round(price * resolvedStandingMultiplier));
  const deliveryPenaltyPerUnit =
    input.deliveryMissPenaltyCents !== undefined &&
    input.deliveryMissPenaltyCents > 0
      ? Math.round(input.deliveryMissPenaltyCents / Math.max(1, input.quantity))
      : 0;
  const applyDeliveryPenalty = (price: number): number =>
    Math.max(1, price - deliveryPenaltyPerUnit);
  const basePrice = isPositive(input.basePriceCentsPerUnit)
    ? input.basePriceCentsPerUnit
    : marketPrice;
  const incomeAlreadyPosted = input.incomePostedStamp === STRAW_INCOME_POST_KEY;
  const explicitPerUnit =
    !incomeAlreadyPosted && isPositive(input.valueCentsPerUnit)
      ? Math.round(input.valueCentsPerUnit)
      : null;
  let settledValueCentsPerUnit: number | null = null;
  if (explicitPerUnit !== null) {
    settledValueCentsPerUnit = explicitPerUnit;
  } else if (
    !incomeAlreadyPosted &&
    isPositive(input.valueCents) &&
    isPositive(input.quantity)
  ) {
    settledValueCentsPerUnit = Math.round(input.valueCents / input.quantity);
  } else if (isPositive(input.settledValueFactor) && isPositive(basePrice)) {
    settledValueCentsPerUnit = Math.round(basePrice * input.settledValueFactor);
  } else if (isPositive(input.qualityIndex) && isPositive(basePrice)) {
    settledValueCentsPerUnit = Math.round(basePrice * input.qualityIndex);
  }
  // Published per-unit dock rows by crop, applied after the grade haircut. A
  // null-price (cover) crop never reaches here (the unsellable guard refuses
  // it). Unsigned sugar_beet intentionally settles at the 0.8x spot_fallback
  // book factor via its lot value, not a hard no_contract refusal.
  const dockCentsPerUnit =
    input.cropId === 'barley'
      ? barleyMoistureDockCentsPerBu(moisture)
      : input.cropId === 'dry_bean'
        ? dryBeanDockCentsPerLb({
            ...(moisture === null ? {} : { moisturePct: moisture }),
            ...(typeof input.splitsPct === 'number'
              ? { splitsPct: input.splitsPct }
              : {}),
            ...(typeof input.foreignMaterialPct === 'number'
              ? { foreignMaterialPct: input.foreignMaterialPct }
              : {}),
          })
        : 0;
  const applyDock = (price: number): number =>
    dockCentsPerUnit > 0 ? Math.max(1, price - dockCentsPerUnit) : price;
  // Lineage has a price consequence even where the residue draw does not run:
  // a lot with no stable identity is docked so traceable grain settles higher.
  const traceabilityDiscount =
    input.traceable === false ? UNTRACEABLE_LOT_DISCOUNT_SHARE : 0;
  const applyTraceability = (price: number): number =>
    traceabilityDiscount > 0
      ? Math.max(1, Math.round(price * (1 - traceabilityDiscount)))
      : price;
  // Persisted root storage truth docks the payable even before a Night decay
  // pass rewrites `valueCents`; a shrink pass stamps `settledLossPct` so this
  // dock only carries the un-applied remainder instead of stacking a second
  // haircut on an already value-reduced lot.
  const storageDock = rootStorageSettlementDock(input.storageQuality);
  const applyStorageCap = (price: number): number =>
    storageDock > 0
      ? Math.min(
          price,
          Math.max(
            1,
            Math.round(gradeAdjustedMarketPriceCents * (1 - storageDock)),
          ),
        )
      : price;
  const priceChain = (afterValueCap: number): SettlementPriceBreakdown => {
    const afterStorage = applyStorageCap(Math.max(1, afterValueCap));
    const afterReputation = applyReputationOnly(afterStorage);
    const afterPenalty = applyDeliveryPenalty(afterReputation);
    const afterDock = applyDock(afterPenalty);
    const finalPrice = applyTraceability(afterDock);
    return {
      rawMarketCentsPerUnit: marketPrice,
      gradeAdjustedCentsPerUnit: gradeAdjustedMarketPriceCents,
      afterValueCapCentsPerUnit: Math.max(1, afterValueCap),
      afterStorageDockCentsPerUnit: afterStorage,
      afterReputationCentsPerUnit: afterReputation,
      afterDeliveryPenaltyCentsPerUnit: afterPenalty,
      afterTraceabilityCentsPerUnit: finalPrice,
      finalCentsPerUnit: finalPrice,
    };
  };
  // Exact total payable, computed before the per-unit whole-cent rounding. A
  // storage loss that rounds a per-unit price back to the fresh quote still
  // docks the payment here (e.g. 0.11 loss on 5,000 lb at 4 c/lb).
  const pricedQuantity = isPositive(input.quantity) ? input.quantity : 0;
  const totalPayableFor = (exactUnitPayable: number): number | undefined => {
    if (!(pricedQuantity > 0) || !Number.isFinite(exactUnitPayable)) {
      return undefined;
    }
    let total = exactUnitPayable * pricedQuantity;
    if (storageDock > 0) {
      total = Math.min(
        total,
        gradeAdjustedMarketPriceCents * (1 - storageDock) * pricedQuantity,
      );
    }
    if (dockCentsPerUnit > 0) {
      total = Math.max(1, total - dockCentsPerUnit * pricedQuantity);
    }
    if (resolvedStandingMultiplier !== null) {
      total = Math.max(
        1,
        Math.round(total * resolvedStandingMultiplier) -
          (input.deliveryMissPenaltyCents ?? 0),
      );
    }
    if (traceabilityDiscount > 0) {
      total = Math.max(1, Math.round(total * (1 - traceabilityDiscount)));
    }
    return Math.max(1, Math.round(total));
  };
  // Forced-liquidation mode realizes at most the published forced bucket mark
  // of the lot's book value (and never above the engine quote). This is the
  // sale-path reader of FORCED_LIQUIDATION_HAIRCUTS: the forced NAV mark and
  // a forced sale now agree bucket-for-bucket.
  const liquidationRequested = input.liquidation === true;
  const liquidationBucket: NavHaircutBucket =
    input.liquidationBucket ?? 'inventory';
  const liquidationBookCents = (() => {
    if (isPositive(input.valueCents)) return Math.round(input.valueCents);
    if (isPositive(input.valueCentsPerUnit) && pricedQuantity > 0) {
      return Math.round(input.valueCentsPerUnit * pricedQuantity);
    }
    if (explicitPerUnit !== null && pricedQuantity > 0) {
      return Math.round(explicitPerUnit * pricedQuantity);
    }
    if (
      isPositive(input.settledValueFactor) &&
      isPositive(basePrice) &&
      pricedQuantity > 0
    ) {
      return Math.round(basePrice * input.settledValueFactor * pricedQuantity);
    }
    if (
      isPositive(input.qualityIndex) &&
      isPositive(basePrice) &&
      pricedQuantity > 0
    ) {
      return Math.round(basePrice * input.qualityIndex * pricedQuantity);
    }
    return null;
  })();
  const applyLiquidation = (result: SettledLotPrice): SettledLotPrice => {
    if (!liquidationRequested || liquidationBookCents === null) return result;
    const quoteCents =
      result.totalPayableCents ??
      Math.round(result.priceCentsPerUnit * (pricedQuantity || 1));
    const realization = forcedLiquidationRealization({
      bookCents: liquidationBookCents,
      quoteCents,
      bucket: liquidationBucket,
    });
    const cappedUnit =
      pricedQuantity > 0
        ? Math.floor(realization.realizedCents / pricedQuantity)
        : result.priceCentsPerUnit;
    return {
      ...result,
      priceCentsPerUnit: Math.min(result.priceCentsPerUnit, cappedUnit),
      totalPayableCents: realization.realizedCents,
      forcedLiquidation: realization,
    };
  };
  const eventMultiplier =
    typeof input.eventPriceMultiplier === 'number' &&
    Number.isFinite(input.eventPriceMultiplier) &&
    input.eventPriceMultiplier > 1
      ? input.eventPriceMultiplier
      : 1;
  if (
    settledValueCentsPerUnit !== null &&
    Number.isSafeInteger(settledValueCentsPerUnit) &&
    settledValueCentsPerUnit > 0
  ) {
    // Book value is a cost basis, never a price claim above the engine quote.
    // A persisted quality value factor above one (sugar beet) is state-derived
    // and may raise the payable price; no caller argument can set either side.
    // An active market event lifts the book cap by the same published
    // multiplier so the spiked quote is not swallowed by the harvested cost.
    const stateFactor =
      input.stateDerivedValueFactor === true &&
      isPositive(input.settledValueFactor)
        ? Math.min(input.settledValueFactor, 1.2)
        : 1;
    const eventLiftedBook =
      eventMultiplier > 1
        ? Math.round(settledValueCentsPerUnit * eventMultiplier)
        : settledValueCentsPerUnit;
    const payable = bookValueIsCostBasisOnly
      ? gradeAdjustedMarketPriceCents
      : stateFactor > 1
        ? Math.round(gradeAdjustedMarketPriceCents * stateFactor)
        : Math.min(eventLiftedBook, gradeAdjustedMarketPriceCents);
    const exactUnit = bookValueIsCostBasisOnly
      ? gradeAdjustedMarketPriceCents
      : stateFactor > 1
        ? gradeAdjustedMarketPriceCents * stateFactor
        : isPositive(input.valueCents) && pricedQuantity > 0
          ? Math.min(
              (input.valueCents / pricedQuantity) * eventMultiplier,
              gradeAdjustedMarketPriceCents,
            )
          : payable;
    const bookCapped =
      !bookValueIsCostBasisOnly &&
      stateFactor <= 1 &&
      payable < gradeAdjustedMarketPriceCents;
    const totalPayableCents = totalPayableFor(exactUnit);
    const chain = priceChain(payable);
    return applyLiquidation({
      priceCentsPerUnit: chain.finalCentsPerUnit,
      settledValueCentsPerUnit,
      gradeAdjustedMarketPriceCents,
      grade,
      source: 'lot-value',
      bookCapped,
      bookValueCentsPerUnit: settledValueCentsPerUnit,
      maxPayableCentsPerUnit: payable,
      eventAdjusted: eventMultiplier > 1,
      ...(totalPayableCents === undefined ? {} : { totalPayableCents }),
      ...(input.includePriceBreakdown === true
        ? { priceBreakdown: chain }
        : {}),
      ...(refusalReason === undefined ? {} : { refusalReason }),
    });
  }
  const marketTotalPayableCents = totalPayableFor(
    gradeAdjustedMarketPriceCents,
  );
  const marketChain = priceChain(gradeAdjustedMarketPriceCents);
  return applyLiquidation({
    priceCentsPerUnit: marketChain.finalCentsPerUnit,
    settledValueCentsPerUnit: null,
    gradeAdjustedMarketPriceCents,
    grade,
    source: 'market-grade',
    bookCapped: false,
    maxPayableCentsPerUnit: gradeAdjustedMarketPriceCents,
    eventAdjusted: eventMultiplier > 1,
    ...(marketTotalPayableCents === undefined
      ? {}
      : { totalPayableCents: marketTotalPayableCents }),
    ...(input.includePriceBreakdown === true
      ? { priceBreakdown: marketChain }
      : {}),
    ...(refusalReason === undefined ? {} : { refusalReason }),
  });
}

/**
 * Exact total payable cents for a (possibly partial) sale of a priced lot.
 * Purpose: settle a storage-docked lot on the whole payment instead of a
 * per-unit price that whole-cent rounding pulled back to the fresh quote.
 * Owner: market sale paths; Sync: used by every cash-settlement handler.
 */
export function settledLotPaymentCents(
  settled: SettledLotPrice,
  soldQuantity: number,
  lotQuantity: number = soldQuantity,
): number {
  if (
    settled.totalPayableCents !== undefined &&
    lotQuantity > 0 &&
    soldQuantity > 0
  ) {
    if (Math.abs(soldQuantity - lotQuantity) < 1e-9) {
      return settled.totalPayableCents;
    }
    return Math.max(
      1,
      Math.round(settled.totalPayableCents * (soldQuantity / lotQuantity)),
    );
  }
  return Math.max(1, Math.round(settled.priceCentsPerUnit * soldQuantity));
}

/** Engine-derived per-bushel premiums paid at specialty settlement. */
export const MALTING_PREMIUM_CENTS_PER_BU = 150;
export const MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40;
export { MAX_IP_PREMIUM_CENTS_PER_BU } from './specialty-contracts.ts';

export interface MaltingBarleyPriceAdjustment {
  readonly applied: boolean;
  readonly specsMet: boolean;
  readonly premiumCentsPerBu: number;
  readonly feedDiscountCentsPerBu: number;
  readonly reason: string;
}

/**
 * One per-unit malting adjustment authority for every barley sale rail.
 * Purpose: spot and elevator must pay the same published premium (bounded by
 * the lot's in-band quality gradient) or the same feed deduction. Owner:
 * market sale paths; Sync: both sale tools read this helper rather than
 * restating the premium constant.
 */
export function maltingBarleyPriceAdjustment(input: {
  readonly grade: string | null | undefined;
  readonly proteinPct?: number | null;
  readonly moisturePct?: number | null;
  readonly germinationPct?: number | null;
  readonly donRiskPct?: number | null;
  readonly fusariumRejected?: boolean;
}): MaltingBarleyPriceAdjustment {
  if (input.grade !== 'malting' && input.grade !== 'feed') {
    return {
      applied: false,
      specsMet: false,
      premiumCentsPerBu: 0,
      feedDiscountCentsPerBu: 0,
      reason: 'lot is not a malting/feed barley lot',
    };
  }
  const claim = maltingClaimForLot({
    proteinPct: input.proteinPct,
    moisturePct: input.moisturePct,
    germinationPct: input.germinationPct,
    donRiskPct: input.donRiskPct,
    fusariumRejected: input.fusariumRejected,
  });
  if (claim.missingSpec) {
    return {
      applied: true,
      specsMet: false,
      premiumCentsPerBu: 0,
      feedDiscountCentsPerBu: MALTING_FEED_DISCOUNT_CENTS_PER_BU,
      reason: claim.reason,
    };
  }
  if (input.grade === 'malting' && claim.accepted) {
    const factor = Math.max(1, Math.min(1.08, claim.valueFactor));
    return {
      applied: true,
      specsMet: true,
      premiumCentsPerBu: Math.round(
        MALTING_PREMIUM_CENTS_PER_BU * (factor / 1.08),
      ),
      feedDiscountCentsPerBu: 0,
      reason: claim.reason,
    };
  }
  return {
    applied: true,
    specsMet: false,
    premiumCentsPerBu: 0,
    feedDiscountCentsPerBu: MALTING_FEED_DISCOUNT_CENTS_PER_BU,
    reason: claim.reason,
  };
}

/**
 * Grade-to-multiplier table for product sales, derived from the canonical haircut
 * table so every grade table agrees; retained for existing consumers.
 */
export const GRADE_MULTIPLIERS: Readonly<Record<string, number>> =
  Object.freeze(
    Object.fromEntries(
      Object.entries(GRADE_DISCOUNTS).map(([grade, discount]) => [
        grade,
        Math.max(0, Math.min(1.5, Math.round((1 - discount) * 1000) / 1000)),
      ]),
    ),
  );

/**
 * Bounded multiplier for a product lot grade. A missing grade is neutral
 * (1); an unrecognised label takes the canonical default haircut rather than
 * being silently treated as sound.
 */
export function gradeMultiplier(grade: string | null | undefined): number {
  if (typeof grade !== 'string' || grade.length === 0) return 1;
  const value = GRADE_MULTIPLIERS[grade] ?? 1 - gradeDiscountRate(grade);
  return Math.max(0.25, Math.min(1.5, value));
}
