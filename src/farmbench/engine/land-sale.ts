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
  const basisCents = parcelCostBasisCents(pricingInput);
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
