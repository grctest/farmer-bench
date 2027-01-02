/** Land auctions, neighbour bidding and rent renegotiation. */
import { nextFieldId, uniqueId } from '../../core/ids.ts';
import { uniform } from '../../core/rng.ts';
import { recordLandAcquisitionPrice } from '../../engine/land-sale.ts';
import {
  commodityCycleIndex,
  createLeaseAgreement,
  decideRentRenegotiationForState,
  existingRenegotiationForLeaseYear,
  LEASE_INSTALLMENT_DAYS,
  LEASE_RENT_PER_ACRE_BAND_CENTS,
  leaseAuctionReserveCentsPerAcre,
  leaseIdentityConflict,
  neighbourAuctionBids,
  nextLeaseSequenceId,
  renegotiateLeaseRent,
  rentRenegotiationDeadline,
  settleLeaseAuction,
} from '../../engine/lease-engine.ts';
import { NAMED_LANDLORD_ID } from '../../engine/lease-shared.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  PARCEL_CLOSING_COST_PCT,
  parcelClosingCostsCents,
  parcelSaleQuoteCents,
} from '../../engine/parcel-transfers.ts';
import {
  adjustReputation,
  landlordReputationKey,
} from '../../engine/reputation.ts';
import { attachRealismZonesForAcquiredField } from '../../engine/scenario.ts';
import { createSoil, type SoilTexture } from '../../engine/soil.ts';
import { initialStoneLoadForTexture } from '../../engine/soil-grading.ts';
import { buildFieldGridRef } from '../../engine/spatial/field-grid-ref.ts';
import type {
  FarmState,
  LandAuctionLotState,
  RentRenegotiationState,
} from '../../engine/state/types.ts';
import { landBasisKey, recordPurchaseBasis } from '../../engine/tax.ts';
import {
  fieldSetbackDistancesFromFeatures,
  withFieldSetbacks,
} from '../../engine/water-rights.ts';
import {
  fieldLocationFromId,
  microclimateForIdentity,
} from '../../engine/weather.ts';
import {
  asRecord,
  hasLeaseBindingAuthority,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

/** Provisional soil texture proxy for a catalog soil class. */
function soilTextureForClass(soilClass: string): SoilTexture {
  if (soilClass.startsWith('A')) return 'silt_loam';
  if (soilClass.startsWith('C')) return 'clay_loam';
  return 'loam';
}

/** Field for parcel. */
function fieldForParcel(input: {
  readonly state: FarmState;
  readonly parcelId: string;
  readonly acres: number;
  readonly soilClass: string;
  readonly soilTexture?: SoilTexture;
  readonly fieldId: string;
  readonly parcelFeatures?: readonly string[];
}) {
  const sideM = Math.max(10, Math.round(Math.sqrt(input.acres * 4046.8564224)));
  const texture = input.soilTexture ?? soilTextureForClass(input.soilClass);
  return attachRealismZonesForAcquiredField(
    withFieldSetbacks(
      {
        id: input.fieldId,
        parcelId: input.parcelId,
        acres: input.acres,
        widthM: sideM,
        lengthM: sideM,
        soilClass: input.soilClass,
        ...(input.parcelFeatures === undefined ||
        input.parcelFeatures.length === 0
          ? {}
          : { parcelFeatures: [...input.parcelFeatures] }),
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil(texture),
        gridRef: buildFieldGridRef({
          fieldId: input.fieldId,
          widthM: sideM,
          lengthM: sideM,
        }),
        stoneLoad: initialStoneLoadForTexture(
          texture,
          uniform(input.parcelId, 'land', 0, `stone-load:${input.fieldId}`, 0),
        ),
        // An acquired field joins the same seeded per-field microclimate world as
        // the opening lease, so two fields can differ under identical regional sky.
        microclimate: microclimateForIdentity(input.fieldId, input.parcelId),
      },
      // Catalog features carry the water/house/well setbacks they imply, so an
      // auction-acquired field has the same flood-risk enforcement as an
      // opening parcel instead of reading `setback_unknown`.
      fieldSetbackDistancesFromFeatures(input.parcelFeatures),
    ),
  );
}

/** Auction window code. */
function auctionWindowCode(
  state: FarmState,
  opensYearIndex: number,
  opensDay: number,
  closesYearIndex: number,
  closesDay: number,
): 'OK' | 'AUCTION_NOT_OPEN' | 'AUCTION_CLOSED' {
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const opensOrdinal = opensYearIndex * 365 + opensDay;
  const closesOrdinal = closesYearIndex * 365 + closesDay;
  if (nowOrdinal < opensOrdinal) return 'AUCTION_NOT_OPEN';
  if (nowOrdinal > closesOrdinal) return 'AUCTION_CLOSED';
  return 'OK';
}

/**
 * Day of year the calibrated spring planting window opens (`corn`, the
 * earliest row crop). A rent auction that closes before this can still award
 * the current crop year's tenancy; one that closes after it awards next year's.
 */
const SPRING_PLANTING_OPENS_DAY = 115;

/** Catalog lot status: `open` only inside the bidding window. */
function catalogLotStatus(
  state: FarmState,
  opensYearIndex: number,
  opensDay: number,
  closesYearIndex: number,
  closesDay: number,
): LandAuctionLotState['status'] {
  return auctionWindowCode(
    state,
    opensYearIndex,
    opensDay,
    closesYearIndex,
    closesDay,
  ) === 'OK'
    ? 'open'
    : 'closed';
}

/**
 * Bar for a rent auction. The soil/cycle engine quote is the reserve directly:
 * the bid gate accepts anything at or above it, so clamping it to the
 * negotiated cash-rent band made a C, an A and an A+ parcel advertise the same
 * floor. The band now only caps overbids on the bid path.
 */
function rentAuctionReserveCentsPerAcre(input: {
  readonly engineReserveCentsPerAcre: number | undefined;
  readonly catalogRentCentsPerAcre: number | undefined;
  readonly purchasePriceCentsPerAcre: number | null;
}): number {
  const raw =
    input.purchasePriceCentsPerAcre === null
      ? (input.catalogRentCentsPerAcre ?? input.engineReserveCentsPerAcre ?? 0)
      : (input.engineReserveCentsPerAcre ?? input.catalogRentCentsPerAcre ?? 0);
  return Math.max(0, Math.round(raw));
}

function engineReserveCentsPerAcre(input: {
  readonly purchasePriceCentsPerAcre: number | null;
  readonly soilClass: string;
  readonly acres: number;
  readonly openingBidCents: number;
  readonly commodityCycleIndex: number;
}): number | undefined {
  if (
    input.purchasePriceCentsPerAcre !== null &&
    input.purchasePriceCentsPerAcre > 0 &&
    input.acres > 0
  ) {
    return leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: input.purchasePriceCentsPerAcre,
      soilClass: input.soilClass,
      commodityCycleIndex: input.commodityCycleIndex,
    });
  }
  // No purchase price means no soil/cycle quote exists; the opening bid is
  // not a substitute — report the field as absent rather than mislabel it.
  return undefined;
}

// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Land and manure]]
// @lat: [[land-water#Land, leases, and water#Leases]]
/** Shared land auctions tool entries constant used across land auctions calculations. */
export const landAuctionsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 106,
    tool: {
      name: 'get_land_auctions',
      domain: 'leases',
      action: 'get_land_auctions',
      phase: '*',
      description:
        'Return catalog land auctions/renewals together with recorded outcomes and rent-renegotiation requests.',
      invoke: (state, _args, context) => {
        const recorded = state.landAuctions?.lots ?? [];
        const recordedById = new Map(
          recorded.map((lot) => [lot.id, lot] as const),
        );
        const heldParcelIds = new Set(
          state.land.parcels.map((parcel) => parcel.parcelId),
        );
        const catalogLots = (context?.catalog?.landAuctions.auctions ?? [])
          // A parcel the farm already holds is not a live lot: advertising it
          // sends the agent to an ALREADY_HELD bid.
          .filter((auction) => !heldParcelIds.has(auction.parcel_id))
          .map((auction) => {
            const existing = recordedById.get(auction.id);
            if (existing !== undefined) return existing;
            const parcel = context?.catalog?.parcels.parcels.find(
              (candidate) => candidate.id === auction.parcel_id,
            );
            const acres = parcel?.acres ?? 0;
            return {
              id: auction.id,
              parcelId: auction.parcel_id,
              kind: auction.kind,
              acres,
              openingBidCents: auction.opening_bid_cents,
              ...(auction.reserve_price_cents === null
                ? {}
                : { reservePriceCents: auction.reserve_price_cents }),
              ...(auction.rent_cents_per_acre === null
                ? {}
                : { rentCentsPerAcre: auction.rent_cents_per_acre }),
              // Catalog lots belong to the catalog year (year 0); pinning the
              // year stops a closed lot silently re-arming every later year.
              opensYearIndex: 0,
              opensDay: auction.opens_day,
              closesYearIndex: 0,
              closesDay: auction.closes_day,
              status: catalogLotStatus(
                state,
                0,
                auction.opens_day,
                0,
                auction.closes_day,
              ),
            } satisfies LandAuctionLotState;
          });
        const lots = catalogLots.map((lot) => {
          const definition = context?.catalog?.landAuctions.auctions.find(
            (candidate) => candidate.id === lot.id,
          );
          const parcel = context?.catalog?.parcels.parcels.find(
            (candidate) => candidate.id === lot.parcelId,
          );
          const isRent = lot.kind === 'rent' || lot.kind === 'renewal';
          const engineQuote =
            isRent && definition !== undefined && parcel !== undefined
              ? engineReserveCentsPerAcre({
                  purchasePriceCentsPerAcre:
                    parcel.purchase_price_cents_per_acre,
                  soilClass: parcel.soil_class,
                  acres: parcel.acres,
                  openingBidCents: definition.opening_bid_cents,
                  commodityCycleIndex: commodityCycleIndex(state.market),
                })
              : undefined;
          const catalogRentCentsPerAcre =
            definition?.rent_cents_per_acre ?? undefined;
          const catalogReserveTotal =
            definition === undefined
              ? undefined
              : (definition.reserve_price_cents ??
                definition.opening_bid_cents);
          const reserveCentsPerAcre =
            definition === undefined || parcel === undefined
              ? undefined
              : isRent
                ? rentAuctionReserveCentsPerAcre({
                    engineReserveCentsPerAcre: engineQuote,
                    catalogRentCentsPerAcre,
                    purchasePriceCentsPerAcre:
                      parcel.purchase_price_cents_per_acre,
                  })
                : Math.round(
                    (catalogReserveTotal ?? 0) / Math.max(1, parcel.acres),
                  );
          const previewReserveCents = reserveCentsPerAcre;
          const saleBookCents =
            !isRent && parcel !== undefined
              ? parcelSaleQuoteCents({
                  purchasePriceCentsPerAcre:
                    parcel.purchase_price_cents_per_acre,
                  acres: parcel.acres,
                })
              : undefined;
          const acresForPricing = Math.max(1, parcel?.acres ?? lot.acres);
          // `neighbourAuctionBids` is a per-acre model: a sale lot's total
          // book value caps competing bids only after it is rebased onto the
          // same per-acre scale.
          const neighbourBidCapPerAcre =
            isRent ||
            saleBookCents === undefined ||
            !Number.isFinite(saleBookCents)
              ? undefined
              : Math.floor(saleBookCents / acresForPricing);
          const neighbourBids =
            definition === undefined || previewReserveCents === undefined
              ? []
              : neighbourAuctionBids({
                  reserveCentsPerAcre: previewReserveCents,
                  commodityCycleIndex: commodityCycleIndex(state.market),
                  neighbours: (state.neighbours ?? []).map((neighbour) => ({
                    id: neighbour.id,
                    standing: neighbour.standing,
                    distanceKm: neighbour.distanceKm,
                    kind: neighbour.kind,
                  })),
                  neighbourBidIncrementPct:
                    definition.neighbour_bid_increment_pct,
                  ...(neighbourBidCapPerAcre === undefined
                    ? {}
                    : { neighbourBidCapCents: neighbourBidCapPerAcre }),
                });
          const topNeighbour = neighbourBids[0];
          const windowCode = auctionWindowCode(
            state,
            lot.opensYearIndex,
            lot.opensDay,
            lot.closesYearIndex,
            lot.closesDay,
          );
          const isOpen = lot.status === 'open' && windowCode === 'OK';
          const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
          const opensOrdinal = lot.opensYearIndex * 365 + lot.opensDay;
          const closesOrdinal = lot.closesYearIndex * 365 + lot.closesDay;
          const winAtCentsPerAcre = Math.max(
            reserveCentsPerAcre ?? 0,
            topNeighbour?.bidCentsPerAcre ?? 0,
          );
          const prospectiveFieldId = nextFieldId(state);
          return {
            ...lot,
            prospectiveFieldId,
            prospectiveLocationM: fieldLocationFromId(prospectiveFieldId),
            ...(parcel === undefined
              ? {}
              : {
                  soilClass: parcel.soil_class,
                  ...(parcel.features.length === 0
                    ? {}
                    : {
                        parcelFeatures: [...parcel.features],
                        ...(parcel.features.includes('flood_risk')
                          ? { floodRisk: true }
                          : {}),
                        ...(parcel.features.includes('program_eligible')
                          ? { programEligible: true }
                          : {}),
                        ...(parcel.features.includes('erodible')
                          ? {
                              erodible: true,
                              erosionRiskNote:
                                'catalog erodible parcel: steep, low-cover ground loses soil; keep residue or cover and read get_erosion_status',
                            }
                          : {}),
                      }),
                }),
            ...(engineQuote === undefined
              ? {}
              : { engineReserveCentsPerAcre: engineQuote }),
            ...(reserveCentsPerAcre === undefined
              ? {}
              : { reserveCentsPerAcre }),
            // A rent lot publishes the same gate value as its bid reserve:
            // the catalog rent is an input to the engine quote, never a
            // second, unenforced rent shown beside the gate.
            ...(isRent && reserveCentsPerAcre !== undefined
              ? {
                  rentCentsPerAcre: reserveCentsPerAcre,
                  reservePriceCents: reserveCentsPerAcre,
                }
              : {}),
            reserveSource: isRent ? 'engine_soil_cycle' : 'catalog_land_value',
            ...(saleBookCents === undefined || !Number.isFinite(saleBookCents)
              ? {}
              : { bookCents: saleBookCents }),
            ...(winAtCentsPerAcre > 0 ? { winAtCentsPerAcre } : {}),
            ...(topNeighbour === undefined
              ? {}
              : {
                  topNeighbourId: topNeighbour.neighbourId,
                  topNeighbourBidCentsPerAcre: topNeighbour.bidCentsPerAcre,
                }),
            neighbourBidCount: neighbourBids.length,
            windowCode,
            windowStatus:
              windowCode === 'OK'
                ? ('open' as const)
                : windowCode === 'AUCTION_NOT_OPEN'
                  ? ('upcoming' as const)
                  : ('closed' as const),
            isOpen,
            daysUntilOpen: Math.max(0, opensOrdinal - nowOrdinal),
            daysUntilClose: closesOrdinal - nowOrdinal,
          };
        });
        return {
          state,
          code: 'OK',
          data: {
            landAuctions: {
              lots,
              renegotiations: state.landAuctions?.renegotiations ?? [],
              ...(state.landAuctions?.lastAuctionYearIndex === undefined
                ? {}
                : {
                    lastAuctionYearIndex:
                      state.landAuctions.lastAuctionYearIndex,
                  }),
              ...(state.landAuctions?.lastAuctionDay === undefined
                ? {}
                : { lastAuctionDay: state.landAuctions.lastAuctionDay }),
            },
          },
        };
      },
    },
  },
  {
    order: 107,
    tool: {
      name: 'bid_on_land_auction',
      domain: 'leases',
      action: 'bid_on_land_auction',
      phase: 'M/A/E',
      description:
        'Bid on an open catalog land sale, rent or renewal lot. Neighbour farms bid deterministically; a rent/renewal win adds a lease, parcel and field, and a sale win buys the parcel for cash.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const auctionId = stringArgAny(input, 'auctionId', 'auction_id');
        const definition = context?.catalog?.landAuctions?.auctions.find(
          (candidate) => candidate.id === auctionId,
        );
        if (definition === undefined) {
          return { state, code: 'UNKNOWN_AUCTION', data: { auctionId } };
        }
        const existing = (state.landAuctions?.lots ?? []).find(
          (lot) => lot.id === auctionId,
        );
        if (
          existing !== undefined &&
          (existing.status === 'won' || existing.status === 'withdrawn')
        ) {
          return {
            state,
            code: 'AUCTION_CLOSED',
            data: { auctionId, status: existing.status },
          };
        }
        const windowCode = auctionWindowCode(
          state,
          0,
          definition.opens_day,
          0,
          definition.closes_day,
        );
        if (windowCode !== 'OK') {
          return {
            state,
            code: windowCode,
            data: {
              auctionId,
              opensDay: definition.opens_day,
              closesDay: definition.closes_day,
            },
          };
        }
        const parcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === definition.parcel_id,
        );
        if (parcel === undefined) {
          return {
            state,
            code: 'UNKNOWN_PARCEL',
            data: { parcelId: definition.parcel_id },
          };
        }
        if (state.land.parcels.some((held) => held.parcelId === parcel.id)) {
          return {
            state,
            code: 'ALREADY_HELD',
            data: { parcelId: parcel.id },
          };
        }
        const cycle = commodityCycleIndex(state.market);
        const isRent =
          definition.kind === 'rent' || definition.kind === 'renewal';
        const engineReservePerAcre = isRent
          ? engineReserveCentsPerAcre({
              purchasePriceCentsPerAcre: parcel.purchase_price_cents_per_acre,
              soilClass: parcel.soil_class,
              acres: parcel.acres,
              openingBidCents: definition.opening_bid_cents,
              commodityCycleIndex: cycle,
            })
          : undefined;
        const reserveCents = isRent
          ? rentAuctionReserveCentsPerAcre({
              engineReserveCentsPerAcre: engineReservePerAcre,
              catalogRentCentsPerAcre:
                definition.rent_cents_per_acre ?? undefined,
              purchasePriceCentsPerAcre: parcel.purchase_price_cents_per_acre,
            })
          : (definition.reserve_price_cents ?? definition.opening_bid_cents);
        // The engine quote is always the soil/cycle reserve, matching
        // get_land_auctions; a sale lot's reserve is the catalog land value,
        // so no rent-cap-rate quote is advertised as if it gated the sale.
        const engineQuoteCentsPerAcre = engineReservePerAcre;
        const reserveCentsPerAcre = isRent
          ? reserveCents
          : Math.round(reserveCents / Math.max(1, parcel.acres));
        const gateReserveSource = isRent
          ? 'engine_soil_cycle'
          : 'catalog_reserve';
        const belowReserveCode = isRent
          ? 'BID_BELOW_ENGINE_RESERVE'
          : 'BID_BELOW_CATALOG_RESERVE';
        const belowReserveReason = isRent
          ? 'caller bid is below the engine-quoted reserve'
          : 'caller bid is below the catalog land-value reserve';
        const saleBookCapCents = isRent
          ? undefined
          : parcelSaleQuoteCents({
              purchasePriceCentsPerAcre: parcel.purchase_price_cents_per_acre,
              acres: parcel.acres,
            });
        const ignoredArgs = [
          'priceCents',
          'purchasePriceCents',
          'salePriceCents',
        ].filter((key) => input[key] !== undefined);
        const perAcreBidCents = numberArg(input, 'bidCentsPerAcre', Number.NaN);
        const rawBidCents = numberArg(
          input,
          'bidCents',
          Number.isFinite(perAcreBidCents)
            ? isRent
              ? perAcreBidCents
              : perAcreBidCents * parcel.acres
            : numberArg(input, 'bid', reserveCents),
        );
        const bidUnit = isRent ? 'cents_per_acre' : 'total_cents';
        // F52R-4: a fractional bid is rejected rather than silently rounded —
        // the caller's number must match the whole-cent clearing bid it paid.
        if (
          !Number.isFinite(rawBidCents) ||
          !Number.isSafeInteger(rawBidCents) ||
          rawBidCents <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              bidCents: rawBidCents,
              bidUnit,
              reason: 'bid must be a positive whole-cents integer',
              ignoredArgs,
            },
          };
        }
        const bidCents = rawBidCents;
        // Below-reserve is checked first: the reserve is the auction gate, so
        // a too-low rent bid must report AUCTION_BELOW_RESERVE rather than the
        // cash-rent band's VALIDATION_ERROR.
        if (bidCents < reserveCents) {
          return {
            state,
            code: 'AUCTION_BELOW_RESERVE',
            data: {
              auctionId,
              commodityCycleIndex: cycle,
              bidCents,
              bidUnit,
              reserveCents,
              reserveCentsPerAcre,
              gateReserveSource,
              engineQuoteCentsPerAcre,
              rejectionCode: belowReserveCode,
              reason: belowReserveReason,
              suggestedBidCents: reserveCents,
              ignoredArgs,
            },
          };
        }
        // The published cash-rent band now caps overbids only; the soil/cycle
        // reserve may legitimately sit below the negotiated band floor.
        if (isRent && bidCents > LEASE_RENT_PER_ACRE_BAND_CENTS.max) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              bidCents,
              bidUnit,
              reason: 'rent bid exceeds the published cash-rent band',
              allowed: LEASE_RENT_PER_ACRE_BAND_CENTS,
              enablingTool: 'create_lease',
              ignoredArgs,
            },
          };
        }
        const neighbourBids = (state.neighbours ?? []).map((neighbour) => ({
          id: neighbour.id,
          standing: neighbour.standing,
          distanceKm: neighbour.distanceKm,
          kind: neighbour.kind,
        }));
        const acresForBid = Math.max(1, parcel.acres);
        // `settleLeaseAuction` is a per-acre model. A sale lot is bid as one
        // total price, so the total is rebased onto the per-acre scale for the
        // comparison and the clearing numbers are converted back once, which
        // keeps the gate and the displayed totals in the same unit.
        const engineBidCentsPerAcre = isRent
          ? bidCents
          : Math.floor(bidCents / acresForBid);
        const engineCapCentsPerAcre =
          isRent ||
          saleBookCapCents === undefined ||
          !Number.isFinite(saleBookCapCents)
            ? undefined
            : Math.floor(saleBookCapCents / acresForBid);
        const auction = settleLeaseAuction({
          reserveCentsPerAcre,
          commodityCycleIndex: cycle,
          agentBidCentsPerAcre: engineBidCentsPerAcre,
          neighbours: neighbourBids,
          neighbourBidIncrementPct: definition.neighbour_bid_increment_pct,
          ...(engineCapCentsPerAcre === undefined
            ? {}
            : { neighbourBidCapCents: engineCapCentsPerAcre }),
        });
        const lotUnitCents = (perAcreCents: number | null): number | null =>
          perAcreCents === null
            ? null
            : isRent
              ? perAcreCents
              : Math.round(perAcreCents * acresForBid);
        // A dry-run preview must not leak the sealed clearing outcome: return
        // the preview flag instead of win/clearing fields.
        const dryRun = input['dry_run'] === true;
        const auctionOutcome = dryRun
          ? { previewOnly: true }
          : isRent
            ? auction
            : {
                won: auction.won,
                reason: auction.reason,
                reserveCents,
                agentBidCents: bidCents,
                clearingBidCents: lotUnitCents(auction.clearingBidCentsPerAcre),
                topNeighbourId: auction.topNeighbourId,
                topNeighbourBidCents: lotUnitCents(
                  auction.topNeighbourBidCentsPerAcre,
                ),
                bids: auction.bids.map((bid) => ({
                  neighbourId: bid.neighbourId,
                  bidCents: lotUnitCents(bid.bidCentsPerAcre),
                })),
              };
        const lotBase = {
          id: definition.id,
          parcelId: parcel.id,
          kind: definition.kind,
          acres: parcel.acres,
          openingBidCents: definition.opening_bid_cents,
          currentBidCents: lotUnitCents(auction.clearingBidCentsPerAcre),
          currentBidder: auction.won
            ? 'farmer'
            : (auction.topNeighbourId ?? 'none'),
          ...(isRent
            ? { reservePriceCents: reserveCents }
            : definition.reserve_price_cents === null
              ? {}
              : { reservePriceCents: definition.reserve_price_cents }),
          ...(definition.rent_cents_per_acre === null
            ? {}
            : { rentCentsPerAcre: definition.rent_cents_per_acre }),
          opensYearIndex: 0,
          opensDay: definition.opens_day,
          closesYearIndex: 0,
          closesDay: definition.closes_day,
        };
        if (!auction.won) {
          return {
            state,
            code: `AUCTION_${auction.reason}`,
            data: {
              auctionId,
              commodityCycleIndex: cycle,
              bidCents,
              bidUnit,
              reserveCents: reserveCents,
              gateReserveSource,
              engineQuoteCentsPerAcre,
              rejectionCode:
                auction.reason === 'BELOW_RESERVE'
                  ? belowReserveCode
                  : 'BID_OUTBID_BY_NEIGHBOUR',
              suggestedBidCents:
                auction.reason === 'BELOW_RESERVE'
                  ? reserveCents
                  : Math.max(
                      reserveCents,
                      lotUnitCents(auction.topNeighbourBidCentsPerAcre) ??
                        reserveCents,
                    ),
              ignoredArgs,
              ...auctionOutcome,
              reserveCentsPerAcre,
            },
          };
        }

        const fieldId = nextFieldId(state);
        const field = fieldForParcel({
          state,
          parcelId: parcel.id,
          acres: parcel.acres,
          soilClass: parcel.soil_class,
          parcelFeatures: parcel.features,
          ...(parcel.soil_texture === undefined
            ? {}
            : { soilTexture: parcel.soil_texture }),
          fieldId,
        });
        if (isRent) {
          const agreements = state.leases?.agreements ?? [];
          const leaseId = nextLeaseSequenceId(agreements, 'LEASE');
          const conflict = leaseIdentityConflict(agreements, {
            leaseId,
            parcelId: parcel.id,
            yearIndex: state.clock.yearIndex,
          });
          if (conflict !== null) {
            return {
              state,
              code: conflict.code,
              data: {
                auctionId,
                leaseId,
                parcelId: parcel.id,
                detail: conflict.detail,
              },
            };
          }
          // A window that closes before the spring planting deadline is a
          // pre-season award for the current crop year; a late-season window
          // sells the following crop year instead.
          const termStartYearIndex =
            definition.closes_day < SPRING_PLANTING_OPENS_DAY
              ? state.clock.yearIndex
              : state.clock.yearIndex + 1;
          const lease = createLeaseAgreement({
            leaseId,
            acres: parcel.acres,
            annualRentCentsPerAcre: bidCents,
            structure: 'fixed',
            parcelId: parcel.id,
            landlordId: NAMED_LANDLORD_ID,
            source: 'auction',
            commodityCycleIndex: cycle,
            termStartYearIndex,
            noticeYearIndex: termStartYearIndex,
            renewalYearIndex: termStartYearIndex,
            createdDay: 1,
          });
          // Both windows settle after their term's day-1 installment day, so
          // the first installment is booked at settlement under the same once
          // key `leaseRentNight` uses and the next day 1 cannot charge it a
          // second time.
          const firstInstallmentCents = lease.installments[0] ?? 0;
          const installmentOnceKey = `settlement:lease-rent:${lease.leaseId}:${termStartYearIndex}:1`;
          const cashPortionCents = Math.min(
            Math.max(0, firstInstallmentCents),
            Math.max(0, state.finance.cashCents),
          );
          const payablePortionCents = firstInstallmentCents - cashPortionCents;
          const installmentLedger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Lease auction first installment ${lease.leaseId}`,
            [
              {
                accountId: 'rent',
                direction: 'debit',
                amountCents: firstInstallmentCents,
              },
              ...(cashPortionCents > 0
                ? [
                    {
                      accountId: 'cash',
                      direction: 'credit' as const,
                      amountCents: cashPortionCents,
                    },
                  ]
                : []),
              ...(payablePortionCents > 0
                ? [
                    {
                      accountId: 'accounts_payable',
                      direction: 'credit' as const,
                      amountCents: payablePortionCents,
                    },
                  ]
                : []),
            ],
            installmentOnceKey,
          );
          const installmentMarker = `lease_auction_installment:${lease.leaseId}:${termStartYearIndex}`;
          const installmentApplications =
            state.programsState?.applications ?? [];
          const settledState: FarmState = {
            ...state,
            ledger: installmentLedger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(installmentLedger, 'cash'),
            },
            programsState: {
              applications: installmentApplications.includes(installmentMarker)
                ? installmentApplications
                : [...installmentApplications, installmentMarker],
              funds: state.programsState?.funds ?? {},
            },
          };
          // Signing a new lease improves the landlord's standing of the farm,
          // so a later rent renegotiation or renewal reads a warmer record.
          const standingState = adjustReputation(
            settledState,
            NAMED_LANDLORD_ID,
            2,
            'land auction lease signed',
          );
          return {
            state: {
              ...standingState,
              leases: {
                agreements: [...(state.leases?.agreements ?? []), lease],
              },
              land: {
                parcels: [
                  ...state.land.parcels,
                  {
                    parcelId: parcel.id,
                    acres: parcel.acres,
                    soilClass: parcel.soil_class,
                    tenure: 'leased' as const,
                    annualRentCents: lease.annualRentCents,
                  },
                ],
              },
              fields: [...state.fields, field],
              landAuctions: {
                ...(state.landAuctions ?? {}),
                lots: [
                  ...(state.landAuctions?.lots ?? []),
                  { ...lotBase, status: 'won' as const },
                ],
                renegotiations: state.landAuctions?.renegotiations ?? [],
                lastAuctionYearIndex: state.clock.yearIndex,
                lastAuctionDay: state.clock.day,
              },
            },
            code: 'OK',
            data: {
              auctionId,
              parcelId: parcel.id,
              kind: definition.kind,
              leaseId: lease.leaseId,
              fieldId,
              acres: parcel.acres,
              annualRentCents: lease.annualRentCents,
              annualRentCentsPerAcre: bidCents,
              firstInstallmentCents,
              cashPortionCents,
              payablePortionCents,
              installmentOnceKey,
              installmentDays: [...LEASE_INSTALLMENT_DAYS],
              bidCents,
              bidUnit,
              commodityCycleIndex: cycle,
              reserveCents,
              gateReserveSource,
              engineQuoteCentsPerAcre,
              bidSource: 'first_price_sealed_bid',
              ignoredArgs,
              ...auctionOutcome,
              reserveCentsPerAcre,
            },
          };
        }

        const priceCents = Math.round(bidCents);
        const closingCostsCents = parcelClosingCostsCents(priceCents);
        const totalCents = priceCents + closingCostsCents;
        if (state.finance.cashCents < totalCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: totalCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const catalogMarketValueCents = parcelSaleQuoteCents({
          purchasePriceCentsPerAcre: parcel.purchase_price_cents_per_acre,
          acres: parcel.acres,
        });
        // The catalog quote is an upper bound on the NAV mark: a won lot
        // books at most the cash paid (bid plus closing costs), so a
        // discounted reserve cannot mint instant NAV.
        const marketValueCents =
          Number.isSafeInteger(catalogMarketValueCents) &&
          catalogMarketValueCents > 0
            ? Math.min(catalogMarketValueCents, totalCents)
            : totalCents;
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Land auction ${definition.id}`,
          [
            {
              accountId: 'land',
              direction: 'debit',
              amountCents: totalCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: totalCents },
          ],
        );
        // The auction price is the real acquisition cost: record it as the
        // parcel's tax basis so a later sale computes gain/loss against what
        // was actually paid (bid plus closing), not the catalog list price.
        const withBasis = recordLandAcquisitionPrice(
          recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents),
          parcel.id,
          priceCents,
        );
        return {
          state: {
            ...withBasis,
            ledger,
            finance: {
              ...withBasis.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            land: {
              parcels: [
                ...state.land.parcels,
                {
                  parcelId: parcel.id,
                  acres: parcel.acres,
                  soilClass: parcel.soil_class,
                  tenure: 'owned' as const,
                  annualRentCents: null,
                  marketValueCents,
                },
              ],
            },
            fields: [...state.fields, field],
            landAuctions: {
              ...(state.landAuctions ?? {}),
              lots: [
                ...(state.landAuctions?.lots ?? []),
                { ...lotBase, status: 'won' as const },
              ],
              renegotiations: state.landAuctions?.renegotiations ?? [],
              lastAuctionYearIndex: state.clock.yearIndex,
              lastAuctionDay: state.clock.day,
            },
          },
          code: 'OK',
          data: {
            auctionId,
            parcelId: parcel.id,
            kind: definition.kind,
            fieldId,
            acres: parcel.acres,
            priceCents,
            closingCostsCents,
            totalCents,
            marketValueCents,
            bidCents,
            bidUnit,
            commodityCycleIndex: cycle,
            reserveCents,
            gateReserveSource,
            engineQuoteCentsPerAcre,
            bidSource: 'first_price_sealed_bid',
            cashAfterCents: accountBalanceCents(ledger, 'cash'),
            maxBidCents: Math.floor(
              state.finance.cashCents / (1 + PARCEL_CLOSING_COST_PCT / 100),
            ),
            ignoredArgs,
            ...auctionOutcome,
            reserveCentsPerAcre,
          },
        };
      },
    },
  },
  {
    order: 108,
    tool: {
      name: 'request_rent_renegotiation',
      domain: 'leases',
      action: 'request_rent_renegotiation',
      phase: 'M/A/E',
      description:
        'Request a lease rent renegotiation against the commodity cycle and landlord standing. Records a pending request with a decision deadline; decide_rent_renegotiation applies accepted terms to both installments and the parcel rent.',
      invoke: (state, args) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'lease repricing is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const leaseId = stringArgAny(input, 'leaseId', 'lease_id');
        const agreement = (state.leases?.agreements ?? []).find(
          (candidate) => candidate.leaseId === leaseId,
        );
        if (agreement === undefined) {
          return { state, code: 'UNKNOWN_LEASE', data: { leaseId } };
        }
        if (agreement.terminated) {
          return { state, code: 'LEASE_TERMINATED', data: { leaseId } };
        }
        const existingRequest = existingRenegotiationForLeaseYear(
          state.landAuctions?.renegotiations,
          leaseId,
          state.clock.yearIndex,
        );
        if (existingRequest !== undefined) {
          return {
            state,
            code: 'ALREADY_RENEGOTIATED_THIS_YEAR',
            data: {
              leaseId,
              yearIndex: state.clock.yearIndex,
              requestId: existingRequest.id,
              status: existingRequest.status,
              enablingTool: 'decide_rent_renegotiation',
            },
          };
        }
        // Caller-proposed rents are echoed as ignored: the landlord's quoted
        // rent is engine-priced from the lease's base rent, the commodity
        // cycle and persisted landlord standing. Accepting a caller-shaped
        // number let an agent ratchet its own rent down.
        const ignoredArgs = [
          'proposedRentCents',
          'proposedRentCentsPerAcre',
          'requestedAnnualRentCents',
          'requestedAnnualRentCentsPerAcre',
        ].filter((key) => input[key] !== undefined);
        const standingKey = landlordReputationKey(state, leaseId);
        const landlordScore =
          state.reputation?.counterparties?.[standingKey]?.score ?? 50;
        const cycle = commodityCycleIndex(state.market);
        const offer = renegotiateLeaseRent({
          currentAnnualRentCents:
            agreement.baseAnnualRentCents ?? agreement.annualRentCents,
          acres: agreement.acres,
          commodityCycleIndex: cycle,
          landlordScore,
        });
        // The request stays pending: the landlord's answer arrives through
        // `decide_rent_renegotiation` before the published deadline, or the
        // Night expiry sweep closes it. No rent or standing moves yet.
        const deadline = rentRenegotiationDeadline(
          state.clock.yearIndex,
          state.clock.day,
        );
        const request: RentRenegotiationState = {
          id: uniqueId(
            `RENEG-${state.clock.yearIndex}-${state.clock.day}`,
            state.landAuctions?.renegotiations ?? [],
          ),
          leaseId,
          requestedYearIndex: state.clock.yearIndex,
          requestedDay: state.clock.day,
          currentRentCents: agreement.annualRentCents,
          proposedRentCents: offer.fairAnnualRentCents,
          status: 'pending',
          decisionDueYearIndex: deadline.yearIndex,
          decisionDueDay: deadline.day,
        };
        return {
          state: {
            ...state,
            landAuctions: {
              ...(state.landAuctions ?? {}),
              renegotiations: [
                ...(state.landAuctions?.renegotiations ?? []),
                request,
              ],
            },
          },
          code: 'OK',
          data: {
            leaseId,
            commodityCycleIndex: cycle,
            landlordScore,
            request,
            ignoredArgs,
            enablingTool: 'decide_rent_renegotiation',
            quotedOffer: offer,
          },
        };
      },
    },
  },
  {
    order: 108.5,
    tool: {
      name: 'decide_rent_renegotiation',
      domain: 'leases',
      action: 'decide_rent_renegotiation',
      phase: 'M/A/E',
      description:
        'Accept or refuse a pending rent-renegotiation request before its decision deadline. Acceptance applies the engine-priced rent to both installments and the parcel; refusal leaves rent unchanged. Expired or already-decided requests are rejected.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          requestId: { type: 'string' },
          request_id: { type: 'string' },
          id: { type: 'string' },
          decision: { type: 'string', enum: ['accept', 'refuse'] },
          answer: { type: 'string', enum: ['accept', 'refuse'] },
          managerId: { type: 'string' },
          manager_id: { type: 'string' },
        },
        anyOf: [
          {
            required: ['requestId'],
            properties: { requestId: { type: 'string' } },
          },
          {
            required: ['request_id'],
            properties: { request_id: { type: 'string' } },
          },
          { required: ['id'], properties: { id: { type: 'string' } } },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'lease repricing is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const requestId = stringArgAny(input, 'requestId', 'request_id', 'id');
        const decisionArg = stringArgAny(input, 'decision', 'answer');
        const decision =
          decisionArg === 'accept'
            ? 'accept'
            : decisionArg === 'refuse'
              ? 'refuse'
              : undefined;
        if (requestId.length === 0 || decision === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { requestId, decision, allowed: ['accept', 'refuse'] },
          };
        }
        const result = decideRentRenegotiationForState({
          state,
          requestId,
          decision,
        });
        const decidedState =
          result.code === 'OK' && result.status !== undefined
            ? {
                ...result.state,
                notices: [
                  ...result.state.notices,
                  {
                    id: `NOTICE-RENEGOTIATION-${result.status.toUpperCase()}-${requestId}`,
                    day: state.clock.day,
                    yearIndex: state.clock.yearIndex,
                    phase: state.clock.phase,
                    code:
                      result.status === 'accepted'
                        ? 'RENT_RENEGOTIATION_ACCEPTED'
                        : 'RENT_RENEGOTIATION_REFUSED',
                    message: `Rent renegotiation ${requestId} ${result.status}`,
                  },
                ],
              }
            : result.state;
        return {
          state: decidedState,
          code: result.code,
          data: {
            requestId,
            ...(result.status === undefined ? {} : { status: result.status }),
            ...(result.request === undefined
              ? {}
              : { request: result.request }),
            ...(result.offer === undefined ? {} : { offer: result.offer }),
            ...(result.code === 'OK'
              ? {}
              : { enablingTool: 'decide_rent_renegotiation' }),
          },
        };
      },
    },
  },
];
