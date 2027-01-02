// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
/**
 * Single land-sale pricing and gating seam. Purpose: the observation parcel
 * row and `sell_land` must quote the same revalued price, tile realisation,
 * closing costs, mortgage payoff and rent deduction, and must agree on whether
 * a growing crop stand blocks the sale. Owner: engine land transfers.
 */
import { standingCropOnField } from './crop-zone-commit.ts';
import {
  LEASE_INSTALLMENT_DAYS,
  pendingLeaseSettlements,
  remainingContractedLeaseRentCents,
} from './lease-engine.ts';
import { landMortgageLoans } from './lender.ts';
import {
  parcelCapitalGainCents,
  parcelCapitalGainSignedCents,
  parcelClosingCostsCents,
  parcelCostBasisCents,
  parcelSaleNetCashCents,
  parcelSaleQuoteCents,
  revaluedLandQuoteCents,
} from './parcel-transfers.ts';
import type { FarmState } from './state/types.ts';
import { landBasisKey, taxBasisKey } from './tax.ts';
import { fieldTileDrainageValueCents } from './tile-drainage.ts';

type ZoneWithStand = {
  readonly id: string;
  readonly cropStand?: {
    readonly cropId: string;
    readonly stage: string;
    readonly valuation?: { readonly kind?: string };
  };
};

export interface LandSaleStandBlock {
  readonly fieldId: string;
  readonly zoneId?: string;
  readonly cropId?: string;
  readonly stage?: string;
  readonly kind?: string;
  readonly zoneIds: readonly string[];
}

/**
 * Single land-sale crop gate. Delegates stand detection to
 * `standingCropOnField`, so a whole-field stand and every management-zone
 * stand are refused with the same `CROP_STAND_BLOCKS_SALE` payload. A failed or
 * perennial stand is not a growing annual crop and does not block the sale.
 */
export function standBlocksLandSale(
  field: FarmState['fields'][number],
): LandSaleStandBlock | undefined {
  const standing = standingCropOnField(field);
  if (!standing.wholeField && standing.zoneIds.length === 0) return undefined;
  if (standing.wholeField && field.cropStand !== undefined) {
    const stand = field.cropStand;
    if (stand.stage !== 'failed' && stand.valuation?.kind !== 'perennial') {
      return {
        fieldId: field.id,
        ...(stand.cropId.length > 0 ? { cropId: stand.cropId } : {}),
        stage: stand.stage,
        ...(stand.valuation?.kind === undefined
          ? {}
          : { kind: stand.valuation.kind }),
        zoneIds: standing.zoneIds,
      };
    }
  }
  // No zoned stand survives the whole-field exemption: a failed or perennial
  // whole-field stand must not fall through to a phantom zone block.
  if (standing.zoneIds.length === 0) return undefined;
  const zones = (field.zones as readonly ZoneWithStand[] | undefined) ?? [];
  const zone = zones.find((candidate) =>
    standing.zoneIds.includes(candidate.id),
  );
  const stand = zone?.cropStand;
  return {
    fieldId: field.id,
    ...(zone === undefined ? {} : { zoneId: zone.id }),
    ...(stand !== undefined && stand.cropId.length > 0
      ? { cropId: stand.cropId }
      : {}),
    ...(stand?.stage === undefined ? {} : { stage: stand.stage }),
    ...(stand?.valuation?.kind === undefined
      ? {}
      : { kind: stand.valuation.kind }),
    zoneIds: standing.zoneIds,
  };
}

/** First growing-crop block on any field of the parcel, if any. */
export function parcelStandBlock(
  state: FarmState,
  parcelId: string,
): LandSaleStandBlock | undefined {
  for (const field of state.fields) {
    if (field.parcelId !== parcelId) continue;
    const blocked = standBlocksLandSale(field);
    if (blocked !== undefined) return blocked;
  }
  return undefined;
}

/** Installed tile residual on the parcel's fields, paid out on sale. */
export function parcelTileValueCents(
  state: FarmState,
  parcelId: string,
): number {
  let total = 0;
  for (const field of state.fields) {
    if (field.parcelId !== parcelId) continue;
    total += fieldTileDrainageValueCents(field.drainage);
  }
  return total;
}

/** Outstanding rent on active leases bound to the parcel. */
export function parcelOutstandingRentCents(
  state: FarmState,
  parcelId: string,
): number {
  const activeLeases = (state.leases?.agreements ?? []).filter(
    (lease) =>
      (lease.parcelId ?? lease.leaseId) === parcelId && !lease.terminated,
  );
  const paid = LEASE_INSTALLMENT_DAYS.map((day) => day < state.clock.day) as [
    boolean,
    boolean,
  ];
  let total = 0;
  for (const lease of activeLeases) {
    const structure = lease.structure ?? 'fixed';
    if (structure === 'flex' || structure === 'crop_share') {
      total += pendingLeaseSettlements(state, lease.leaseId).reduce(
        (sum, pending) => {
          const quoted = pending.quotedLandlordCents;
          return (
            sum +
            (typeof quoted === 'number' && Number.isFinite(quoted) && quoted > 0
              ? quoted
              : lease.annualRentCents)
          );
        },
        0,
      );
    } else {
      total += remainingContractedLeaseRentCents(
        lease,
        state.clock.day,
        paid,
        LEASE_INSTALLMENT_DAYS,
      );
    }
  }
  return total;
}

export interface ParcelSaleEstimate {
  readonly parcelId: string;
  readonly acres: number;
  readonly bookQuoteCents: number;
  readonly landQuoteCents: number;
  readonly tileValueCents: number;
  readonly salePriceCents: number;
  readonly basisCents: number;
  readonly closingCostsCents: number;
  readonly netCashCents: number;
  readonly capitalGainCents: number;
  readonly capitalLossCents: number;
  readonly saleGainLossCents: number;
  readonly mortgagePayoffCents: number;
  readonly outstandingRentCents: number;
  readonly cashProceedsCents: number;
  readonly estimatedCashCents: number;
  readonly standBlock?: LandSaleStandBlock;
}

/**
 * Canonical parcel sale estimate shared by `sell_land` and the observation
 * parcel row. Installed tile is part of the sale price (it lives in the
 * `structures` NAV bucket); the land capital gain is computed on the land
 * quote only, matching the land basis.
 */
export function parcelSaleEstimate(
  state: FarmState,
  parcel: FarmState['land']['parcels'][number],
  purchasePriceCentsPerAcre?: number | null,
): ParcelSaleEstimate {
  const pricingInput = {
    marketValueCents: parcel.marketValueCents,
    purchasePriceCentsPerAcre,
    acres: parcel.acres,
  };
  const bookQuoteCents = parcelSaleQuoteCents(pricingInput);
  const hasBookQuote =
    Number.isSafeInteger(bookQuoteCents) && bookQuoteCents > 0;
  const landQuoteCents = hasBookQuote
    ? revaluedLandQuoteCents({
        bookMarketValueCents: bookQuoteCents,
        acres: parcel.acres,
        yearIndex: state.clock.yearIndex,
      })
    : NaN;
  const tileValueCents = parcelTileValueCents(state, parcel.parcelId);
  const salePriceCents = Number.isSafeInteger(landQuoteCents)
    ? landQuoteCents + tileValueCents
    : landQuoteCents;
  // The persisted acquisition basis (direct purchase or auction bid plus
  // closing) is the real cost; the catalog quote is only a fallback for a
  // parcel that has no recorded tax basis.
  const persistedBasis =
    state.programsState?.funds?.[taxBasisKey(landBasisKey(parcel.parcelId))] ??
    state.programsState?.funds?.[landBasisKey(parcel.parcelId)];
  const basisCents =
    typeof persistedBasis === 'number' &&
    Number.isSafeInteger(persistedBasis) &&
    persistedBasis >= 0
      ? persistedBasis
      : parcelCostBasisCents(pricingInput);
  const hasBasis = Number.isSafeInteger(basisCents) && basisCents >= 0;
  const priced = Number.isSafeInteger(salePriceCents) && salePriceCents >= 0;
  const closingCostsCents = priced
    ? parcelClosingCostsCents(salePriceCents)
    : 0;
  const netCashCents = priced ? parcelSaleNetCashCents(salePriceCents) : 0;
  const capitalGainCents =
    priced && hasBasis ? parcelCapitalGainCents(landQuoteCents, basisCents) : 0;
  const capitalLossCents =
    priced && hasBasis ? Math.max(0, basisCents - landQuoteCents) : 0;
  const saleGainLossCents =
    priced && hasBasis
      ? parcelCapitalGainSignedCents(landQuoteCents, basisCents)
      : 0;
  const mortgagePayoffCents = landMortgageLoans(state, parcel.parcelId).reduce(
    (sum, loan) => sum + loan.balanceCents,
    0,
  );
  const outstandingRentCents = parcelOutstandingRentCents(
    state,
    parcel.parcelId,
  );
  const cashProceedsCents = netCashCents - mortgagePayoffCents;
  const standBlock = parcelStandBlock(state, parcel.parcelId);
  return {
    parcelId: parcel.parcelId,
    acres: parcel.acres,
    bookQuoteCents,
    landQuoteCents,
    tileValueCents,
    salePriceCents,
    basisCents,
    closingCostsCents,
    netCashCents,
    capitalGainCents,
    capitalLossCents,
    saleGainLossCents,
    mortgagePayoffCents,
    outstandingRentCents,
    cashProceedsCents,
    estimatedCashCents: cashProceedsCents - outstandingRentCents,
    ...(standBlock === undefined ? {} : { standBlock }),
  };
}

/** Persisted acquisition-price key so a sale can reconcile price + closing. */
const LAND_ACQUISITION_PRICE_PREFIX = 'land_acquisition_price:';

/** Funds key for one parcel's recorded purchase price (excl. closing). */
export function landAcquisitionPriceKey(parcelId: string): string {
  if (parcelId.trim().length === 0) {
    throw new RangeError('land parcel id must not be blank');
  }
  return `${LAND_ACQUISITION_PRICE_PREFIX}${parcelId}`;
}

/** Recorded purchase price of a bought parcel, or null for a rented one. */
export function landAcquisitionPriceCents(
  state: FarmState,
  parcelId: string,
): number | null {
  const raw = state.programsState?.funds?.[landAcquisitionPriceKey(parcelId)];
  return typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0
    ? raw
    : null;
}

/**
 * Records the purchase price leg of a parcel's basis. Only a purchase calls
 * this; a rented parcel never acquires a purchase basis row.
 */
export function recordLandAcquisitionPrice(
  state: FarmState,
  parcelId: string,
  priceCents: number,
): FarmState {
  if (!Number.isSafeInteger(priceCents) || priceCents <= 0) return state;
  const funds = state.programsState?.funds ?? {};
  const key = landAcquisitionPriceKey(parcelId);
  if (funds[key] === priceCents) return state;
  return {
    ...state,
    programsState: {
      applications: [...(state.programsState?.applications ?? [])],
      funds: { ...funds, [key]: priceCents },
    },
  };
}

/** Per-parcel profit reconciliation across the acquisition and sale legs. */
export interface ParcelProfitReconciliation {
  readonly parcelId: string;
  readonly acquisitionPriceCents: number | null;
  readonly acquisitionClosingCents: number | null;
  readonly costBasisCents: number;
  readonly saleQuoteCents: number;
  readonly saleClosingCents: number;
  readonly saleProceedsNetCents: number;
  readonly capitalGainSignedCents: number;
  readonly netProfitCents: number;
}

/**
 * Per-parcel P&L row: purchase price + purchase closing = cost basis; sale
 * quote − sale closing = net proceeds; the gain/loss is
 * `parcelCapitalGainSignedCents(quote, basis)` so a reconciliation read can
 * never disagree with the ledger's capital-gain posting.
 */
export function parcelProfitReconciliation(input: {
  readonly parcelId: string;
  readonly acquisitionPriceCents: number | null;
  readonly costBasisCents: number;
  readonly saleQuoteCents: number;
}): ParcelProfitReconciliation {
  const saleClosingCents = parcelClosingCostsCents(input.saleQuoteCents);
  const saleProceedsNetCents = input.saleQuoteCents - saleClosingCents;
  return {
    parcelId: input.parcelId,
    acquisitionPriceCents: input.acquisitionPriceCents,
    acquisitionClosingCents:
      input.acquisitionPriceCents === null
        ? null
        : input.costBasisCents - input.acquisitionPriceCents,
    costBasisCents: input.costBasisCents,
    saleQuoteCents: input.saleQuoteCents,
    saleClosingCents,
    saleProceedsNetCents,
    capitalGainSignedCents: parcelCapitalGainSignedCents(
      input.saleQuoteCents,
      input.costBasisCents,
    ),
    netProfitCents: saleProceedsNetCents - input.costBasisCents,
  };
}
