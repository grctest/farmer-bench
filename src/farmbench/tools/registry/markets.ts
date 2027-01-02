/** Defines agent tools for commodity sales, market information, and contracts. */

import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import { CULL_PRODUCT_BY_SPECIES } from '../../engine/animal-enterprises.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import { herdCullProductId } from '../../engine/calibrated-livestock.ts';
import {
  certificationsWithTransitional,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { contractReviewBlock } from '../../engine/consultation.ts';
import {
  CONTRACTOR_SERVICE_IDS,
  type ContractorService,
  contractorAdjustedRemainingPct,
  contractorFeeMultiplier,
  contractorPriceRateCents,
  contractorWeekQuote,
} from '../../engine/contractor-capacity.ts';
import { STRAW_BEDDING_CENTS_PER_KG } from '../../engine/crop-operations.ts';
import { effectiveGradeForLot } from '../../engine/drying.ts';
import { isFlowerLot } from '../../engine/flower-contract.ts';
import { isFlowerGrade } from '../../engine/flower-quality.ts';
import {
  apiarySaleBlocked,
  herdWithdrawalActive,
  honeyResidueViolationActive,
  lotConsumptionBlock,
  lotWithdrawalProbe,
  matchingWithdrawalActive,
  residueTestAcrossLots,
  residueTestRequired,
  withPersistedResidueResults,
} from '../../engine/food-safety.ts';
import { forageLotSaleBlockReason } from '../../engine/forage.ts';
import {
  commodityReferenceFor,
  commodityReferenceMovePct,
  inputAvailabilityFactor,
} from '../../engine/input-market.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import { cullClassForHerd } from '../../engine/livestock-cohorts.ts';
import { resolvedHerdWeightKg } from '../../engine/livestock-growth.ts';
import { COHORT_MARKET_WEIGHT_KG } from '../../engine/livestock-health.ts';
import { saleableAnimalIds } from '../../engine/livestock-husbandry.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import {
  applyLateSaleDiscountCents,
  carcassGradeForHerd,
  carcassLotCents,
  DEFAULT_PROCESSOR_ID,
  dressingShareFor,
  PROCESSOR_PICKUP_DEFAULT_DAYS,
  processorBookedHead,
  processorCapacityForState,
  processorDeliveryAcceptance,
  processorDeliveryRejectionTool,
  processorDeliverySlots,
  processorMeatProductId,
  processorTransportSettlement,
  processorWeightBounds,
  resolveCatalogProcessorId,
  resolveProcessorDeliveryTerms,
  TRANSPORT_HOURS_TO_PROCESSOR,
  withProcessorSlotBooking,
} from '../../engine/livestock-processing.ts';
import {
  livestockSaleGate,
  procedureAdjustedSaleCents,
} from '../../engine/livestock-sale-gate.ts';
import {
  livestockSaleBookValueEntries,
  removeHeadAndValue,
} from '../../engine/livestock-value.ts';
import {
  herdWelfare,
  procedureSaleMultiplier,
  WELFARE_MINIMUM_STANDARD,
  welfareBand,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import { adviceBasisLockDecision } from '../../engine/market-advice.ts';
import {
  appendBoundedMarketNotices,
  marketRhythmStatus,
} from '../../engine/market-rhythm.ts';
import {
  BUSHEL_ONLY_UNIT,
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
  gradeMultiplier,
  hasOpenBuyerContract,
  lotQualityPricingInputs,
  NON_BUSHEL_LOT_CODE,
  qualityAdjustedPriceCents,
  STRAW_INCOME_POST_KEY,
  settledLotPriceCents,
  strawIncomeAlreadyPosted,
  withSaleRefusalPersisted,
} from '../../engine/market-sale-paths.ts';
import {
  depositFuturesMargin,
  futuresSettlementEntries,
  marketEventReadout,
  nextFuturesPositionId,
  nextScheduledRowId,
} from '../../engine/market-system.ts';
import {
  priceHtaContract,
  signForwardContract,
} from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  exchangeFeeCents,
  FUTURES_INITIAL_MARGIN_RATE,
  type FuturesPosition,
  futuresMarkPriceCents,
  futuresQuoteCents,
  IGNORED_SALE_PRICE_ARGS,
  marketCrop as marketCropId,
  marketPrice,
  postExchangeFee,
  sellSpotLot,
} from '../../engine/markets.ts';
import {
  COUNTERPARTY,
  getInputSupplierReputationScore,
  inputSupplierReputationKey,
  processorReputationKey,
  recordWelfareReputation,
  reputationBand,
  reputationServiceFeeMultiplier,
  reputationTermsMultiplier,
} from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { consumeInventoryQuantity } from '../../engine/storage-logistics.ts';
import { activeSupplyShocks } from '../../engine/supply-shocks.ts';
import {
  spotSaleFrictionCents,
  transactionRoundTripLossCents,
} from '../../engine/transaction-friction.ts';
import {
  finishedGoodPriceCentsPerKg,
  finishedGoodSaleGate,
  finishedGoodSaleGrade,
  finishedGoodSaleRefusal,
  gradedLotSaleGate,
} from '../../engine/value-added-processing.ts';
import { FINISHED_GOOD_PRICE_ARGS } from '../finished-good-price-args.ts';
import {
  cullQuoteForHerd,
  sellLivestockProduct,
} from '../livestock/registry-livestock.ts';
import { manageProcessorQueue } from '../livestock/registry-livestock-depth.ts';
import { managePickup } from '../livestock/registry-livestock-pickup.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { contractorContext } from './machinery/hire-contractor.ts';
import { inputMarketQuote, varietySeedQuote } from './market-input-quote.ts';
import {
  ignoredMarketReadArgs,
  inputMarketExtras,
} from './market-input-read.ts';
import { cropSaleRedirectFor } from './market-sale-redirect.ts';
import { sellSpotToolEntries } from './markets-tool-sell-spot.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

export { FINISHED_GOOD_PRICE_ARGS } from '../finished-good-price-args.ts';

/**
 * Sells a `straw-bedding` byproduct lot at the engine bedding price.
 * Purpose: straw is a saleable byproduct, not a NAV-only asset, and the
 * once-key guard stops the same lot's booked value from posting to other
 * income twice. Owner: markets registry. Sync: `STRAW_BEDDING_CENTS_PER_KG`
 * and `STRAW_INCOME_POST_KEY`.
 */
export function sellStrawBeddingLot(
  state: FarmState,
  quantity: number,
  requestedLotId?: string,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly lotId: string;
      readonly quantity: number;
      readonly priceCentsPerKg: number;
      readonly revenueCents: number;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly reason?: string;
      readonly enablingTool?: string;
    } {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      reason: 'straw-bedding sale quantity must be positive',
    };
  }
  const lots = state.inventory.filter(
    (candidate) =>
      candidate.productId === 'straw-bedding' && candidate.quantity > 0,
  );
  const pool =
    requestedLotId === undefined
      ? lots
      : lots.filter((candidate) => candidate.id === requestedLotId);
  if (requestedLotId !== undefined && pool.length === 0) {
    return {
      ok: false,
      code: 'NO_SUCH_LOT',
      reason: 'no straw-bedding lot with this id',
    };
  }
  const saleable = pool.filter(
    (candidate) => !strawIncomeAlreadyPosted(candidate),
  );
  const lot =
    saleable.find((candidate) => candidate.quantity >= quantity - 1e-9) ??
    saleable[0];
  if (lot === undefined || lot.quantity < quantity - 1e-9) {
    return {
      ok: false,
      code: 'INSUFFICIENT_INVENTORY',
      reason: 'no unsold straw-bedding lot with that quantity',
    };
  }
  const priceCentsPerKg = STRAW_BEDDING_CENTS_PER_KG;
  const revenueCents = Math.round(quantity * priceCentsPerKg);
  const inventory = consumeInventoryQuantity(
    state.inventory,
    lot.id,
    quantity,
  ).map((candidate) =>
    candidate.id === lot.id
      ? { ...candidate, incomePostedStamp: STRAW_INCOME_POST_KEY }
      : candidate,
  );
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Straw bedding sale: ${lot.id}`,
    [
      { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: revenueCents,
      },
    ],
    undefined,
    lot.fieldId,
  );
  return {
    ok: true,
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    lotId: lot.id,
    quantity,
    priceCentsPerKg,
    revenueCents,
  };
}

/** Sells a finished-good lot at its engine-controlled catalog price.
 *
 * Callers never set the price: revenue comes from the provisional finished-good
 * price register, and the sale is posted and inventory-reduced by `sellSpotLot`.
 */
export function sellFinishedGoodLot(
  state: FarmState,
  product: string,
  quantity: number,
  memo: string,
  catalog?: Parameters<typeof finishedGoodPriceCentsPerKg>[1],
  requestedLotId?: string,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly lotId: string;
      readonly priceCentsPerKg: number;
      readonly revenueCents: number;
      readonly grade?: string;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly reason?: string;
      readonly enablingTool?: string;
    } {
  const registerPriceCentsPerKg = finishedGoodPriceCentsPerKg(product, catalog);
  if (registerPriceCentsPerKg === undefined) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, code: 'INVALID_SALE' };
  }
  const standingBlock = buyerStandingBlock(state, 'elevator');
  if (standingBlock !== null) return { ok: false, code: standingBlock.code };
  const reviewBlock = contractReviewBlock(state);
  if (reviewBlock !== null) return { ok: false, code: reviewBlock.code };
  const productLots = state.inventory.filter(
    (candidate) => candidate.productId === product && candidate.quantity > 0,
  );
  // A caller `lotId` selects the exact finished batch; without one the outlet
  // sells the oldest eligible lot (FIFO by id). A requested lot that is not a
  // product lot is NO_SUCH_LOT rather than silently selling another batch.
  const lots =
    requestedLotId === undefined
      ? productLots
      : productLots.filter((candidate) => candidate.id === requestedLotId);
  if (requestedLotId !== undefined && lots.length === 0) {
    return { ok: false, code: 'NO_SUCH_LOT' };
  }
  const batches = state.extendedSystems?.valueAdded?.batches ?? [];
  const producedOrdinal = (lotId: string): number => {
    const batch = batches.find((entry) => entry.outputLotId === lotId);
    return batch === undefined
      ? Number.POSITIVE_INFINITY
      : batch.producedYearIndex * DAYS_PER_CROP_YEAR + batch.producedDay;
  };
  const saleableLots = lots
    .filter(
      (candidate) =>
        finishedGoodSaleGate(state, candidate, state.clock) === null &&
        gradedLotSaleGate(state, candidate, state.clock) === null,
    )
    .sort(
      (left, right) =>
        producedOrdinal(left.id) - producedOrdinal(right.id) ||
        left.id.localeCompare(right.id),
    );
  const lot =
    saleableLots.find((candidate) => candidate.quantity >= quantity - 1e-9) ??
    saleableLots[0] ??
    lots[0];
  if (lot === undefined || lot.quantity < quantity - 1e-9) {
    return { ok: false, code: 'INSUFFICIENT_INVENTORY' };
  }
  // Finished flower goods price from their persisted florist grade; other
  // finished goods carry the line's profile grade and stay grade-blind at
  // both outlets (the register price plus the stamped `netPriceMultiplier`
  // is the authority), so a downgraded label never diverges between them.
  const flowerGood =
    isFlowerLot(lot) ||
    isFlowerGrade(lot.grade) ||
    lot.storageQuality?.flowerQuality !== undefined;
  const grade = flowerGood ? finishedGoodSaleGrade(lot) : undefined;
  let priceCentsPerKg =
    grade === undefined
      ? registerPriceCentsPerKg
      : qualityAdjustedPriceCents(registerPriceCentsPerKg, grade);
  // A finished good inherits the source milk lot's settled quality multiplier,
  // so discounted milk cannot be processed into a full-price batch.
  const inheritedQuality = (lot as { readonly netPriceMultiplier?: unknown })
    .netPriceMultiplier;
  if (
    typeof inheritedQuality === 'number' &&
    Number.isFinite(inheritedQuality)
  ) {
    priceCentsPerKg = Math.max(
      1,
      Math.round(
        priceCentsPerKg * Math.max(0.25, Math.min(1, inheritedQuality)),
      ),
    );
  }
  const lien = lienSaleGuard(state.programsState?.applications ?? [], lot.id);
  if (!lien.allowed) {
    return { ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' };
  }
  const gradedBlock = gradedLotSaleGate(state, lot, state.clock);
  if (gradedBlock !== null) {
    return { ok: false, code: gradedBlock };
  }
  const isProcessed = product.startsWith('processed_');
  const originBatch = batches.find((batch) => batch.outputLotId === lot.id);
  if (isProcessed && originBatch === undefined) {
    return { ok: false, code: 'UNKNOWN_LOT' };
  }
  const fromLotId = (lot as { processedFromLotId?: unknown })
    .processedFromLotId;
  if (
    isProcessed &&
    typeof fromLotId !== 'string' &&
    originBatch?.sourceLotId === undefined
  ) {
    return { ok: false, code: 'UNKNOWN_LOT' };
  }
  if (
    isProcessed &&
    typeof fromLotId === 'string' &&
    originBatch?.sourceLotId !== undefined &&
    originBatch.sourceLotId !== fromLotId
  ) {
    return { ok: false, code: 'UNKNOWN_LOT' };
  }
  const saleBlock = finishedGoodSaleGate(state, lot, state.clock);
  if (saleBlock !== null) {
    const refusal = finishedGoodSaleRefusal(saleBlock, lot.id);
    if (refusal !== null) {
      return {
        ok: false,
        code: refusal.code,
        reason: refusal.reason,
        enablingTool: refusal.enablingTool,
      };
    }
  }
  // Secondary-outlet parity: grade, lien, review and the finished-good hold
  // are checked above; the shared guard adds the byproduct non-sale authority
  // so an input byproduct cannot leave through a finished-good sale.
  const settlementBlock = lotSettlementGuard({
    state,
    lots: [lot],
    foodSafety: false,
    graded: false,
    lien: false,
    consent: true,
  });
  if (settlementBlock !== null) {
    return { ok: false, code: settlementBlock.code };
  }
  const sale = sellSpotLot(
    state,
    lot.id,
    product,
    quantity,
    priceCentsPerKg,
    state.clock,
    0,
    quantity,
    memo,
    'cash',
    false,
    // The register price is the engine-owned reference for a finished good
    // that has no exchange quote.
    true,
    priceCentsPerKg,
  );
  const settledState = recordBuyerSale(
    sale.state,
    'elevator',
    sale.revenueCents,
  );
  const ledger = settledState.ledger;
  return {
    ok: true,
    state: {
      ...settledState,
      finance: {
        ...settledState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    lotId: lot.id,
    priceCentsPerKg,
    revenueCents: sale.revenueCents,
    ...(grade === undefined ? {} : { grade }),
  };
}

/** Expiry-year spellings the limit-order tools accept. */
const LIMIT_EXPIRY_YEAR_KEYS = [
  'expiresYearIndex',
  'expires_year_index',
  'dueYearIndex',
  'due_year_index',
] as const;

/** Days a limit order rests when the caller names no expiry. */
const DEFAULT_LIMIT_ORDER_EXPIRY_DAYS = 7;

/**
 * Closed provider-facing arg surface shared by `place_limit_order` and
 * `place_stop_order`: one lot or product identity, a positive quantity, a
 * positive crossing threshold under every advertised spelling, and the
 * year-anchored expiry aliases the handler reads.
 */
const LIMIT_ORDER_INPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    inventoryLotId: { type: 'string' },
    lotId: { type: 'string' },
    lot_id: { type: 'string' },
    productId: { type: 'string' },
    product_id: { type: 'string' },
    crop: { type: 'string' },
    cropId: { type: 'string' },
    quantity: { type: 'number' },
    quantityKg: { type: 'number' },
    qty: { type: 'number' },
    priceCents: { type: 'number' },
    priceCentsPerBu: { type: 'number' },
    price_cents_per_bu: { type: 'number' },
    expiresDay: { type: 'integer' },
    dueDay: { type: 'integer' },
    expiresYearIndex: { type: 'integer' },
    expires_year_index: { type: 'integer' },
    dueYearIndex: { type: 'integer' },
    due_year_index: { type: 'integer' },
  },
  anyOf: [
    { required: ['inventoryLotId'], properties: { inventoryLotId: {} } },
    { required: ['lotId'], properties: { lotId: {} } },
    { required: ['lot_id'], properties: { lot_id: {} } },
    { required: ['productId'], properties: { productId: {} } },
    { required: ['product_id'], properties: { product_id: {} } },
    { required: ['crop'], properties: { crop: {} } },
    { required: ['cropId'], properties: { cropId: {} } },
  ],
} as const;

/**
 * Anchors a limit-order expiry to a year. Purpose: a bare day earlier than
 * today means next year's occurrence, never an order that is due the moment it
 * is placed, and an explicitly past date is refused. An omitted expiry rests
 * for the published default horizon instead of expiring the same Night.
 * Owner: this domain.
 */
function resolveLimitExpiry(
  input: Record<string, unknown>,
  clock: { readonly yearIndex: number; readonly day: number },
):
  | { readonly dueDay: number; readonly dueYearIndex: number }
  | { readonly error: Record<string, unknown> } {
  const daySupplied = ['expiresDay', 'dueDay'].some(
    (key) => input[key] !== undefined,
  );
  const yearSupplied = LIMIT_EXPIRY_YEAR_KEYS.some(
    (key) => input[key] !== undefined,
  );
  const expiryYear = Math.round(
    numberArg(
      input,
      'expiresYearIndex',
      numberArg(input, 'dueYearIndex', clock.yearIndex),
    ),
  );
  let expiryDay: number;
  let dueYearIndex: number;
  if (daySupplied) {
    expiryDay = Math.round(
      numberArg(input, 'expiresDay', numberArg(input, 'dueDay', Number.NaN)),
    );
    dueYearIndex =
      !yearSupplied && expiryDay < clock.day ? expiryYear + 1 : expiryYear;
  } else {
    const absolute =
      clock.yearIndex * 365 + clock.day - 1 + DEFAULT_LIMIT_ORDER_EXPIRY_DAYS;
    expiryDay = (absolute % 365) + 1;
    dueYearIndex = Math.floor(absolute / 365);
  }
  if (
    !Number.isSafeInteger(expiryDay) ||
    expiryDay < 1 ||
    expiryDay > 365 ||
    !Number.isSafeInteger(dueYearIndex) ||
    dueYearIndex < clock.yearIndex ||
    (dueYearIndex === clock.yearIndex && expiryDay < clock.day)
  ) {
    return {
      error: {
        reason: 'expiry must be a day 1-365 today or later',
        expiresDay: expiryDay,
        expiresYearIndex: dueYearIndex,
        currentYearIndex: clock.yearIndex,
        currentDay: clock.day,
      },
    };
  }
  return { dueDay: expiryDay, dueYearIndex };
}

// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
/** Shared markets tool entries constant used across markets calculations. */
/**
 * Shared placement path for resting sell orders: `limit_order` crosses when
 * the Night close is at or above the threshold, `stop_order` when it is at or
 * below. Validates identity, quantity, threshold, expiry and bushel-only
 * eligibility at placement, returning an intent row with no cash or inventory
 * movement.
 */
function parkRestingOrder(
  state: FarmState,
  args: unknown,
  kind: 'limit_order' | 'stop_order',
) {
  const label = kind === 'stop_order' ? 'stop' : 'limit';
  const input = asRecord(args);
  const parkedProductId =
    stringArgAny(input, 'productId', 'product_id', 'crop', 'cropId') ||
    undefined;
  const parkedQuantity = numberArg(
    input,
    'quantity',
    numberArg(input, 'quantityKg', numberArg(input, 'qty', 0)),
  );
  const parkedLotId =
    stringArgAny(input, 'inventoryLotId', 'lotId', 'lot_id') || undefined;
  const limitPriceCents = numberArg(
    input,
    'priceCents',
    numberArg(
      input,
      'priceCentsPerBu',
      numberArg(input, 'price_cents_per_bu', 0),
    ),
  );
  const expiry = resolveLimitExpiry(input, state.clock);
  if ('error' in expiry) {
    return { state, code: 'VALIDATION_ERROR', data: expiry.error };
  }
  if (parkedProductId === undefined && parkedLotId === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: `a ${label} order needs an inventoryLotId or a productId`,
      },
    };
  }
  if (!Number.isFinite(limitPriceCents) || limitPriceCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'priceCents must be a positive crossing threshold',
        priceCents: limitPriceCents,
      },
    };
  }
  if (!(parkedQuantity > 0)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'quantity must be positive',
        quantity: parkedQuantity,
      },
    };
  }
  const parkedLot =
    parkedLotId === undefined
      ? undefined
      : state.inventory.find((lot) => lot.id === parkedLotId);
  if (parkedLotId !== undefined && parkedLot === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'inventoryLotId does not identify a lot in state',
        inventoryLotId: parkedLotId,
      },
    };
  }
  if (
    parkedLot !== undefined &&
    parkedProductId !== undefined &&
    parkedLot.productId !== parkedProductId
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'productId disagrees with the named lot product',
        productId: parkedProductId,
        inventoryLotId: parkedLotId,
        lotProductId: parkedLot.productId,
      },
    };
  }
  const cropBlock = bushelOnlyCropBlock(parkedProductId ?? '');
  const lotBlock =
    parkedLot === undefined ? null : bushelOnlyLotBlock(parkedLot);
  const block = cropBlock ?? lotBlock;
  if (block !== null) {
    return { state, code: block.code, data: { ...block } };
  }
  // A processed finished good has no bushel spot quote, so a resting order on
  // one can never cross at the Night close. Refuse at placement and point the
  // agent at the finished-good outlets that actually price it.
  if (
    parkedProductId?.startsWith('processed_') === true ||
    parkedLot?.productId.startsWith('processed_') === true
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        code: 'OK',
        reason: `${label} orders cannot price processed finished goods; sell through the finished-good outlets`,
        productId: parkedProductId ?? parkedLot?.productId,
        redirect: ['sell_direct', 'sell_product'],
        enablingTool: 'sell_direct',
      },
    };
  }
  if (parkedLot !== undefined && parkedLot.unit !== BUSHEL_ONLY_UNIT) {
    return {
      state,
      code: NON_BUSHEL_LOT_CODE,
      data: {
        reason: `${label} orders settle only in ${BUSHEL_ONLY_UNIT}; ${parkedLot.id} is ${parkedLot.unit}`,
        expectedUnit: BUSHEL_ONLY_UNIT,
        actualUnit: parkedLot.unit,
        lotId: parkedLot.id,
        productId: parkedLot.productId,
      },
    };
  }
  const item = {
    id: nextScheduledRowId(state),
    dueDay: expiry.dueDay,
    dueYearIndex: expiry.dueYearIndex,
    kind,
    amountCents: limitPriceCents,
    ...(parkedProductId === undefined ? {} : { productId: parkedProductId }),
    ...(parkedQuantity > 0 ? { quantity: parkedQuantity } : {}),
    ...(parkedLotId === undefined ? {} : { inventoryLotId: parkedLotId }),
  };
  return {
    state: { ...state, scheduled: [...state.scheduled, item] },
    code: 'OK',
    data: {
      ...item,
      status: 'resting',
      fillSimulated: false,
      fillsAt: 'night_close',
      cashEffectCents: 0,
      // Limit fills settle to cash; no receivable/deferred limit path exists.
      settlementAccount: 'cash',
      thresholdRole:
        kind === 'stop_order'
          ? 'maximum_trigger_price'
          : 'minimum_crossing_price',
      executionPricePolicy: 'engine_close',
      ...(expiry.dueDay === state.clock.day &&
      expiry.dueYearIndex === state.clock.yearIndex
        ? {
            warning: 'expires tonight: pass expiresDay to rest past today',
          }
        : {}),
    },
  };
}

export const marketsToolEntries: readonly OrderedToolDefinition[] = [
  ...sellSpotToolEntries,
  {
    order: 38,
    tool: {
      name: 'get_contractor_rate',
      domain: 'markets',
      action: 'get_contractor_rate',
      phase: '*',
      description:
        'Return the state-derived published contractor rate for a service and week; caller-supplied prices are ignored.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          service: { type: 'string' },
          operation: { type: 'string' },
          weekIndex: { type: 'integer', minimum: 0 },
          week_index: { type: 'integer', minimum: 0 },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const service =
          stringArg(input, 'service') || stringArg(input, 'operation');
        if (!CONTRACTOR_SERVICE_IDS.includes(service as ContractorService)) {
          return { state, code: 'UNKNOWN_SERVICE', data: { service } };
        }
        const weekRaw = input['weekIndex'] ?? input['week_index'];
        const weekIndex =
          weekRaw === undefined
            ? Math.floor((state.clock.day - 1) / 7)
            : weekRaw;
        if (
          typeof weekIndex !== 'number' ||
          !Number.isSafeInteger(weekIndex) ||
          weekIndex < 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'weekIndex' },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        try {
          const quote = contractorWeekQuote(
            seed,
            service as ContractorService,
            weekIndex,
            state.clock.yearIndex,
          );
          // Quote the same price basis the booking gate charges (CCH-M3):
          // standing scales the published rate through the service-fee
          // multiplier and the NPC arena adjusts capacity, never the reverse.
          const quoteContext = contractorContext(state, service, weekIndex);
          const adjusted = contractorAdjustedRemainingPct(quote, quoteContext);
          const rateCents = contractorPriceRateCents(quote, quoteContext);
          return {
            state,
            code: 'OK',
            data: {
              service,
              weekIndex,
              rateCents,
              quotedRatePerAcre: rateCents,
              baseRateCents: quote.baseRateCents,
              feeMultiplier: contractorFeeMultiplier(
                quoteContext.contractorScore ?? 50,
              ),
              remainingCapacityPct: adjusted,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'CONTRACTOR_UNAVAILABLE',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 42,
    tool: {
      name: 'get_transaction_friction',
      domain: 'markets',
      action: 'get_friction',
      phase: '*',
      description: 'Return round-trip loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const loss = transactionRoundTripLossCents(
          numberArg(input, 'buyCents', 0),
          numberArg(input, 'sellCents', 0),
          numberArg(input, 'feesCents', 0),
        );
        return { state, code: 'OK', data: { lossCents: loss } };
      },
    },
  },
  {
    order: 49,
    tool: {
      name: 'place_limit_order',
      domain: 'markets',
      action: 'place_limit',
      phase: 'M/A/E',
      description:
        "Park a limit order as a dated resting order. There is no intraday price path: the order is evaluated only at the Night close and fills at the engine quote when the close crosses the limit. A scheduled market report lands later in the same Night after this sweep, so an order resting on a report day fills at that day's pre-report close and the report is visible on the next morning. Lots failing lien, specialty-identity, finished-good or severe-moisture gates are rejected before settlement; unfilled orders expire on their due day, which defaults to 7 days from today when expiresDay is omitted. Placing the order moves no cash or inventory.",
      inputSchema: LIMIT_ORDER_INPUT_SCHEMA,
      invoke: (state, args) => parkRestingOrder(state, args, 'limit_order'),
    },
  },
  {
    order: 49.05,
    tool: {
      name: 'place_stop_order',
      domain: 'markets',
      action: 'place_stop',
      phase: 'M/A/E',
      description:
        'Park a sell stop order as a dated resting order. There is no intraday price path: the order is evaluated only at the Night close and fills at the engine quote when the close is at or below the stop trigger. Lots failing lien, specialty-identity, finished-good or severe-moisture gates are rejected before settlement; unfilled orders expire on their due day, which defaults to 7 days from today when expiresDay is omitted. Placing the order moves no cash or inventory.',
      inputSchema: LIMIT_ORDER_INPUT_SCHEMA,
      invoke: (state, args) => parkRestingOrder(state, args, 'stop_order'),
    },
  },
  {
    order: 49.1,
    tool: {
      name: 'cancel_limit_order',
      domain: 'markets',
      action: 'cancel_limit',
      phase: 'M/A/E',
      description:
        'Cancel a resting limit or stop order by id. Removes it from the Night queue and records a notice; no cash or inventory moves. Use amend_limit_order to change one instead.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          orderId: { type: 'string' },
          order_id: { type: 'string' },
          reason: { type: 'string' },
        },
        anyOf: [
          {
            required: ['orderId'],
            properties: { orderId: { type: 'string' } },
          },
          {
            required: ['order_id'],
            properties: { order_id: { type: 'string' } },
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const orderId = stringArgAny(input, 'orderId', 'order_id');
        if (orderId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'orderId is required' },
          };
        }
        const order = state.scheduled.find(
          (item) =>
            item.id === orderId &&
            (item.kind === 'limit_order' || item.kind === 'stop_order'),
        );
        if (order === undefined) {
          return {
            state,
            code: 'UNKNOWN_ORDER',
            data: {
              orderId,
              reason: 'no resting limit or stop order with this id',
            },
          };
        }
        const reason = stringArg(input, 'reason') || 'cancelled';
        const stop = order.kind === 'stop_order';
        const orderLabel = stop ? 'Stop' : 'Limit';
        const cancelled: FarmState = {
          ...state,
          scheduled: state.scheduled.filter((item) => item.id !== order.id),
        };
        return {
          state: appendBoundedMarketNotices(cancelled, [
            {
              id: `NOTICE-${stop ? 'STOP' : 'LIMIT'}-CANCELLED-${order.id}`,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: stop ? 'STOP_ORDER_CANCELLED' : 'LIMIT_ORDER_CANCELLED',
              message: `${orderLabel} order ${order.id} cancelled (${reason}); it will not fill at the Night close`,
              enablingTool: stop ? 'place_stop_order' : 'place_limit_order',
            },
          ]),
          code: 'OK',
          data: { orderId: order.id, cancelledOrder: order, reason },
        };
      },
    },
  },
  {
    order: 49.2,
    tool: {
      name: 'amend_limit_order',
      domain: 'markets',
      action: 'amend_limit',
      phase: 'M/A/E',
      description:
        'Change the price, quantity or expiry of a resting limit or stop order in place (same id). Omitted terms stay unchanged; lot/product identity is fixed at placement. Records a notice.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          orderId: { type: 'string' },
          order_id: { type: 'string' },
          priceCents: { type: 'number' },
          priceCentsPerBu: { type: 'number' },
          quantity: { type: 'number' },
          quantityKg: { type: 'number' },
          expiresDay: { type: 'integer' },
          dueDay: { type: 'integer' },
          expiresYearIndex: { type: 'integer' },
          dueYearIndex: { type: 'integer' },
        },
        anyOf: [
          {
            required: ['orderId'],
            properties: { orderId: { type: 'string' } },
          },
          {
            required: ['order_id'],
            properties: { order_id: { type: 'string' } },
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const orderId = stringArgAny(input, 'orderId', 'order_id');
        if (orderId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'orderId is required' },
          };
        }
        const order = state.scheduled.find(
          (item) =>
            item.id === orderId &&
            (item.kind === 'limit_order' || item.kind === 'stop_order'),
        );
        if (order === undefined) {
          return {
            state,
            code: 'UNKNOWN_ORDER',
            data: {
              orderId,
              reason: 'no resting limit or stop order with this id',
            },
          };
        }
        const priceSupplied = [
          'priceCents',
          'priceCentsPerBu',
          'price_cents_per_bu',
        ].some((key) => input[key] !== undefined);
        const priceCents = numberArg(
          input,
          'priceCents',
          numberArg(
            input,
            'priceCentsPerBu',
            numberArg(input, 'price_cents_per_bu', order.amountCents ?? 0),
          ),
        );
        const quantitySupplied = ['quantity', 'quantityKg', 'qty'].some(
          (key) => input[key] !== undefined,
        );
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'quantityKg', numberArg(input, 'qty', 0)),
        );
        const expirySupplied = [
          'expiresDay',
          'dueDay',
          ...LIMIT_EXPIRY_YEAR_KEYS,
        ].some((key) => input[key] !== undefined);
        if (!priceSupplied && !quantitySupplied && !expirySupplied) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              orderId,
              reason: 'nothing to amend',
              acceptedKeys: [
                'priceCents',
                'priceCentsPerBu',
                'quantity',
                'expiresDay',
                'expiresYearIndex',
              ],
            },
          };
        }
        if (
          priceSupplied &&
          (!Number.isFinite(priceCents) || priceCents <= 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'priceCents must be a positive crossing threshold',
              priceCents,
            },
          };
        }
        if (quantitySupplied && !(quantity > 0)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'quantity must be positive', quantity },
          };
        }
        const expiry = expirySupplied
          ? resolveLimitExpiry(input, state.clock)
          : undefined;
        if (expiry !== undefined && 'error' in expiry) {
          return { state, code: 'VALIDATION_ERROR', data: expiry.error };
        }
        const amended = {
          ...order,
          ...(priceSupplied ? { amountCents: priceCents } : {}),
          ...(quantitySupplied ? { quantity } : {}),
          ...(expiry === undefined || 'error' in expiry
            ? {}
            : { dueDay: expiry.dueDay, dueYearIndex: expiry.dueYearIndex }),
        };
        const changed = [
          ...(priceSupplied ? ['amountCents'] : []),
          ...(quantitySupplied ? ['quantity'] : []),
          ...(expiry === undefined || 'error' in expiry
            ? []
            : ['dueDay', 'dueYearIndex']),
        ];
        const amendedState: FarmState = {
          ...state,
          scheduled: state.scheduled.map((item) =>
            item.id === order.id ? amended : item,
          ),
        };
        return {
          state: appendBoundedMarketNotices(amendedState, [
            {
              id: `NOTICE-${order.kind === 'stop_order' ? 'STOP' : 'LIMIT'}-AMENDED-${order.id}-${state.clock.ticks}`,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code:
                order.kind === 'stop_order'
                  ? 'STOP_ORDER_AMENDED'
                  : 'LIMIT_ORDER_AMENDED',
              message: `${order.kind === 'stop_order' ? 'Stop' : 'Limit'} order ${order.id} amended: ${changed.join(', ')}`,
              enablingTool:
                order.kind === 'stop_order'
                  ? 'place_stop_order'
                  : 'cancel_limit_order',
            },
          ]),
          code: 'OK',
          data: { orderId: order.id, amendedOrder: amended, changed },
        };
      },
    },
  },
  {
    order: 37,
    tool: {
      name: 'sign_marketing_contract',
      domain: 'markets',
      action: 'sign_contract',
      phase: 'M/A/E',
      description:
        'Sign an engine-priced crop contract: forward, deferred_pay, hta (price later at delivery or via price_hta), basis (bounded basisCentsPerUnit or a delivered basis signalRef), or min_price (floor plus provisional fee). deferred_pay takes a paymentDay strictly after deliveryDay within the published deferral window; the engine charges the published storage fee per bushel per storage month at signing (a payment rolled into the next crop year carries no storage fee, per the Jan-1 rule), books the delivery proceeds as a receivable until the due day, and applies the published buyer-default haircut if the buyer fails to pay.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const cropId = stringArgAny(input, 'crop', 'cropId', 'crop_id');
        const crop = context?.catalog?.crops.crops.find(
          (candidate) => candidate.id === cropId,
        );
        if (crop === undefined || crop.base_price === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              crop: cropId,
              reason: 'crop has no contract price profile',
            },
          };
        }
        const buyer = stringArgAny(input, 'buyer', 'buyerId');
        const contractReview = contractReviewBlock(state, {
          denyDowngraded: true,
        });
        if (contractReview !== null) {
          return {
            state,
            code: contractReview.code,
            data: {
              crop: cropId,
              enablingTool: contractReview.enablingTool,
              reason: contractReview.reason,
            },
          };
        }
        const channel = context?.catalog?.markets.channels.find(
          (candidate) =>
            candidate.id === buyer &&
            (candidate.crop_ids.includes(cropId) ||
              candidate.crop_ids.includes('*')),
        );
        if (channel === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer,
              crop: cropId,
              reason: 'buyer does not offer a contract for this crop',
            },
          };
        }
        const requestedSlot = input['deliverySlot'] ?? input['delivery_slot'];
        const deliverySlot =
          requestedSlot === undefined
            ? channel.delivery_slots[0]
            : requestedSlot;
        if (
          deliverySlot !== 'morning' &&
          deliverySlot !== 'afternoon' &&
          deliverySlot !== 'evening'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer: channel.id,
              deliverySlot: requestedSlot,
              reason: 'buyer has no supported delivery slot for this contract',
            },
          };
        }
        if (!channel.delivery_slots.includes(deliverySlot)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer: channel.id,
              deliverySlot,
              reason: 'buyer does not offer this delivery slot',
            },
          };
        }
        const type = input['type'] ?? 'forward';
        if (
          (type !== 'forward' &&
            type !== 'deferred_pay' &&
            type !== 'hta' &&
            type !== 'basis' &&
            type !== 'min_price') ||
          input['price'] !== undefined ||
          input['priceCents'] !== undefined
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                'contract type must be forward, deferred_pay, hta, basis or min_price; prices are engine-set',
            },
          };
        }
        const signalRef = stringArgAny(input, 'signalRef');
        if (signalRef.length > 0 && type !== 'basis') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              signalRef,
              reason: 'signalRef is supported only for basis contracts',
            },
          };
        }
        if (
          signalRef.length > 0 &&
          (input['basisCentsPerUnit'] !== undefined ||
            input['basis'] !== undefined)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              signalRef,
              reason:
                'provide either a basis signalRef or a caller basis value, not both',
            },
          };
        }
        const basisDecision =
          signalRef.length === 0
            ? undefined
            : adviceBasisLockDecision(state, signalRef, {
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
              });
        if (basisDecision !== undefined && !basisDecision.ok) {
          return {
            state,
            code: basisDecision.code,
            data: {
              crop: cropId,
              signalRef,
              reason: basisDecision.reason,
              enablingTool: 'get_advice',
              ...(basisDecision.pendingRequest === undefined
                ? {}
                : {
                    sourceId: basisDecision.pendingRequest.sourceId,
                    topic: basisDecision.pendingRequest.topic,
                    requestedAt: basisDecision.pendingRequest.requestedAt,
                    dueAt: basisDecision.pendingRequest.dueAt,
                    pending: true,
                  }),
            },
          };
        }
        if (
          basisDecision?.ok === true &&
          marketCropId(basisDecision.signal.subjectId ?? 'corn') !==
            marketCropId(cropId)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              crop: marketCropId(cropId),
              signalSubjectId: marketCropId(
                basisDecision.signal.subjectId ?? 'corn',
              ),
              signalRef,
              rejectionCode: 'ADVICE_SUBJECT_MISMATCH',
              reason: 'basis advice must be grounded in the contracted crop',
            },
          };
        }
        const basisValue = input['basisCentsPerUnit'] ?? input['basis'];
        const floorValue = input['floorPriceCentsPerUnit'] ?? input['floor'];
        const capacityValue = input['capacityBu'] ?? input['capacity'];
        const maxMoistureValue =
          input['maxMoisturePct'] ??
          input['maxMoisture'] ??
          input['max_moisture_pct'];
        const signed = signForwardContract(state, {
          type,
          cropId,
          buyer: channel.id,
          quantity: numberArg(input, 'qty', numberArg(input, 'quantity', 0)),
          unit: crop.base_price.unit,
          basePriceCentsPerUnit: crop.base_price.amount_cents,
          deliveryDay: numberArg(
            input,
            'deliveryDay',
            numberArg(input, 'delivery_day', 0),
          ),
          deliverySlot,
          ...(typeof capacityValue === 'number'
            ? { capacityBu: capacityValue }
            : {}),
          ...(typeof maxMoistureValue === 'number'
            ? { maxMoisturePct: maxMoistureValue }
            : {}),
          ...(type === 'deferred_pay'
            ? {
                paymentDay: numberArg(
                  input,
                  'paymentDay',
                  numberArg(input, 'payment_day', 0),
                ),
              }
            : {}),
          ...(type === 'basis' && basisDecision?.ok === true
            ? { basisCentsPerUnit: basisDecision.appliedValue }
            : type === 'basis' && typeof basisValue === 'number'
              ? { basisCentsPerUnit: Math.trunc(basisValue) }
              : {}),
          ...(type === 'min_price' && typeof floorValue === 'number'
            ? { floorPriceCentsPerUnit: Math.trunc(floorValue) }
            : {}),
        });
        if (signed.code !== 'OK') return signed;
        // A floor or basis term the chosen contract type never consumes must be
        // disclosed, not silently dropped: echo the attempted keys so the agent
        // knows the engine ignored them.
        const ignoredContractArgs = [
          ...(type === 'min_price'
            ? []
            : ['floorPriceCentsPerUnit', 'floor'].filter(
                (key) => input[key] !== undefined,
              )),
          ...(type === 'basis'
            ? []
            : ['basisCentsPerUnit', 'basis'].filter(
                (key) => input[key] !== undefined,
              )),
        ];
        const signedData = asRecord(signed.data);
        const engineIgnored = Array.isArray(signedData['ignoredArgs'])
          ? signedData['ignoredArgs'].filter(
              (key): key is string => typeof key === 'string',
            )
          : [];
        // Any other caller price alias the schema permits is reported rather
        // than silently dropped: the engine price stands either way.
        const ignoredPriceAliases = IGNORED_SALE_PRICE_ARGS.filter(
          (key) =>
            key !== 'price' && key !== 'priceCents' && input[key] !== undefined,
        );
        const mergedIgnored = [
          ...new Set([
            ...engineIgnored,
            ...ignoredPriceAliases,
            ...ignoredContractArgs,
          ]),
        ];
        const ignoredData =
          mergedIgnored.length === 0 ? {} : { ignoredArgs: mergedIgnored };
        if (basisDecision?.ok !== true) {
          return {
            ...signed,
            data: { ...signedData, ...ignoredData },
          };
        }
        return {
          ...signed,
          data: {
            ...signedData,
            signalRef,
            basisSignalAppliedValue: basisDecision.appliedValue,
            basisSignalAccuracy: basisDecision.accuracy,
            basisSignalCapBps: basisDecision.capBps,
            ...ignoredData,
          },
        };
      },
    },
  },
  {
    order: 38,
    tool: {
      name: 'price_hta',
      domain: 'markets',
      action: 'price_hta',
      phase: 'M/A/E',
      description:
        'Lock the delivery reference price on an open HTA contract. Unpriced HTAs settle at the delivery-day spot.',
      invoke: (state, args) => {
        const input = asRecord(args);
        return priceHtaContract(
          state,
          stringArgAny(input, 'contractId', 'contract'),
          stringArgAny(input, 'signalRef', 'signal_ref'),
        );
      },
    },
  },
  {
    order: 51.9,
    tool: {
      name: 'sell_forage',
      domain: 'markets',
      action: 'sell_forage',
      phase: 'M/A/E',
      description:
        'Sell a baled hay, silage or graded alfalfa inventory lot at its catalog price, adjusted by any recorded forage test RFV. Requires product (hay, silage or alfalfa) and quantityKg (or quantity in the lot unit); a crop of hay/silage/alfalfa is accepted as a product fallback. Caller-supplied prices are ignored.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const liquidationMode = input['liquidation'] === true;
        // `crop` is caller provenance for the lot, not a general product
        // alias; accept it as a fallback only when it already names a forage
        // product so `{crop:'hay'}` works without making crop ids ambiguous.
        const explicitProduct = stringArgAny(input, 'product', 'productId');
        const cropArg = stringArgAny(input, 'crop');
        const forageProducts = ['hay', 'silage', 'alfalfa'] as const;
        const product =
          explicitProduct.length > 0
            ? explicitProduct
            : cropArg === 'hay' || cropArg === 'silage' || cropArg === 'alfalfa'
              ? cropArg
              : explicitProduct;
        if (
          product !== 'hay' &&
          product !== 'silage' &&
          product !== 'alfalfa'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              product,
              acceptedProducts: [...forageProducts],
              argument: 'product',
              ...(cropArg.length === 0 ? {} : { crop: cropArg }),
              reason:
                'product must be hay, silage or alfalfa (crop is accepted as a fallback only when it names one of the accepted products)',
            },
          };
        }
        const quantity = numberArg(
          input,
          'quantityKg',
          numberArg(input, 'quantity', 0),
        );
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              product,
              quantity,
              reason: 'positive quantityKg is required',
            },
          };
        }
        const lotId = stringArgAny(input, 'lotId', 'inventoryLotId');
        // Without a lot id, silently selling the first eligible lot hides the
        // other lots: only a single candidate keeps the shortcut.
        const eligibleLots = state.inventory.filter(
          (candidate) =>
            candidate.productId === product && candidate.quantity > 0,
        );
        if (lotId.length === 0 && eligibleLots.length > 1) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              product,
              reason: 'multiple eligible lots; pass lotId',
              candidateLotIds: eligibleLots.map((candidate) => candidate.id),
            },
          };
        }
        const lot = state.inventory.find((candidate) =>
          lotId.length > 0
            ? candidate.id === lotId
            : candidate.productId === product && candidate.quantity > 0,
        );
        if (lot === undefined || lot.productId !== product) {
          return {
            state,
            code: 'INVENTORY_SHORT',
            data: { product, lotId, quantity },
          };
        }
        // Graded alfalfa lots carry `t`; the tool's natural input is kg, so
        // convert to the lot unit before checking and pricing.
        const lotUnit = lot.unit === 't' ? 't' : 'kg';
        const unitQuantity = lotUnit === 't' ? quantity / 1000 : quantity;
        if (lot.quantity < unitQuantity) {
          return {
            state,
            code: 'INVENTORY_SHORT',
            data: {
              product,
              lotId,
              quantityKg: quantity,
              lotUnit,
              lotQuantity: lot.quantity,
            },
          };
        }
        const holdBlock = lotConsumptionBlock(lot, state.clock, {
          state,
          ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
          requireTraceability: residueTestRequired(lot.productId),
        });
        if (holdBlock !== null) {
          return {
            state,
            code: holdBlock.code,
            data: {
              product,
              lotId: lot.id,
              enablingTool: holdBlock.enablingTool,
            },
          };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          lot.id,
        );
        if (!lien.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: { product, lotId: lot.id, reason: lien.reason },
          };
        }
        const reviewBlock = contractReviewBlock(state);
        if (reviewBlock !== null) {
          return {
            state,
            code: reviewBlock.code,
            data: {
              product,
              lotId: lot.id,
              enablingTool: reviewBlock.enablingTool,
              reason: reviewBlock.reason,
            },
          };
        }
        // Secondary-outlet parity: quarantine, lien and consent are already
        // checked above; the shared guard adds graded-lot and byproduct holds.
        const settlementBlock = lotSettlementGuard({
          state,
          lots: [lot],
          foodSafety: false,
          lien: false,
          consent: true,
        });
        if (settlementBlock !== null) {
          return {
            state,
            code: settlementBlock.code,
            data: { product, lotId: lot.id, ...settlementBlock },
          };
        }
        const wetBaleReason = forageLotSaleBlockReason(state, lot.id);
        if (wetBaleReason !== null) {
          return {
            state,
            code: 'WET_BALING_COMBUSTION_RISK',
            data: { product, lotId: lot.id, reason: wetBaleReason },
          };
        }
        const catalogPrice =
          product === 'alfalfa'
            ? context?.catalog?.crops.crops.find(
                (candidate) => candidate.id === 'alfalfa',
              )?.base_price?.amount_cents
            : context?.catalog?.products.products.find(
                (candidate) => candidate.id === product,
              )?.base_price.amount_cents;
        if (catalogPrice === undefined || catalogPrice <= 0) {
          return { state, code: 'NOT_FOUND', data: { product } };
        }
        // Settle in the lot's own unit: the alfalfa catalog reference is cents
        // per tonne while hay/silage products are cents per kg.
        const marketPriceCentsPerLotUnit =
          product === 'alfalfa'
            ? lotUnit === 't'
              ? catalogPrice
              : Math.max(1, Math.round(catalogPrice / 1000))
            : lotUnit === 't'
              ? catalogPrice * 1000
              : catalogPrice;
        const rfv = (lot as { testedRfv?: number }).testedRfv ?? 100;
        const spoilageShare = Math.min(
          0.95,
          Math.max(0, lot.storageQuality?.storageLossPct ?? 0),
        );
        const settled = settledLotPriceCents({
          quantity: unitQuantity,
          valueCents: lot.valueCents,
          valueCentsPerUnit: lot.valueCents / Math.max(1, lot.quantity),
          grade: effectiveGradeForLot(lot),
          ...lotQualityPricingInputs(
            lot,
            hasOpenBuyerContract(state.market?.contracts, lot.productId),
          ),
          marketPriceCentsPerUnit: Math.max(
            1,
            Math.round(
              marketPriceCentsPerLotUnit *
                Math.max(0.6, Math.min(1.2, rfv / 100)) *
                (1 - spoilageShare),
            ),
          ),
          liquidation: liquidationMode,
        });
        if (settled.refusal !== undefined) {
          return {
            state: withSaleRefusalPersisted(state, lot.id, settled.refusal),
            code: settled.refusal.code,
            data: {
              product,
              lotId: lot.id,
              reason: settled.refusal.reason,
              payableCents: 0,
              settlementCents: 0,
              ...(settled.disposal === undefined
                ? {}
                : { disposal: settled.disposal }),
            },
          };
        }
        const callerForageCrop = stringArgAny(input, 'cropId', 'crop');
        const provenanceCrop = lot.storageQuality?.cropId;
        const cropId = marketCropId(
          typeof provenanceCrop === 'string' && provenanceCrop.length > 0
            ? provenanceCrop
            : callerForageCrop || 'alfalfa',
        );
        const ignoredForageCrop =
          callerForageCrop.length > 0 &&
          callerForageCrop !== cropId &&
          provenanceCrop !== undefined
            ? { cropId: callerForageCrop }
            : undefined;
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions: certificationsWithTransitional(
            context?.catalog?.certifications.certifications ?? [],
          ),
          cropId,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
          saleUnits: unitQuantity,
          saleValueCents: Math.max(
            1,
            Math.round(settled.priceCentsPerUnit * unitQuantity),
          ),
          recordViolation,
        });
        const certificationPremiumPct = certificationOutcome.premiumPct;
        const premiumPricePerUnit = Math.round(
          settled.priceCentsPerUnit * (1 + certificationPremiumPct / 100),
        );
        const pricePerUnit =
          liquidationMode && settled.forcedLiquidation !== undefined
            ? Math.min(premiumPricePerUnit, settled.priceCentsPerUnit)
            : premiumPricePerUnit;
        const priceCentsPerKg =
          lotUnit === 't' ? Math.round(pricePerUnit / 1000) : pricePerUnit;
        const sold = sellSpotLot(
          certificationOutcome.state,
          lot.id,
          product,
          unitQuantity,
          pricePerUnit,
          state.clock,
          0,
          unitQuantity,
          `Forage sale: ${product}`,
          'cash',
          false,
          // Price comes from the canonical lot reader plus the certification
          // stage; the settlement clamp must not substitute a second quote.
          true,
        );
        return {
          state: sold.state,
          code: 'OK',
          data: {
            product,
            lotId: lot.id,
            quantityKg: quantity,
            lotUnit,
            lotQuantity: unitQuantity,
            priceCentsPerUnit: pricePerUnit,
            priceCentsPerKg,
            ...(liquidationMode && settled.forcedLiquidation !== undefined
              ? { liquidation: settled.forcedLiquidation }
              : {}),
            revenueCents: sold.revenueCents,
            certificationPremiumPct,
            enrolledAcres: certificationOutcome.enrolledAcres,
            certificationSaleUnits: certificationOutcome.saleUnits,
            certificationProrationBasis: certificationOutcome.prorationBasis,
            certificationAnnualValueCapCents:
              certificationOutcome.annualEligibleValueCents,
            certificationEligibleSaleValueCents:
              certificationOutcome.eligibleSaleValueCents,
            ...(certificationOutcome.premiumWithheldReason === null
              ? {}
              : {
                  premiumWithheldReason:
                    certificationOutcome.premiumWithheldReason,
                  recordsIncompleteApplicationIds:
                    certificationOutcome.recordsIncompleteApplicationIds,
                  suspendedApplicationIds:
                    certificationOutcome.suspendedApplicationIds,
                  enablingTool: 'log_certification_record',
                }),
            ignoredArgs: Object.keys(input).filter(
              (key) =>
                FINISHED_GOOD_PRICE_ARGS.has(key) ||
                IGNORED_SALE_PRICE_ARGS.includes(key) ||
                key === 'grade' ||
                (ignoredForageCrop !== undefined &&
                  (key === 'cropId' || key === 'crop')),
            ),
          },
        };
      },
    },
  },
  {
    order: 52,
    tool: {
      name: 'sell_product',
      domain: 'markets',
      action: 'sell_product',
      phase: 'M/A/E',
      description:
        'Sell livestock products at catalog prices; pass quantity (or qty), product and, to book a processor pickup, channel: processor with pickupDay, pickupYearIndex and schedulePickup. Extracted honey can use a seasonal auction channel and settles on the buyer-band premium and channel cap reported in the response. Processed_* finished-good lots also settle here at their provisional product price; caller-supplied prices are rejected (INVALID_SALE).',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const liquidationMode = input['liquidation'] === true;
        const product = stringArgAny(
          input,
          'product',
          'productId',
          'crop',
          'product_id',
        );
        if (
          finishedGoodPriceCentsPerKg(product, context?.catalog) !== undefined
        ) {
          const quantity = numberArg(
            input,
            'quantity',
            numberArg(input, 'qty', 0),
          );
          const requestedLotId =
            stringArgAny(input, 'lotId', 'lot_id') || undefined;
          const sold = sellFinishedGoodLot(
            state,
            product,
            quantity,
            `Finished-good sale: ${product}`,
            context?.catalog,
            requestedLotId,
          );
          if (!sold.ok) {
            return {
              state,
              code: sold.code,
              data: {
                product,
                quantity,
                ...(requestedLotId === undefined
                  ? {}
                  : { lotId: requestedLotId }),
                ...(sold.reason === undefined ? {} : { reason: sold.reason }),
                ...(sold.enablingTool === undefined
                  ? {}
                  : { enablingTool: sold.enablingTool }),
              },
            };
          }
          const ignoredArgs = Object.keys(input).filter(
            (key) =>
              FINISHED_GOOD_PRICE_ARGS.has(key) ||
              IGNORED_SALE_PRICE_ARGS.includes(key) ||
              key === 'grade',
          );
          return {
            state: sold.state,
            code: 'OK',
            data: {
              product,
              lotId: sold.lotId,
              lotSelection: requestedLotId === undefined ? 'fifo' : 'requested',
              quantity,
              priceCentsPerKg: sold.priceCentsPerKg,
              revenueCents: sold.revenueCents,
              ...(sold.grade === undefined ? {} : { grade: sold.grade }),
              ignoredArgs,
            },
          };
        }
        if (product.startsWith('processed_')) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { product } };
        }
        // Straw bedding is a saleable byproduct minted at harvest or baling: it
        // settles at the engine bedding price and posts other_income once, with
        // the lot's once-key stamp refusing a replay.
        if (product === 'straw-bedding') {
          const requestedLotId =
            stringArgAny(input, 'lotId', 'lot_id') || undefined;
          const requested = numberArg(
            input,
            'quantity',
            numberArg(input, 'qty', 0),
          );
          const defaultLot = state.inventory.find(
            (lot) =>
              lot.productId === 'straw-bedding' &&
              (requestedLotId === undefined || lot.id === requestedLotId),
          );
          const quantity =
            requested > 0 ? requested : (defaultLot?.quantity ?? 0);
          const sold = sellStrawBeddingLot(state, quantity, requestedLotId);
          if (!sold.ok) {
            return {
              state,
              code: sold.code,
              data: {
                product,
                ...(requestedLotId === undefined
                  ? {}
                  : { lotId: requestedLotId }),
                ...(sold.reason === undefined ? {} : { reason: sold.reason }),
                ...(sold.enablingTool === undefined
                  ? {}
                  : { enablingTool: sold.enablingTool }),
              },
            };
          }
          return {
            state: sold.state,
            code: 'OK',
            data: {
              product,
              lotId: sold.lotId,
              quantity: sold.quantity,
              priceCentsPerKg: sold.priceCentsPerKg,
              revenueCents: sold.revenueCents,
              account: 'other_income',
              incomePostedStamp: STRAW_INCOME_POST_KEY,
            },
          };
        }
        // Redirect harvested crops to the crop-sale tools instead of an opaque NOT_FOUND
        // from the livestock-only path: match crop catalog ids and non-product inventory lots.
        const catalogProduct = context?.catalog?.products.products.find(
          (candidate) => candidate.id === product,
        );
        const cropIds: ReadonlySet<string> = new Set(
          (context?.catalog?.crops.crops ?? []).map(
            (candidate) => candidate.id,
          ),
        );
        // Fish is the sole lawful outlet of sell_fish; never advertise a
        // crop-sale channel that cannot quote it.
        if (product === 'fish') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              code: 'OK',
              product,
              reason: 'fish sells only through sell_fish',
              redirect: ['sell_fish'],
              enablingTool: 'sell_fish',
            },
          };
        }
        const hasHarvestLot =
          catalogProduct === undefined &&
          state.inventory.some((lot) => lot.productId === product);
        if (cropIds.has(product) || hasHarvestLot) {
          const redirect = cropSaleRedirectFor(
            state,
            product,
            stringArgAny(input, 'lotId', 'lot_id') || undefined,
          );
          if (redirect.code === 'NO_SUCH_LOT') {
            return { state, code: 'NO_SUCH_LOT', data: redirect };
          }
          return { state, code: 'VALIDATION_ERROR', data: redirect };
        }
        // A blacklisted counterparty is refused before any lot, residue or
        // book-value work; the buyer key matches the standing the sale records.
        const productChannel = stringArg(input, 'channel');
        const productSchedulePickup =
          input['schedulePickup'] === true || productChannel === 'processor';
        const productBuyerKey = productSchedulePickup
          ? processorReputationKey(
              context?.catalog?.markets.processors?.[0]?.id,
            )
          : COUNTERPARTY.elevator;
        const productBuyerBlock = buyerStandingBlock(state, productBuyerKey);
        if (productBuyerBlock !== null) {
          return {
            state,
            code: productBuyerBlock.code,
            data: {
              product,
              buyer: productBuyerKey,
              enablingTool: productBuyerBlock.enablingTool,
            },
          };
        }
        if (apiarySaleBlocked(state, product)) {
          const residueViolation = honeyResidueViolationActive(state);
          return {
            state,
            code: residueViolation
              ? 'HONEY_RESIDUE_VIOLATION'
              : 'HONEY_WITHDRAWAL_ACTIVE',
            data: {
              product,
              enablingTool: residueViolation
                ? 'clear_honey_residue'
                : 'manage_bees action=harvest after withdrawal clears',
            },
          };
        }
        const saleLots = state.inventory.filter(
          (candidate) =>
            candidate.productId === product && candidate.quantity > 0,
        );
        for (const saleLot of saleLots) {
          const lien = lienSaleGuard(
            state.programsState?.applications ?? [],
            saleLot.id,
          );
          if (!lien.allowed) {
            return {
              state,
              code: 'SALE_REQUIRES_LIEN_RELEASE',
              data: { product, lotId: saleLot.id, reason: lien.reason },
            };
          }
        }
        for (const saleLot of saleLots) {
          const gradedBlock = gradedLotSaleGate(state, saleLot, state.clock);
          if (gradedBlock === null) continue;
          return {
            state,
            code: gradedBlock,
            data: {
              product,
              lotId: saleLot.id,
              reason: `graded-lot sale blocked: ${gradedBlock.toLowerCase().replaceAll('_', ' ')}`,
              ...(gradedBlock === 'WITHDRAWAL_ACTIVE'
                ? { enablingTool: 'get_food_safety_status' }
                : { enablingTool: 'process_harvest_lot' }),
            },
          };
        }
        const reviewBlock = contractReviewBlock(state);
        if (reviewBlock !== null) {
          return {
            state,
            code: reviewBlock.code,
            data: {
              product,
              enablingTool: reviewBlock.enablingTool,
              reason: reviewBlock.reason,
            },
          };
        }
        // Persist the seeded outcome once on the saleable lots so a replayed
        // gate reads the same result instead of re-rolling the draw.
        const residueLots = saleLots;
        const aggregateWithdrawal = matchingWithdrawalActive(
          state.livestock,
          product,
          state.clock.ticks,
        );
        const residueOutcome = residueTestAcrossLots({
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          productId: product,
          clock: state.clock,
          withdrawalActive: aggregateWithdrawal,
          lots: residueLots,
          // A raw lot with complete lineage is judged by its own source herd;
          // only an untraceable lot falls back to the species-wide probe.
          withdrawalActiveForLot: (lot) => {
            const probe = lotWithdrawalProbe(
              state.livestock,
              lot,
              state.clock.ticks,
              state.inventory,
            );
            return probe.lineageComplete
              ? probe.withdrawalActive
              : aggregateWithdrawal;
          },
        });
        const residueState = withPersistedResidueResults(state, residueOutcome);
        // sellLivestockProduct reads `product` only; normalize the aliases
        // accepted by this tool before handing arguments to the handler.
        // An explicit outlet argument determines whether this is a processor
        // sale for the certification premium; the default (milk → processor,
        // other livestock products → primary buyer) is unchanged.
        const explicitOutlet = stringArg(input, 'outlet');
        const sold = sellLivestockProduct(
          residueState,
          { ...input, product },
          context,
          explicitOutlet.length === 0
            ? undefined
            : { processorOutlet: explicitOutlet === 'processor' },
        );
        if (sold.code !== 'OK') return sold;
        const data = asRecord(sold.data);
        const revenueCents =
          typeof data['revenueCents'] === 'number' ? data['revenueCents'] : 0;
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        const unitCents =
          quantity > 0 && revenueCents > 0
            ? Math.max(1, Math.round(revenueCents / quantity))
            : Math.max(0, Math.round(revenueCents));
        const friction = spotSaleFrictionCents({
          quantity: Math.max(0, quantity),
          bidUnitCents: unitCents,
          askUnitCents: unitCents,
          revenueCents,
        });
        if (friction.totalCents <= 0 || revenueCents <= 0) return sold;
        const ledger = postLedgerEntry(
          sold.state.ledger,
          sold.state.clock,
          `Product sale friction: ${product}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: friction.totalCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: friction.totalCents,
            },
          ],
        );
        return {
          state: {
            ...sold.state,
            ledger,
            finance: {
              ...sold.state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            ...data,
            frictionCents: friction.totalCents,
            netRevenueCents: revenueCents - friction.totalCents,
          },
        };
      },
    },
  },
  {
    order: 63,
    tool: {
      name: 'buy_futures',
      domain: 'markets',
      action: 'buy_futures',
      phase: 'M/A/E',
      description:
        'Open a futures hedge (default long; side=short locks today\u2019s price for future delivery). Posts an 8% initial margin deposit; 6% maintenance with forced Night liquidation. deliveryDay is the crop-year expiry day (1-365) and defaults to 90 days ahead so a position is not settled on the same Night it opens. Unrealized P&L is marked to market in NAV nightly; cash settles at close, expiry or forced liquidation.',
      invoke: (state, args, _context) => {
        const input = asRecord(args);
        const crop = stringArgAny(input, 'crop', 'cropId');
        // Futures deliver bushels; a flower bunch has no deliverable contract.
        const cropBlock = bushelOnlyCropBlock(crop);
        if (cropBlock !== null) {
          return { state, code: cropBlock.code, data: { ...cropBlock } };
        }
        const marketCrop = crop === 'corn_early' ? 'corn' : crop;
        const market = state.market ?? createMarketState();
        const defaultDeliveryDay = ((state.clock.day + 90 - 1) % 365) + 1;
        const deliveryDay = numberArg(input, 'deliveryDay', defaultDeliveryDay);
        if (
          !Number.isInteger(deliveryDay) ||
          deliveryDay < 1 ||
          deliveryDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              deliveryDay,
              field: 'deliveryDay',
              hint: `Use an integer day from 1 to 365; omitting it defaults to ${defaultDeliveryDay} (90 days ahead).`,
            },
          };
        }
        // Compute the delivery year once so the quote and the stored position
        // cannot diverge across the crop-year boundary.
        const expiryYearIndex =
          deliveryDay < state.clock.day
            ? state.clock.yearIndex + 1
            : state.clock.yearIndex;
        const daysToExpiry = Math.max(
          0,
          (expiryYearIndex - state.clock.yearIndex) * 365 +
            deliveryDay -
            state.clock.day,
        );
        // Engine term-structure quote: the deferred delivery day carries its
        // own seasonal factor and bounded carry instead of sharing spot.
        const entryPrice = futuresQuoteCents(
          market,
          marketCrop,
          deliveryDay,
          state.clock.day,
          state.clock.yearIndex,
          expiryYearIndex,
        );
        if (!(entryPrice > 0)) {
          return {
            state,
            code: 'INVALID_HEDGE',
            data: { crop, reason: 'no futures quote available' },
          };
        }
        const quantityBu = numberArg(
          input,
          'qty',
          numberArg(input, 'quantityBu', 0),
        );
        if (
          !Number.isFinite(quantityBu) ||
          !Number.isSafeInteger(quantityBu) ||
          quantityBu <= 0
        ) {
          return {
            state,
            code: 'INVALID_HEDGE',
            data: { quantityBu, field: 'qty' },
          };
        }
        const sideValue = stringArg(input, 'side') || 'long';
        if (sideValue !== 'long' && sideValue !== 'short') {
          return { state, code: 'INVALID_HEDGE', data: { side: sideValue } };
        }
        const side = sideValue as 'long' | 'short';
        const notional = Math.round(quantityBu * entryPrice);
        const marginCents = Math.max(
          1,
          Math.round(notional * FUTURES_INITIAL_MARGIN_RATE),
        );
        const feeCents = exchangeFeeCents(notional, daysToExpiry);
        if (state.finance.cashCents < marginCents + feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: marginCents + feeCents,
            },
          };
        }
        // Engine-owned monotonic id: a closed/settled position keeps its id in
        // state, so a count-based id could reuse a retired position's key.
        const id = nextFuturesPositionId(state);
        const position: FuturesPosition = {
          id,
          crop: marketCrop,
          expiryDay: deliveryDay,
          expiryYearIndex,
          quantityBu,
          side,
          entryPriceCents: entryPrice,
          marginCents,
        };
        const marginLedger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Futures margin: ${id}`,
          [
            {
              accountId: 'margin',
              direction: 'debit',
              amountCents: marginCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: marginCents,
            },
          ],
        );
        const fee = postExchangeFee(
          marginLedger,
          state.clock,
          `Futures exchange fee: ${id}`,
          `futures-exchange-fee:${id}:open`,
          notional,
          daysToExpiry,
        );
        const ledger = fee.ledger;
        const ignoredArgs = IGNORED_SALE_PRICE_ARGS.filter(
          (key) => input[key] !== undefined,
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            market: {
              ...market,
              positions: [...(market.positions ?? []), position],
            },
          },
          code: 'OK',
          data: {
            ...position,
            notionalCents: notional,
            feeCents: fee.feeCents,
            quoteSource: 'engine-term-structure',
            spotPriceCents: marketPrice(market, marketCrop),
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      },
    },
  },
  {
    order: 64,
    tool: {
      name: 'close_position',
      domain: 'markets',
      action: 'close_position',
      phase: 'M/A/E',
      description:
        'Close a futures position at the current quote, settling P&L and releasing margin.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const positionId =
          stringArg(input, 'positionId') || stringArg(input, 'position');
        const market = state.market ?? createMarketState();
        const index = (market.positions ?? []).findIndex(
          (position) => position.id === positionId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_POSITION', data: { positionId } };
        }
        const position = (market.positions ?? [])[index];
        if (position === undefined) {
          return { state, code: 'UNKNOWN_POSITION', data: { positionId } };
        }
        // Engine futures mark: the same term-structure quote authority as
        // entry, so a mid-life close settles at the contract's own quote and a
        // same-instant round trip settles flat.
        const exitPrice = futuresMarkPriceCents(
          market,
          position,
          state.clock.yearIndex,
          state.clock.day,
        );
        const direction = position.side === 'long' ? 1 : -1;
        const pnlCents = Math.round(
          (exitPrice - position.entryPriceCents) *
            position.quantityBu *
            direction,
        );
        const entries = futuresSettlementEntries(
          position.marginCents,
          pnlCents,
        );
        const settlementLedger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Close futures: ${position.id}`,
          entries,
        );
        const remainingDays = Math.max(
          0,
          (position.expiryYearIndex - state.clock.yearIndex) * 365 +
            position.expiryDay -
            state.clock.day,
        );
        const fee = postExchangeFee(
          settlementLedger,
          state.clock,
          `Futures exchange fee: ${position.id}`,
          `futures-exchange-fee:${position.id}:close`,
          Math.round(exitPrice * position.quantityBu),
          remainingDays,
        );
        const ledger = fee.ledger;
        const ignoredArgs = IGNORED_SALE_PRICE_ARGS.filter(
          (key) => input[key] !== undefined,
        );
        void context;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            market: {
              ...market,
              positions: (market.positions ?? []).filter(
                (_, candidate) => candidate !== index,
              ),
            },
          },
          code: 'OK',
          data: {
            positionId: position.id,
            exitPriceCents: exitPrice,
            markSource: 'engine-futures-mark',
            spotPriceCents: marketPrice(market, position.crop),
            pnlCents,
            feeCents: fee.feeCents,
            marginReleasedCents: position.marginCents,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      },
    },
  },
  {
    order: 64.5,
    tool: {
      name: 'deposit_futures_margin',
      domain: 'markets',
      action: 'deposit_futures_margin',
      phase: '*',
      description:
        'Deposit cash margin into an open futures position or short option position to cure a maintenance margin call before the forced-liquidation deadline. Pass depositId to make the transfer idempotent: a retry with the same depositId posts nothing and returns the current margin.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const positionId =
          stringArg(input, 'positionId') || stringArg(input, 'position');
        const depositId =
          stringArg(input, 'depositId') ||
          stringArg(input, 'deposit_id') ||
          stringArg(input, 'onceKey') ||
          stringArg(input, 'once_key');
        const amountRaw = input['amountCents'] ?? input['amount'];
        const amountCents =
          typeof amountRaw === 'number' && Number.isSafeInteger(amountRaw)
            ? amountRaw
            : NaN;
        const result = depositFuturesMargin(
          state,
          positionId,
          amountCents,
          state.clock,
          depositId.length > 0 ? depositId : undefined,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: result.data,
            }
          : { state, code: result.code, data: { positionId, amountCents } };
      },
    },
  },
  {
    order: 66,
    tool: {
      name: 'send_to_processing',
      domain: 'markets',
      action: 'process',
      phase: 'M/A/E',
      description:
        'Send livestock to processing. Pass headCount (or head) for the number of animals. Books a carcass/cull receivable (weight-graded for fed species) collected in cash on the agreed pickup day (default 7 days out, inside the 7-day forecast window). Pass herdId when multiple herds share a species; otherwise the first eligible herd is used. Pass pickupDay (with pickupYearIndex for a next-year pickup) to time delivery around a forecast; the day is validated against processor slot capacity. Reschedule or cancel a booked pickup with manage_pickup.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        // A processor id is optional: the catalog index 0 stays the default,
        // and an unknown id returns UNKNOWN_PROCESSOR before head moves.
        const catalogProcessorIds = (
          context?.catalog?.markets.processors ?? []
        ).map((processor) => processor.id);
        const processorChoice = resolveCatalogProcessorId(
          catalogProcessorIds,
          stringArgAny(input, 'processorId', 'processor_id'),
        );
        if (!processorChoice.ok) {
          return {
            state,
            code: 'UNKNOWN_PROCESSOR',
            data: {
              processorId: processorChoice.requested,
              allowedProcessors: catalogProcessorIds,
            },
          };
        }
        const processorId = processorChoice.processorId;
        const processorTerms = resolveProcessorDeliveryTerms(
          state,
          processorId,
          context?.catalog?.markets.processors,
        );
        const processorStandingKey = processorTerms.standingKey;
        const buyerBlock = processorTerms.block;
        if (buyerBlock !== null) {
          return {
            state,
            code: buyerBlock.code,
            data: { enablingTool: buyerBlock.enablingTool },
          };
        }
        const processorStanding = processorTerms.standing;
        const processingReview = contractReviewBlock(state);
        if (processingReview !== null) {
          return {
            state,
            code: processingReview.code,
            data: {
              enablingTool: processingReview.enablingTool,
              reason: processingReview.reason,
            },
          };
        }
        const processorSettlementLagDays = processorTerms.settlementLagDays;
        let species = stringArg(input, 'species');
        const requestedHerdId = stringArg(input, 'herdId');
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head', 0),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { headCount },
          };
        }
        const pickupDayArg = numberArg(
          input,
          'pickupDay',
          state.clock.day + processorSettlementLagDays,
        );
        const hasPickupYear =
          input['pickupYearIndex'] !== undefined ||
          input['pickup_year_index'] !== undefined;
        const pickupYearIndex = numberArg(
          input,
          'pickupYearIndex',
          state.clock.yearIndex,
        );
        const requestedPickupDay = hasPickupYear
          ? (pickupYearIndex - state.clock.yearIndex) * 365 + pickupDayArg
          : pickupDayArg;
        const maxPickupDay = hasPickupYear ? 365 : 730;
        if (
          !Number.isSafeInteger(pickupDayArg) ||
          pickupDayArg < 1 ||
          pickupDayArg > maxPickupDay ||
          !Number.isSafeInteger(pickupYearIndex) ||
          requestedPickupDay < state.clock.day ||
          requestedPickupDay > 730
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              pickupDay: pickupDayArg,
              pickupYearIndex,
              earliestDay: state.clock.day,
              allowedDays: `1-${maxPickupDay}`,
            },
          };
        }
        let herdIndex = -1;
        if (requestedHerdId.length > 0) {
          herdIndex = state.livestock.findIndex(
            (herd) => herd.id === requestedHerdId,
          );
          if (herdIndex < 0) {
            return {
              state,
              code: 'UNKNOWN_HERD',
              data: { herdId: requestedHerdId },
            };
          }
          const requestedHerd = state.livestock[herdIndex];
          if (requestedHerd === undefined) {
            return {
              state,
              code: 'UNKNOWN_HERD',
              data: { herdId: requestedHerdId },
            };
          }
          if (species.length > 0 && requestedHerd.speciesId !== species) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                herdId: requestedHerdId,
                species,
                actualSpecies: requestedHerd.speciesId,
              },
            };
          }
          species = requestedHerd.speciesId;
          if (requestedHerd.head < headCount) {
            return {
              state,
              code: 'INSUFFICIENT_INVENTORY',
              data: {
                herdId: requestedHerdId,
                species,
                headCount,
                availableHead: requestedHerd.head,
              },
            };
          }
        } else {
          herdIndex = state.livestock.findIndex(
            (herd) => herd.speciesId === species && herd.head >= headCount,
          );
        }
        if (herdIndex < 0) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { species, headCount },
          };
        }
        const herd = state.livestock[herdIndex];
        if (herd === undefined) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { species, headCount },
          };
        }
        const products = context?.catalog?.products.products ?? [];
        const priceFor = (id: string): number =>
          products.find((candidate) => candidate.id === id)?.base_price
            .amount_cents ?? 0;
        const animalSpec = context?.catalog?.animals.animals.find(
          (candidate) => candidate.id === herd.speciesId,
        ) as
          | {
              readonly weight_kg?: number;
              readonly min_weight_kg?: number;
              readonly max_weight_kg?: number;
            }
          | undefined;
        const avgWeightKg =
          resolvedHerdWeightKg(herd) ?? animalSpec?.weight_kg ?? 0;
        const weightBounds = processorWeightBounds(
          animalSpec,
          avgWeightKg,
          COHORT_MARKET_WEIGHT_KG[herd.speciesId],
        );
        const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
        // A recent same-species top-up blocks only the cohort that arrived;
        // older tracked animals remain saleable.
        const selectedAnimalIds = saleableAnimalIds(
          herd,
          clockOrdinal,
          headCount,
        );
        const gate = livestockSaleGate(state, {
          herd,
          ordinal: clockOrdinal,
          currentTick: state.clock.ticks,
          headCount,
          ...(selectedAnimalIds === undefined
            ? {}
            : { animalIds: selectedAnimalIds }),
        });
        if (!gate.allowed) {
          return {
            state: gate.state,
            code: gate.code,
            data: {
              species,
              herdId: herd.id,
              reason: gate.reason,
              enablingTool: gate.enablingTool,
              ...(gate.code === 'IMMATURE_BATCH'
                ? {
                    minWeightKg: weightBounds.minWeightKg,
                    maxWeightKg: weightBounds.maxWeightKg,
                  }
                : {}),
              ...(gate.code === 'STANDSTILL_BLOCK'
                ? { daysRemaining: gate.daysRemaining }
                : {}),
              ...(gate.code === 'QUARANTINE_BLOCK'
                ? { pathogen: gate.pathogen }
                : {}),
              ...(gate.code === 'CERTIFICATE_REQUIRED'
                ? { certificateId: gate.certificateId }
                : {}),
              ...(gate.code === 'WITHDRAWAL_BLOCKED'
                ? {
                    withdrawalTicksRemaining: gate.withdrawalTicksRemaining,
                  }
                : {}),
              ...(gate.evasionFinePosted
                ? { evasionFineCents: gate.evasionFineCents }
                : {}),
            },
          };
        }
        if (species === 'feedlot') {
          const readiness = cullClassForHerd(herd);
          if (readiness.cullClass === 'not_ready') {
            return {
              state: gate.state,
              code: 'NOT_READY',
              data: {
                species,
                herdId: herd.id,
                headCount,
                cullClass: readiness.cullClass,
                reason: readiness.reason,
                minWeightKg: weightBounds.minWeightKg,
                maxWeightKg: weightBounds.maxWeightKg,
                enablingTool: 'manage_livestock action:feed',
              },
            };
          }
        }
        // The slot ledger binds the pickup day, not the request day: a second
        // booking made on a later calendar day for the same pickup day must sum
        // against the same daily cap.
        const slotProcessorId = processorId ?? DEFAULT_PROCESSOR_ID;
        const pickupYearOffset = Math.floor((requestedPickupDay - 1) / 365);
        const pickupYearIndexForSlot = state.clock.yearIndex + pickupYearOffset;
        const pickupDayOfYear = requestedPickupDay - pickupYearOffset * 365;
        const capacity = processorCapacityForState(state);
        const dailyCapacityHead = capacity.dailyCapacityHead;
        const slotBookedHead = processorBookedHead(
          state,
          slotProcessorId,
          pickupYearIndexForSlot,
          pickupDayOfYear,
        );
        const slotPlan = processorDeliverySlots({
          entries: [
            {
              id: herd.id,
              speciesId: herd.speciesId,
              head: headCount,
              readyDay: requestedPickupDay,
              welfareScore: herdWelfare(state, herd).score,
            },
          ],
          day: state.clock.day,
          dailyCapacityHead: Math.max(0, dailyCapacityHead - slotBookedHead),
        });
        const slot = slotPlan.accepted[0];
        if (slot === undefined || slot.slotDay !== requestedPickupDay) {
          return {
            state: gate.state,
            code: 'NO_DELIVERY_SLOT',
            data: {
              species,
              herdId: herd.id,
              headCount,
              pickupDay: requestedPickupDay,
              dailyCapacityHead,
              usedToday: slotBookedHead,
              enablingTool: 'get_processor_queue',
              nextSlotDay: slotPlan.queued[0]?.slotDay ?? null,
              ...slotPlan,
            },
          };
        }
        // A carcass delivery must rest on a weighed pen. Without this gate an
        // unweighed bought herd settles a zero-value receivable and still
        // loses head; a caller `avgWeightKg` never supplies the missing weight.
        if (
          !(avgWeightKg > 0) &&
          (species === 'swine' ||
            species === 'feedlot' ||
            species === 'broiler')
        ) {
          return {
            state: gate.state,
            code: 'VALIDATION_ERROR',
            data: {
              species,
              herdId: herd.id,
              reason: 'carcass weight is unknown for this herd',
              enablingTool: 'manage_herd_work action=schedule kind=weigh',
            },
          };
        }
        // Every carcass grade is derived from persisted herd state (weight,
        // condition, health, disease, cull class, feed conversion); a caller
        // `grade` or `avgWeightKg` argument is ignored below.
        const carcassGrade = carcassGradeForHerd({
          state,
          herd,
          avgWeightKg,
        });
        let payoutPerHead: number;
        let payoutBasis: string;
        const procedureMultiplier = procedureSaleMultiplier(
          herd.procedures,
          state.clock.day,
        );
        const meatProductId = processorMeatProductId(species);
        if (meatProductId !== undefined) {
          // One carcass basis with process_livestock and processor_delivery:
          // the shared helper converts live kg through the species dressing
          // share and prices the same state-derived grade, so the meat outlets
          // cannot diverge.
          const carcassValueCents = carcassLotCents({
            speciesId: species,
            headCount,
            avgWeightKg,
            priceCentsPerLb: priceFor(meatProductId),
            grade: carcassGrade,
            dressingShare: dressingShareFor(species),
          });
          payoutPerHead =
            carcassValueCents === null
              ? 0
              : procedureAdjustedSaleCents(
                  Math.round(carcassValueCents / headCount),
                  procedureMultiplier,
                );
          payoutBasis = `${meatProductId} at ${Math.round(dressingShareFor(species) * 100)}% dressing per head (${carcassGrade})`;
        } else if (species === 'layer') {
          payoutPerHead = procedureAdjustedSaleCents(
            priceFor('spent-hens'),
            procedureMultiplier,
          );
          payoutBasis = 'spent hens per head';
        } else {
          // Beef and dairy culls settle at the same state-derived cull quote
          // as the live-head outlet (cull class, price curve, procedure
          // history); the flat cull-cow fallback is retired.
          payoutPerHead = Math.max(
            0,
            cullQuoteForHerd(gate.state, herd, context).priceCentsPerHead,
          );
          payoutBasis = `state-derived cull quote per head (${carcassGrade})`;
        }
        const payoutCents = payoutPerHead * headCount;
        const ignoredArgs = [
          'capacityBu',
          'capacityHead',
          'dailyCapacityHead',
          'avgWeightKg',
          'weightKg',
          'minWeightKg',
          'maxWeightKg',
          'grade',
          'gradeMultiplier',
          'transportHours',
          'hours',
        ].filter((key) => input[key] !== undefined);
        const welfare = herdWelfare(state, herd);
        const deliveryAcceptance = processorDeliveryAcceptance({
          head: headCount,
          avgWeightKg,
          minWeightKg: weightBounds.minWeightKg,
          maxWeightKg: weightBounds.maxWeightKg,
          welfareScore: welfare.score,
          quarantined: herd.disease?.quarantined === true,
          withdrawalActive: herdWithdrawalActive(herd, state.clock.ticks),
          clinicalSick: herd.clinicalSick === true,
          slotDay: slot.slotDay,
          day: state.clock.day,
          carcassGrade,
          requestedHead: headCount,
          bookedHead: slotBookedHead,
          dailyCapacityHead,
        });
        if (!deliveryAcceptance.accepted) {
          // A refusal for a below-standard welfare delivery docks processor
          // standing once per day (a retry on the same day is a no-op).
          const refusedState = deliveryAcceptance.reasons.some((reason) =>
            reason.includes('welfare below processor floor'),
          )
            ? recordWelfareReputation(
                gate.state,
                herd.id,
                welfare.score,
                headCount,
                processorId,
              )
            : gate.state;
          return {
            state: refusedState,
            code: 'DELIVERY_REJECTED',
            data: {
              species,
              herdId: herd.id,
              headCount,
              pickupDay: slot.slotDay,
              reasons: deliveryAcceptance.reasons,
              welfareScore: welfare.score,
              avgWeightKg,
              minWeightKg: weightBounds.minWeightKg,
              maxWeightKg: weightBounds.maxWeightKg,
              enablingTool: processorDeliveryRejectionTool(
                deliveryAcceptance.reasons,
              ),
              nextSlotDay: slotPlan.queued[0]?.slotDay ?? null,
            },
          };
        }
        const transportCondition =
          stringArgAny(input, 'transportCondition', 'transport') || 'standard';
        if (
          transportCondition !== 'careful' &&
          transportCondition !== 'standard' &&
          transportCondition !== 'poor'
        ) {
          return {
            state: gate.state,
            code: 'VALIDATION_ERROR',
            data: {
              transportCondition,
              allowed: ['careful', 'standard', 'poor'],
            },
          };
        }
        // Transport duration is a published assumption, never a caller knob:
        // attesting more or fewer hours cannot move the welfare gate.
        const transportHours = TRANSPORT_HOURS_TO_PROCESSOR;
        const transportOutcome = processorTransportSettlement({
          condition: transportCondition,
          hours: transportHours,
          head: headCount,
          welfareScore: welfare.score,
        });
        if (transportOutcome.code !== 'OK') {
          return {
            state: gate.state,
            code: 'DELIVERY_TRANSPORT_WELFARE_REJECTED',
            data: {
              species,
              herdId: herd.id,
              headCount,
              reasons: ['transport welfare below floor'],
              welfareScore: welfare.score,
              transportScore: transportOutcome.transport.transportScore,
            },
          };
        }
        // A transport mortality shortfall is a missed/short pickup. The full
        // claim is booked as a receivable; the uncollectible difference is
        // stamped on the scheduled row so Night writes it off to `losses` once
        // under the engine's `PROCESSING-MISSED-PICKUP:${item.id}` key.
        const fullWelfareAdjustedBaseCents = Math.round(
          payoutPerHead * headCount * transportOutcome.payoutMultiplier,
        );
        const welfareAdjustedBaseCents = Math.round(
          payoutPerHead *
            transportOutcome.effectiveHead *
            transportOutcome.payoutMultiplier,
        );
        const welfareAdjustedPayoutCents = Math.round(
          welfareAdjustedBaseCents * processorStanding.priceMultiplier,
        );
        // Bounded late-sale haircut shared with the process_livestock outlet:
        // a batch held past its market window wasted feed, priced once here.
        const lateSale = gate.lateSaleFeedWaste === true;
        const lateSaleSettlement = applyLateSaleDiscountCents(
          welfareAdjustedPayoutCents,
          lateSale,
        );
        const settledPayoutCents = lateSaleSettlement.netCents;
        if (
          !Number.isSafeInteger(settledPayoutCents) ||
          settledPayoutCents <= 0
        ) {
          return {
            state: gate.state,
            code: 'INVALID_SALE',
            data: { species, headCount, payoutCents },
          };
        }
        // The processor is the welfare certification's sale outlet: resolve the
        // badge premium through the same certification authority as every other
        // sale, separate from the welfare-score multiplier above.
        const certificationOutcome = resolveCertificationSale({
          state: gate.state,
          definitions: certificationsWithTransitional(
            context?.catalog?.certifications.certifications ?? [],
          ),
          cropId:
            herdCullProductId(herd) ??
            CULL_PRODUCT_BY_SPECIES[species] ??
            species,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
          // Head count, so this outlet shares the same rule as sell_product.
          saleUnits: headCount,
          saleValueCents: settledPayoutCents,
          processorOutlet: true,
          recordViolation,
        });
        const certificationPremiumPct = certificationOutcome.premiumPct;
        const certifiedPayoutCents = Math.round(
          settledPayoutCents * (1 + certificationPremiumPct / 100),
        );
        // Same published stages on the full claim, so the write-off is exactly
        // the shortfall and never a second charge against collectible cash.
        const fullCertifiedPayoutCents = Math.round(
          applyLateSaleDiscountCents(
            Math.round(
              fullWelfareAdjustedBaseCents * processorStanding.priceMultiplier,
            ),
            lateSale,
          ).netCents *
            (1 + certificationPremiumPct / 100),
        );
        const missedPickupCents = Math.max(
          0,
          fullCertifiedPayoutCents - certifiedPayoutCents,
        );
        const settledState = certificationOutcome.state;
        // Re-read the slot ledger at settlement so a second booking cannot
        // silently sum past the day's cap: the refusal is the same
        // DELIVERY_REJECTED shape the acceptance gate publishes.
        const slotBooking = withProcessorSlotBooking(
          settledState,
          slotProcessorId,
          pickupYearIndexForSlot,
          pickupDayOfYear,
          headCount,
          dailyCapacityHead,
        );
        if (!slotBooking.ok) {
          return {
            state: settledState,
            code: 'DELIVERY_REJECTED',
            data: {
              species,
              herdId: herd.id,
              headCount,
              pickupDay: slot.slotDay,
              reasons: ['processor capacity booked'],
              processorCode: slotBooking.code,
              welfareScore: welfare.score,
              avgWeightKg,
              enablingTool: 'get_processor_queue',
              nextSlotDay: slotPlan.queued[0]?.slotDay ?? null,
            },
          };
        }
        const removal = removeHeadAndValue(herd, headCount, {
          status: 'sold',
          ...(selectedAnimalIds === undefined
            ? {}
            : { animalIds: selectedAnimalIds }),
        });
        const livestock = [...state.livestock];
        // A herd that still owns a poultry cycle keeps its zero-head row so a
        // full processing delivery does not destroy the incubator and batches.
        if (removal.herd.head <= 0 && herd.poultryCycle === undefined) {
          livestock.splice(herdIndex, 1);
        } else {
          livestock[herdIndex] = appendHerdMovement(removal.herd, {
            kind: 'processing',
            head: headCount,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            premisesId: removal.herd.premisesId ?? `PREM-${herd.id}`,
            note: 'processor delivery',
            ...(removal.removedAnimalIds.length === 0
              ? {}
              : { animalIds: removal.removedAnimalIds.slice(0, 500) }),
          });
        }
        const item = {
          id: `PROC-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
          dueDay: pickupDayOfYear,
          kind: 'processing',
          amountCents: certifiedPayoutCents,
          ...(missedPickupCents > 0 ? { missedPickupCents } : {}),
          dueYearIndex: pickupYearIndexForSlot,
          productId: species,
          quantity: headCount,
          unit: 'head',
          sourceHerdId: herd.id,
          headAlreadyRemoved: headCount,
        };
        const pickupUsageKey = `${pickupYearIndexForSlot}-${pickupDayOfYear}`;
        const ledger = postLedgerEntry(
          // Base on the settled state: an unreported-movement evasion fine and
          // any certification audit fine are posted there, and dropping either
          // would lose the consequence.
          settledState.ledger,
          state.clock,
          `Processor delivery: ${species} x${headCount}`,
          livestockSaleBookValueEntries(removal.valueRemovedCents, {
            // Book the full claim: Night collects the reduced amount and posts
            // the stamped shortfall to `losses` under one stable once-key.
            proceedsCents: fullCertifiedPayoutCents,
            proceedsAccountId: 'receivables',
          }),
        );
        const processorStandingBefore = processorStanding.score;
        const standingState = recordWelfareReputation(
          settledState,
          herd.id,
          welfare.score,
          headCount,
          processorId,
        );
        // Same scale as the "before" read: the blended buyer-standing score,
        // not the raw reputation, so the published delta cannot mix scales.
        const processorStandingAfter = getBuyerStanding(
          standingState,
          processorStandingKey,
        ).score;
        return {
          state: {
            ...standingState,
            livestock,
            ledger,
            // Keep the cash mirror in step with the ledger after both the
            // gate's fine and this delivery's receivable posting.
            finance: {
              ...standingState.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            scheduled: [...settledState.scheduled, item],
            extendedSystems: {
              ...settledState.extendedSystems,
              processorDeliveryUsage: {
                ...(settledState.extendedSystems?.processorDeliveryUsage ?? {}),
                [pickupUsageKey]: slotBookedHead + headCount,
              },
              processorSlotLedger: slotBooking.ledger,
            },
          },
          code: 'OK',
          data: {
            species,
            headCount,
            scheduledId: item.id,
            pickupDay: slot.slotDay,
            dueDay: item.dueDay,
            dueYearIndex: item.dueYearIndex,
            usedToday: slotBookedHead,
            pickupDayBookedHead: slotBookedHead,
            capacityBasis: capacity.basis,
            totalHerdHead: capacity.totalHerdHead,
            removedValueCents: removal.valueRemovedCents,
            remainingToday: Math.max(
              0,
              dailyCapacityHead - slotBookedHead - headCount,
            ),
            payoutCents: certifiedPayoutCents,
            ...(missedPickupCents > 0
              ? {
                  missedPickupCents,
                  bookedReceivableCents: fullCertifiedPayoutCents,
                }
              : {}),
            basePayoutCents: payoutCents,
            ...(certificationPremiumPct > 0 ? { certificationPremiumPct } : {}),
            enrolledAcres: certificationOutcome.enrolledAcres,
            certificationSaleUnits: certificationOutcome.saleUnits,
            certificationProrationBasis: certificationOutcome.prorationBasis,
            certificationAnnualValueCapCents:
              certificationOutcome.annualEligibleValueCents,
            certificationEligibleSaleValueCents:
              certificationOutcome.eligibleSaleValueCents,
            ...(certificationOutcome.premiumWithheldReason === null
              ? {}
              : {
                  premiumWithheldReason:
                    certificationOutcome.premiumWithheldReason,
                  recordsIncompleteApplicationIds:
                    certificationOutcome.recordsIncompleteApplicationIds,
                  suspendedApplicationIds:
                    certificationOutcome.suspendedApplicationIds,
                  enablingTool: 'log_certification_record',
                }),
            lateSaleFeedWaste: lateSale,
            lateSaleDiscountCents: lateSaleSettlement.discountCents,
            processorStandingScore: processorStandingBefore,
            processorStandingScoreBefore: processorStandingBefore,
            processorStandingScoreAfter: processorStandingAfter,
            processorStandingDelta:
              processorStandingAfter - processorStandingBefore,
            processorStandingPriceMultiplier: processorStanding.priceMultiplier,
            processorStandingKey,
            processorStandingTermsMultiplier: processorStanding.termsMultiplier,
            processorSettlementLagDays,
            welfareBasePayoutCents: welfareAdjustedBaseCents,
            payoutBasis,
            carcassGrade: deliveryAcceptance.grade,
            gradeMultiplier: gradeMultiplier(carcassGrade),
            welfareScore: welfare.score,
            welfareMultiplier: deliveryAcceptance.priceMultiplier,
            publishedWelfareMultiplier: welfarePremiumMultiplier(welfare.score),
            welfareBand: welfareBand(welfare.score),
            welfareMeetsMinimumStandard:
              welfare.score >= WELFARE_MINIMUM_STANDARD,
            // The multiplier actually applied to the carcass basis is the
            // transport-parity outcome (welfare curve x transport), not the
            // raw welfare curve; name it so the payout arithmetic closes.
            appliedPayoutMultiplier: transportOutcome.payoutMultiplier,
            deliveryAcceptance: {
              accepted: deliveryAcceptance.accepted,
              priceMultiplier: deliveryAcceptance.priceMultiplier,
              reasons: deliveryAcceptance.reasons,
              nextSlotDay: deliveryAcceptance.nextSlotDay,
            },
            transportCondition: transportOutcome.transport.condition,
            transportScore: transportOutcome.transport.transportScore,
            effectiveHead: transportOutcome.effectiveHead,
            transportPayoutMultiplier: transportOutcome.payoutMultiplier,
            ...(gate.evasionFinePosted
              ? {
                  evasionFineCents: gate.evasionFineCents,
                  evasionFinePosted: true,
                }
              : {}),
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 74,
    tool: {
      name: 'get_input_market',
      domain: 'markets',
      action: 'get_input_market',
      phase: '*',
      description:
        'Return state-derived input quotes with live stock, delivery ETAs, supplier standing, seeded supplier price/strike outcomes, published macro-index terms, bulk tiers, active shock rationing, and the market rhythm/event status readout. Pass quantity to preview the fill and discount tier for a planned order.',
      inputSchema: schemaWithExtraArgs('get_input_market', 'markets', {
        quantity: { type: 'number', minimum: 0 },
        qty: { type: 'number', minimum: 0 },
        variety: { type: 'string' },
        varietyId: { type: 'string' },
        variety_id: { type: 'string' },
      }),
      invoke: (state, _args, context) => {
        const input = asRecord(_args);
        // Declared read filters the handler does not apply: echo them so a
        // caller never believes a supplier/product filter narrowed the board.
        const ignoredArgs = ignoredMarketReadArgs(input);
        const products = context?.catalog?.products.products ?? [];
        const suppliers = context?.catalog?.products.supplier_policies ?? [];
        const activeShocks = activeSupplyShocks(state.supplyShocks?.records, {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        const marketRef = state.market;
        const commodityMove =
          marketRef === undefined
            ? 0
            : commodityReferenceMovePct(
                marketRef.pricesCents['corn'] ?? 0,
                marketRef.priceProfiles?.['corn']?.basePriceCents ?? 0,
              );
        const previewQuantityRaw = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        const previewQuantity =
          previewQuantityRaw > 0 ? previewQuantityRaw : undefined;
        const quotes = products.map((product) =>
          inputMarketQuote(
            state,
            product,
            suppliers,
            activeShocks,
            commodityMove,
            typeof context?.seed === 'string' ? context.seed : undefined,
            previewQuantity,
          ),
        );
        // Optional variety filter publishes the same premium and availability
        // discount `order_input` will charge for that variety, so an agent can
        // compare variety seed cost before committing to the order.
        const varietyFilter = stringArgAny(
          input,
          'variety',
          'varietyId',
          'variety_id',
        );
        let varietyQuote: Record<string, unknown> | undefined;
        if (varietyFilter.length > 0) {
          varietyQuote = varietySeedQuote({
            state,
            varietyId: varietyFilter,
            quotes,
            products,
            ...(context?.catalog?.crops === undefined
              ? {}
              : { crops: context.catalog.crops }),
            ...(context?.catalog?.varieties === undefined
              ? {}
              : { varieties: context.catalog.varieties }),
          });
          if (varietyQuote === undefined) {
            return {
              state,
              code: 'UNKNOWN_ID',
              data: { varietyId: varietyFilter },
            };
          }
        }
        const supplierStanding = suppliers.map((supplier) => {
          const score = getInputSupplierReputationScore(state, supplier.id);
          return {
            supplierId: supplier.id,
            supplierKey: inputSupplierReputationKey(supplier.id),
            score,
            band: reputationBand(score),
            priceMultiplier: reputationServiceFeeMultiplier(score),
            termsMultiplier: reputationTermsMultiplier(score),
            availabilityFactor: inputAvailabilityFactor(score / 100),
            nextEnablingTool: 'order_input',
          };
        });
        return {
          state,
          code: 'OK',
          data: {
            available: quotes.reduce(
              (total, quote) => total + quote.available,
              0,
            ),
            discountCents: quotes.reduce(
              (max, quote) => Math.max(max, quote.discountCents),
              0,
            ),
            products: quotes,
            supplierStanding,
            ...(varietyQuote === undefined ? {} : { varietyQuote }),
            commodityReference: commodityReferenceFor(state),
            activeShocks,
            marketStatus: {
              rhythm: marketRhythmStatus(state),
              events: marketEventReadout(state),
            },
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
            ...inputMarketExtras(state),
          },
        };
      },
    },
  },
  {
    order: 74.1,
    tool: {
      name: 'get_processor_queue',
      domain: 'markets',
      action: 'get_processor_queue',
      phase: '*',
      readOnly: true,
      description:
        'Read the processor delivery queue and remaining daily slot capacity used by send_to_processing.',
      invoke: (state, args, context) =>
        manageProcessorQueue(state, args, context),
    },
  },
  {
    order: 74.2,
    tool: {
      name: 'manage_pickup',
      domain: 'markets',
      action: 'manage_pickup',
      phase: '*',
      description:
        'Reschedule or cancel a booked processor pickup (kind processing) using its scheduled id from get_herd_status processorPickups. action=reschedule_pickup with pickupDay (and pickupYearIndex for next-year) moves the due date within 730 days of the current day while keeping the remaining receivable and miss history. action=cancel_pickup reverses the receivable and restores sold product inventory; a pickup whose live head already left the herd is refused with PICKUP_HEAD_REMOVED.',
      invoke: (state, args, context) => managePickup(state, args, context),
    },
  },
];
