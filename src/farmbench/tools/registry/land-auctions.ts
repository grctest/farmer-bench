/** Land auctions, neighbour bidding and rent renegotiation. */
import { nextFieldId } from '../../core/ids.ts';
import { uniform } from '../../core/rng.ts';
import {
  commodityCycleIndex,
  createLeaseAgreement,
  decideRentRenegotiationForState,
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
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  PARCEL_CLOSING_COST_PCT,
  parcelClosingCostsCents,
  parcelSaleQuoteCents,
} from '../../engine/parcel-transfers.ts';
import { landlordReputationKey } from '../../engine/reputation.ts';
import { createSoil, type SoilTexture } from '../../engine/soil.ts';
import { initialStoneLoadForTexture } from '../../engine/soil-grading.ts';
import { buildFieldGridRef } from '../../engine/spatial/field-grid-ref.ts';
import type {
  FarmState,
  LandAuctionLotState,
  RentRenegotiationState,
} from '../../engine/state/types.ts';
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
}) {
  const sideM = Math.max(10, Math.round(Math.sqrt(input.acres * 4046.8564224)));
  const texture = input.soilTexture ?? soilTextureForClass(input.soilClass);
  return {
    id: input.fieldId,
    parcelId: input.parcelId,
    acres: input.acres,
    widthM: sideM,
    lengthM: sideM,
    soilClass: input.soilClass,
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
  };
}

/** Auction window code. */
function auctionWindowCode(
  state: FarmState,
  opensDay: number,
  closesDay: number,
): 'OK' | 'AUCTION_NOT_OPEN' | 'AUCTION_CLOSED' {
  if (state.clock.day < opensDay) return 'AUCTION_NOT_OPEN';
  if (state.clock.day > closesDay) return 'AUCTION_CLOSED';
  return 'OK';
}

/** Catalog lot status. */
function catalogLotStatus(
  state: FarmState,
  opensDay: number,
  closesDay: number,
): LandAuctionLotState['status'] {
  return auctionWindowCode(state, opensDay, closesDay) === 'OK'
    ? 'open'
    : 'closed';
}

/**
 * Bar for a rent auction. Purpose: the advertised reserve must be a bid the
 * gate accepts, so the engine cap-rate quote or published rent is bounded by
 * the same cash-rent band the bid path enforces. Owner: this tool domain.
 */
function rentAuctionReserveCentsPerAcre(input: {
  readonly engineReserveCentsPerAcre: number | undefined;
  readonly catalogRentCentsPerAcre: number | undefined;
  readonly purchasePriceCentsPerAcre: number | null;
}): number {
  const raw =
    input.purchasePriceCentsPerAcre === null
      ? (input.catalogRentCentsPerAcre ?? input.engineReserveCentsPerAcre ?? 0)
      : (input.engineReserveCentsPerAcre ?? 0);
  return Math.min(
    LEASE_RENT_PER_ACRE_BAND_CENTS.max,
    Math.max(LEASE_RENT_PER_ACRE_BAND_CENTS.min, Math.round(raw)),
  );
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
        const catalogLots = (context?.catalog?.landAuctions.auctions ?? []).map(
          (auction) => {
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
              opensYearIndex: state.clock.yearIndex,
              opensDay: auction.opens_day,
              closesYearIndex: state.clock.yearIndex,
              closesDay: auction.closes_day,
              status: catalogLotStatus(
                state,
                auction.opens_day,
                auction.closes_day,
              ),
            } satisfies LandAuctionLotState;
          },
        );
        const lots = catalogLots.map((lot) => {
          const definition = context?.catalog?.landAuctions.auctions.find(
            (candidate) => candidate.id === lot.id,
          );
          const parcel = context?.catalog?.parcels.parcels.find(
            (candidate) => candidate.id === lot.parcelId,
          );
          const engineQuote =
            definition !== undefined && parcel !== undefined
              ? engineReserveCentsPerAcre({
                  purchasePriceCentsPerAcre:
                    parcel.purchase_price_cents_per_acre,
                  soilClass: parcel.soil_class,
                  acres: parcel.acres,
                  openingBidCents: definition.opening_bid_cents,
                  commodityCycleIndex: commodityCycleIndex(state.market),
                })
              : undefined;
          const isRent = lot.kind === 'rent' || lot.kind === 'renewal';
          const catalogRentCentsPerAcre =
            definition?.rent_cents_per_acre ?? undefined;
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
                    (definition.reserve_price_cents ??
                      definition.opening_bid_cents) / Math.max(1, parcel.acres),
                  );
          const previewReserveCents =
            isRent || parcel === undefined
              ? reserveCentsPerAcre
              : (definition?.reserve_price_cents ??
                definition?.opening_bid_cents);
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
                });
          const topNeighbour = neighbourBids[0];
          const windowCode = auctionWindowCode(
            state,
            lot.opensDay,
            lot.closesDay,
          );
          const isOpen = lot.status === 'open' && windowCode === 'OK';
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
                      }),
                }),
            ...(engineQuote === undefined
              ? {}
              : { engineReserveCentsPerAcre: engineQuote }),
            ...(reserveCentsPerAcre === undefined
              ? {}
              : { reserveCentsPerAcre }),
            ...(topNeighbour === undefined
              ? {}
              : {
                  topNeighbourId: topNeighbour.neighbourId,
                  topNeighbourBidCentsPerAcre:
                    isRent || parcel === undefined
                      ? topNeighbour.bidCentsPerAcre
                      : Math.round(
                          topNeighbour.bidCentsPerAcre /
                            Math.max(1, parcel.acres),
                        ),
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
            daysUntilOpen: Math.max(0, lot.opensDay - state.clock.day),
            daysUntilClose: isOpen
              ? Math.max(0, lot.closesDay - state.clock.day)
              : lot.closesDay - state.clock.day,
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
          definition.opens_day,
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
        const engineReservePerAcre = engineReserveCentsPerAcre({
          purchasePriceCentsPerAcre: parcel.purchase_price_cents_per_acre,
          soilClass: parcel.soil_class,
          acres: parcel.acres,
          openingBidCents: definition.opening_bid_cents,
          commodityCycleIndex: cycle,
        });
        const reserveCents = isRent
          ? rentAuctionReserveCentsPerAcre({
              engineReserveCentsPerAcre: engineReservePerAcre,
              catalogRentCentsPerAcre:
                definition.rent_cents_per_acre ?? undefined,
              purchasePriceCentsPerAcre: parcel.purchase_price_cents_per_acre,
            })
          : (definition.reserve_price_cents ?? definition.opening_bid_cents);
        // The engine quote is always the soil/cycle reserve, matching
        // get_land_auctions; the per-acre value of the actual gate is reported
        // separately so a sale lot's catalog reserve is not disguised as it.
        const engineQuoteCentsPerAcre = engineReservePerAcre;
        const reserveCentsPerAcre = isRent
          ? reserveCents
          : Math.round(reserveCents / Math.max(1, parcel.acres));
        const gateReserveSource = isRent
          ? 'engine_soil_cycle'
          : 'catalog_reserve';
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
              : Math.round(perAcreBidCents * parcel.acres)
            : numberArg(input, 'bid', reserveCents),
        );
        // F52R-4: round at the boundary and require a safe integer before any
        // state write. The clearing bid is persisted as whole cents; a raw
        // fractional bid otherwise escapes as a RangeError (HARNESS_ERROR) or
        // poisons the next Night's auction invariant.
        const bidCents = Number.isFinite(rawBidCents)
          ? Math.round(rawBidCents)
          : rawBidCents;
        const bidUnit = isRent ? 'cents_per_acre' : 'total_cents';
        if (!Number.isSafeInteger(bidCents) || bidCents <= 0) {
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
        if (
          isRent &&
          (bidCents < LEASE_RENT_PER_ACRE_BAND_CENTS.min ||
            bidCents > LEASE_RENT_PER_ACRE_BAND_CENTS.max)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              bidCents,
              bidUnit,
              reason: 'rent bid is outside the published cash-rent band',
              allowed: LEASE_RENT_PER_ACRE_BAND_CENTS,
              enablingTool: 'create_lease',
              ignoredArgs,
            },
          };
        }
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
              rejectionCode: 'BID_BELOW_ENGINE_RESERVE',
              reason: 'caller bid is below the engine-quoted reserve',
              suggestedBidCents: reserveCents,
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
        const auction = settleLeaseAuction({
          reserveCentsPerAcre: reserveCents,
          commodityCycleIndex: cycle,
          agentBidCentsPerAcre: bidCents,
          neighbours: neighbourBids,
          neighbourBidIncrementPct: definition.neighbour_bid_increment_pct,
        });
        // A dry-run preview must not leak the sealed clearing outcome: return
        // the preview flag instead of win/clearing fields.
        const dryRun = input['dry_run'] === true;
        const auctionOutcome = dryRun ? { previewOnly: true } : auction;
        const lotBase = {
          id: definition.id,
          parcelId: parcel.id,
          kind: definition.kind,
          acres: parcel.acres,
          openingBidCents: definition.opening_bid_cents,
          currentBidCents: auction.clearingBidCentsPerAcre,
          currentBidder: auction.won
            ? 'farmer'
            : (auction.topNeighbourId ?? 'none'),
          ...(definition.reserve_price_cents === null
            ? {}
            : { reservePriceCents: definition.reserve_price_cents }),
          ...(definition.rent_cents_per_acre === null
            ? {}
            : { rentCentsPerAcre: definition.rent_cents_per_acre }),
          opensYearIndex: state.clock.yearIndex,
          opensDay: definition.opens_day,
          closesYearIndex: state.clock.yearIndex,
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
                  ? 'BID_BELOW_ENGINE_RESERVE'
                  : 'BID_OUTBID_BY_NEIGHBOUR',
              suggestedBidCents:
                auction.reason === 'BELOW_RESERVE'
                  ? reserveCents
                  : Math.max(
                      reserveCents,
                      auction.topNeighbourBidCentsPerAcre ?? reserveCents,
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
          const lease = createLeaseAgreement({
            leaseId,
            acres: parcel.acres,
            annualRentCentsPerAcre: bidCents,
            structure: 'fixed',
            parcelId: parcel.id,
            source: 'auction',
            commodityCycleIndex: cycle,
          });
          // F52R-1: the auction window (day 250-265) is after both canonical
          // installment days, so without an at-settlement posting a won lease
          // never moves cash or NAV inside a 365-day run. Book the first
          // contracted installment now, once, with the unpaid share carried
          // as a payable. `leaseRentNight` keeps owning later installments.
          const firstInstallmentCents = lease.installments[0] ?? 0;
          const installmentOnceKey = `settlement:lease-auction-first:${lease.leaseId}:${state.clock.yearIndex}`;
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
          const installmentMarker = `lease_auction_installment:${lease.leaseId}:${state.clock.yearIndex}`;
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
          return {
            state: {
              ...settledState,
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
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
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
        const proposedTotal = numberArg(
          input,
          'proposedRentCents',
          numberArg(input, 'requestedAnnualRentCents', 0),
        );
        const proposedPerAcre = numberArg(
          input,
          'proposedRentCentsPerAcre',
          numberArg(input, 'requestedAnnualRentCentsPerAcre', 0),
        );
        const proposedRentCents =
          proposedPerAcre > 0
            ? Math.round(proposedPerAcre * agreement.acres)
            : proposedTotal > 0
              ? Math.round(proposedTotal)
              : undefined;
        const standingKey = landlordReputationKey(state, leaseId);
        const landlordScore =
          state.reputation?.counterparties?.[standingKey]?.score ?? 50;
        const cycle = commodityCycleIndex(state.market);
        const offer = renegotiateLeaseRent({
          currentAnnualRentCents: agreement.annualRentCents,
          acres: agreement.acres,
          commodityCycleIndex: cycle,
          landlordScore,
          ...(proposedRentCents === undefined
            ? {}
            : { requestedAnnualRentCents: proposedRentCents }),
        });
        // The request stays pending: the landlord's answer arrives through
        // `decide_rent_renegotiation` before the published deadline, or the
        // Night expiry sweep closes it. No rent or standing moves yet.
        const deadline = rentRenegotiationDeadline(
          state.clock.yearIndex,
          state.clock.day,
        );
        const request: RentRenegotiationState = {
          id: `RENEG-${state.clock.yearIndex}-${state.clock.day}-${(state.landAuctions?.renegotiations ?? []).length + 1}`,
          leaseId,
          requestedYearIndex: state.clock.yearIndex,
          requestedDay: state.clock.day,
          currentRentCents: agreement.annualRentCents,
          proposedRentCents: offer.requestedAnnualRentCents,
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
        const requestId = stringArgAny(input, 'requestId', 'id');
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
