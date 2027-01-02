/** Machinery auction tools: listings, seeded settlement, reserves and relists . */
import { applyEffects } from '../../engine/effects.ts';
import { sellMachine } from '../../engine/equipment-acquisition.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  auctionMeetsReserve,
  herdsReferencingMachine,
  type MachineryAuctionQuote,
  machineBookValueCents,
  machineDelivered,
  machineryAuctionQuoteFor,
} from '../../engine/machinery.ts';
import { equipmentDealerQuote } from '../../engine/quote.ts';
import { boundMachineIds } from '../../engine/scheduler/work-orders.ts';
import { FOUNDATION_BOUNDS } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

export { type MachineryAuctionQuote, machineryAuctionQuoteFor };

// @lat: [[tool-catalog#Tool catalog#Machinery and labor#Machinery, repair, and auctions]]
// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]

/** Caller-supplied price keys the dealer quote echoes back as ignored. */
const AUCTION_IGNORED_PRICE_PROPERTIES = {
  priceCents: { type: 'number' },
  price_cents: { type: 'number' },
  price: { type: 'number' },
  rateBps: { type: 'number' },
  rate_bps: { type: 'number' },
  rate: { type: 'number' },
  newPriceCents: { type: 'number' },
  usedPriceCents: { type: 'number' },
  relistFeeCents: { type: 'number' },
  repairQuoteCents: { type: 'number' },
} as const;

/** Closed listing schema shared by the auction tools. */
const AUCTION_LISTING_ID_PROPERTIES = {
  listingId: { type: 'string' },
  listing_id: { type: 'string' },
  id: { type: 'string' },
} as const;

/** Closed reserve schema shared by list and relist. */
const AUCTION_RESERVE_PROPERTIES = {
  reservePriceCents: { type: 'number' },
  reserve_price_cents: { type: 'number' },
} as const;

/**
 * Refusal when an ordered machine is not on the farm yet. Purpose: an
 * undelivered order belongs to the signed purchase until delivery, not to the
 * auction ring; mirror the direct-sale gate so listing/settling/relisting all
 * refuse with the same code and the enabling cancel route.
 */
function undeliveredMachineRefusal(
  machine: FarmState['machinery']['machines'][number],
  listingId?: string,
): { code: 'MACHINE_NOT_DELIVERED'; data: Record<string, unknown> } {
  return {
    code: 'MACHINE_NOT_DELIVERED',
    data: {
      ...(listingId === undefined ? {} : { listingId }),
      machineId: machine.machineId,
      availableDay: machine.availableDay ?? null,
      availableYearIndex: machine.availableYearIndex ?? null,
      reason:
        'machine has not been delivered yet; cancel the order instead of auctioning it',
      enablingTool: 'cancel_machine_order',
    },
  };
}

/** Shared auction tool entries constant used across machinery auction calculations. */
export const auctionToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 45.5,
    tool: {
      name: 'list_machine_auction',
      domain: 'machinery',
      action: 'list_auction',
      phase: 'M/A/E',
      description:
        'List a machine at auction with an optional reserve in cents. The hammer price is book × condition × hours × age × market-day noise (machinery.auction stream); the reserve is compared against that gross hammer, not the net after the 3% commission and transport. A reserve above the hammer fails as not_sold and posts the flat 7,500¢ failed-sale fee once; relisting does not charge it again.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          machineId: { type: 'string' },
          machine_id: { type: 'string' },
          ...AUCTION_RESERVE_PROPERTIES,
          ...AUCTION_IGNORED_PRICE_PROPERTIES,
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const dealerQuote = equipmentDealerQuote(state, context?.catalog, {
          ...input,
          seed: context?.seed ?? 'farmbench',
        });
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const machine = state.machinery.machines.find(
          (item) => item.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        if (machine.leased === true) {
          return {
            state,
            code: 'LEASED_MACHINE',
            data: {
              machineId,
              reason:
                'leased kit cannot be auctioned; it is repossessed at lease expiry',
              enablingTool: 'get_machinery_status',
            },
          };
        }
        if (
          !machineDelivered(machine, state.clock.yearIndex, state.clock.day)
        ) {
          return { state, ...undeliveredMachineRefusal(machine) };
        }
        if (boundMachineIds(state.workOrders).includes(machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: { machineId, enablingTool: 'cancel_work_order' },
          };
        }
        const herdReferences = herdsReferencingMachine(
          state.livestock,
          machineId,
        );
        if (herdReferences.length > 0) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: {
              machineId,
              herdIds: [...new Set(herdReferences.map((ref) => ref.herdId))],
              roles: [...new Set(herdReferences.map((ref) => ref.role))],
              reason:
                'a herd is bound to this machine; unbind it before auctioning',
              enablingTool: 'manage_dairy',
            },
          };
        }
        const alreadyOpen = (state.machineAuctions ?? []).find(
          (listing) =>
            listing.machineId === machineId &&
            (listing.status === 'open' ||
              listing.status === 'relisted' ||
              listing.status === 'not_sold'),
        );
        const lienForListing = lienSaleGuard(
          state.programsState?.applications ?? [],
          machineId,
        );
        if (!lienForListing.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              machineId,
              reason: lienForListing.reason,
              enablingTool: 'release_lien',
            },
          };
        }
        if (alreadyOpen !== undefined) {
          return {
            state,
            code: 'ALREADY_LISTED',
            data: { machineId, listingId: alreadyOpen.id },
          };
        }
        // F49-03: the cap is a concurrency limit on live lots, not a lifetime
        // limit on auction actions. Terminal sold/withdrawn rows are evidence,
        // not slots; a failed or relisted lot still occupies one.
        const liveListings = (state.machineAuctions ?? []).filter(
          (listing) =>
            listing.status === 'open' ||
            listing.status === 'relisted' ||
            listing.status === 'not_sold',
        );
        if (liveListings.length >= FOUNDATION_BOUNDS.maxMachineAuctions) {
          return {
            state,
            code: 'AUCTION_LIMIT_EXCEEDED',
            data: {
              max: FOUNDATION_BOUNDS.maxMachineAuctions,
              liveListings: liveListings.length,
              terminalListings:
                (state.machineAuctions ?? []).length - liveListings.length,
              enablingTool: 'settle_machine_auction',
            },
          };
        }
        const reserveRaw =
          input['reservePriceCents'] ?? input['reserve_price_cents'];
        let reservePriceCents: number | undefined;
        if (reserveRaw !== undefined) {
          if (
            typeof reserveRaw !== 'number' ||
            !Number.isSafeInteger(reserveRaw) ||
            reserveRaw < 0
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'reservePriceCents' },
            };
          }
          reservePriceCents = reserveRaw;
        }
        const listing = {
          id: `MA-${machineId}-${state.clock.ticks}`,
          machineId,
          ...(reservePriceCents !== undefined ? { reservePriceCents } : {}),
          status: 'open' as const,
          listedYearIndex: state.clock.yearIndex,
          listedDay: state.clock.day,
        };
        return {
          state: {
            ...state,
            machineAuctions: [...(state.machineAuctions ?? []), listing],
          },
          code: 'OK',
          data: {
            listing,
            dealerMarketContext: { ...dealerQuote, relatedMachineId: null },
            reserveBasis: 'gross',
            ignoredArgs: dealerQuote.ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 45.6,
    tool: {
      name: 'settle_machine_auction',
      domain: 'machinery',
      action: 'settle_auction',
      phase: 'M/A/E',
      description:
        'Settle an open machinery auction listing: draws the hammer price, pays commission and transport on a sale, or records not_sold when the gross hammer fails the reserve. No guaranteed book value; a failed reserve posts the flat 7,500¢ failed-sale fee once at settlement.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...AUCTION_LISTING_ID_PROPERTIES,
          ...AUCTION_IGNORED_PRICE_PROPERTIES,
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const dealerQuote = equipmentDealerQuote(state, context?.catalog, {
          ...input,
          seed: context?.seed ?? 'farmbench',
        });
        const listingId = stringArgAny(input, 'listingId', 'listing_id', 'id');
        const index = (state.machineAuctions ?? []).findIndex(
          (item) => item.id === listingId,
        );
        const listing = (state.machineAuctions ?? [])[index];
        if (index < 0 || listing === undefined) {
          return { state, code: 'UNKNOWN_LISTING', data: { listingId } };
        }
        if (listing.status === 'sold' || listing.status === 'withdrawn') {
          return {
            state,
            code: 'AUCTION_CLOSED',
            data: { listingId, status: listing.status },
          };
        }
        if (listing.status === 'not_sold') {
          return {
            state,
            code: 'NEEDS_RELIST',
            data: {
              listingId,
              reason: 'reserve failed: relist before settling again',
            },
          };
        }
        const machine = state.machinery.machines.find(
          (item) => item.machineId === listing.machineId,
        );
        if (machine === undefined) {
          // The machine left the fleet through another outlet: close the
          // listing instead of leaving an unsettleable row in an auction slot.
          return {
            state: closeMachineAuctionListings(state, listing.machineId),
            code: 'UNKNOWN_MACHINE',
            data: { machineId: listing.machineId },
          };
        }
        if (
          !machineDelivered(machine, state.clock.yearIndex, state.clock.day)
        ) {
          return { state, ...undeliveredMachineRefusal(machine, listingId) };
        }
        if (boundMachineIds(state.workOrders).includes(listing.machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: {
              listingId,
              machineId: listing.machineId,
              enablingTool: 'cancel_work_order',
            },
          };
        }
        const herdReferences = herdsReferencingMachine(
          state.livestock,
          listing.machineId,
        );
        if (herdReferences.length > 0) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: {
              listingId,
              machineId: listing.machineId,
              herdIds: [...new Set(herdReferences.map((ref) => ref.herdId))],
              roles: [...new Set(herdReferences.map((ref) => ref.role))],
              reason:
                'a herd is bound to this machine; unbind it before auctioning',
              enablingTool: 'manage_dairy',
            },
          };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          machine.machineId,
        );
        if (!lien.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              listingId,
              machineId: machine.machineId,
              reason: lien.reason,
              enablingTool: 'release_lien',
            },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        // F49-02: one valuation authority for quote and settlement. The
        // persisted resale (NAV) mark caps the engine hammer; only the
        // published market-noise band can lift it above NAV.
        const quote = machineryAuctionQuoteFor(
          state,
          machine,
          seed,
          listing.relistCount ?? 0,
        );
        const { bookCents, grossCents, navMarkCents } = quote;
        const reserveMet = auctionMeetsReserve(
          grossCents,
          listing.reservePriceCents ?? null,
        );
        if (!reserveMet) {
          // The failed sale owns the flat fee: post it once per listing here,
          // stamp the listing, and let relisting stay free of charge.
          const feeOnceKey = `auction-failed-fee:${listingId}`;
          const feeAlreadyPaid =
            (listing.relistCostCents ?? 0) > 0 ||
            hasLedgerOnceKey(state.ledger, feeOnceKey);
          const failedSaleFeeCents = feeAlreadyPaid
            ? 0
            : (dealerQuote.relistFeeCents ?? AUCTION_RELIST_COST_CENTS);
          const charged =
            failedSaleFeeCents > 0
              ? (() => {
                  const ledger = postLedgerEntry(
                    state.ledger,
                    state.clock,
                    `Auction failed sale ${listingId}`,
                    [
                      {
                        accountId: 'contractor_expense',
                        direction: 'debit',
                        amountCents: failedSaleFeeCents,
                      },
                      {
                        accountId: 'cash',
                        direction: 'credit',
                        amountCents: failedSaleFeeCents,
                      },
                    ],
                    feeOnceKey,
                  );
                  return {
                    ...state,
                    ledger,
                    finance: {
                      ...state.finance,
                      cashCents: accountBalanceCents(ledger, 'cash'),
                    },
                  };
                })()
              : state;
          const relistCostCents =
            (listing.relistCostCents ?? 0) + failedSaleFeeCents;
          const unsoldNoticeId = `NOTICE-MACHINE-AUCTION-UNSOLD-${listingId}`;
          const unsoldNoticeAlreadyPresent = charged.notices.some(
            (notice) => notice.id === unsoldNoticeId,
          );
          const listings = [...(charged.machineAuctions ?? [])];
          listings[index] = {
            ...listing,
            status: 'not_sold',
            realisedPriceCents: grossCents,
            ...(relistCostCents > 0 ? { relistCostCents } : {}),
          };
          return {
            state: {
              ...charged,
              machineAuctions: listings,
              notices: unsoldNoticeAlreadyPresent
                ? charged.notices
                : [
                    ...charged.notices,
                    {
                      id: unsoldNoticeId,
                      day: state.clock.day,
                      yearIndex: state.clock.yearIndex,
                      phase: state.clock.phase,
                      code: 'MACHINE_AUCTION_UNSOLD',
                      message: `Auction ${listingId} passed its reserve; relist to try another sale day`,
                      enablingTool: 'relist_machine_auction',
                    },
                  ],
            },
            code: 'OK',
            data: {
              listingId,
              sold: false,
              machineId: machine.machineId,
              bookCents,
              navMarkCents,
              uncappedGrossCents: quote.uncappedGrossCents,
              cappedByAuthority: quote.cappedByAuthority,
              authorityCeilingCents: quote.authorityCeilingCents,
              wearPct: quote.wearPct,
              agingPct: quote.agingPct,
              grossCents,
              noisePct: quote.noisePct,
              reservePriceCents: listing.reservePriceCents ?? null,
              reserveBasis: 'gross',
              reserveMet: false,
              relistFeeCents: failedSaleFeeCents,
              relistCostCents,
              feeOnceKey,
              reason: 'reserve_not_met',
              enablingTool: 'relist_machine_auction',
              dealerMarketContext: { ...dealerQuote, relatedMachineId: null },
              ignoredArgs: dealerQuote.ignoredArgs,
            },
          };
        }
        // Hammer clears the reserve: settle net of commission + transport on
        // the capped, single-authority gross.
        const settlement = quote.settlement;
        const proceeds = settlement.netCents;
        const bookValue = machineBookValueCents(machine);
        const gainCents = Math.max(0, proceeds - bookValue);
        const lossCents = Math.max(0, bookValue - proceeds);
        const entries = [
          ...(proceeds > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: proceeds,
                },
              ]
            : []),
          ...(bookValue > 0
            ? [
                {
                  accountId: 'equipment',
                  direction: 'credit' as const,
                  amountCents: bookValue,
                },
              ]
            : []),
          ...(gainCents > 0
            ? [
                {
                  accountId: 'other_income',
                  direction: 'credit' as const,
                  amountCents: gainCents,
                },
              ]
            : []),
          ...(lossCents > 0
            ? [
                {
                  accountId: 'equipment_disposal_loss',
                  direction: 'debit' as const,
                  amountCents: lossCents,
                },
              ]
            : []),
        ];
        const posted =
          entries.length > 0
            ? applyEffects(state, [
                {
                  type: 'post',
                  memo: `Equipment sale ${machine.machineId}`,
                  entries,
                },
              ])
            : state;
        const soldState = sellMachine(posted, machine.machineId, proceeds, {
          cashAlreadyPosted: true,
        });
        const listings = [...(soldState.machineAuctions ?? [])];
        listings[index] = {
          ...listing,
          status: 'sold',
          realisedPriceCents: grossCents,
        };
        return {
          state: {
            ...soldState,
            machineAuctions: listings,
            notices: [
              ...soldState.notices,
              {
                id: `NOTICE-MACHINE-AUCTION-SOLD-${listingId}`,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'MACHINE_AUCTION_SOLD',
                message: `Auction ${listingId} sold for ${grossCents}c gross (${proceeds}c net)`,
              },
            ],
          },
          code: 'OK',
          data: {
            listingId,
            sold: true,
            machineId: machine.machineId,
            bookCents,
            navMarkCents,
            uncappedGrossCents: quote.uncappedGrossCents,
            cappedByAuthority: quote.cappedByAuthority,
            authorityCeilingCents: quote.authorityCeilingCents,
            wearPct: quote.wearPct,
            agingPct: quote.agingPct,
            grossCents: settlement.grossCents,
            noisePct: quote.noisePct,
            reserveMet,
            reserveBasis: 'gross',
            commissionCents: settlement.commissionCents,
            transportCents: settlement.transportCents,
            proceedsCents: proceeds,
            gainCents,
            lossCents,
            dealerMarketContext: { ...dealerQuote, relatedMachineId: null },
            ignoredArgs: dealerQuote.ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 45.7,
    tool: {
      name: 'relist_machine_auction',
      domain: 'machinery',
      action: 'relist_auction',
      phase: 'M/A/E',
      description:
        'Relist a not_sold machinery auction for another sale day. The flat failed-sale fee was already posted by settle_machine_auction when the reserve failed, so relisting never charges it again; an optional new reserve replaces the failed one. Each relist bumps the listing attempt counter so the next hammer draw is a fresh seed even on the same calendar day.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...AUCTION_LISTING_ID_PROPERTIES,
          ...AUCTION_RESERVE_PROPERTIES,
          ...AUCTION_IGNORED_PRICE_PROPERTIES,
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const dealerQuote = equipmentDealerQuote(state, context?.catalog, {
          ...input,
          seed: context?.seed ?? 'farmbench',
        });
        const listingId = stringArgAny(input, 'listingId', 'listing_id', 'id');
        const index = (state.machineAuctions ?? []).findIndex(
          (item) => item.id === listingId,
        );
        const listing = (state.machineAuctions ?? [])[index];
        if (index < 0 || listing === undefined) {
          return { state, code: 'UNKNOWN_LISTING', data: { listingId } };
        }
        if (listing.status !== 'not_sold') {
          return {
            state,
            code: 'AUCTION_STATE',
            data: {
              listingId,
              status: listing.status,
              reason: 'only a not_sold listing can be relisted',
            },
          };
        }
        const machine = state.machinery.machines.find(
          (item) => item.machineId === listing.machineId,
        );
        if (machine === undefined) {
          // A ghost listing buys nothing: close it before any listing update.
          return {
            state: closeMachineAuctionListings(state, listing.machineId),
            code: 'UNKNOWN_MACHINE',
            data: { listingId, machineId: listing.machineId },
          };
        }
        if (machine.leased === true) {
          return {
            state,
            code: 'LEASED_MACHINE',
            data: {
              listingId,
              machineId: listing.machineId,
              reason:
                'leased kit cannot be relisted; it is repossessed at lease expiry',
              enablingTool: 'get_machinery_status',
            },
          };
        }
        if (
          !machineDelivered(machine, state.clock.yearIndex, state.clock.day)
        ) {
          return { state, ...undeliveredMachineRefusal(machine, listingId) };
        }
        if (boundMachineIds(state.workOrders).includes(listing.machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: {
              listingId,
              machineId: listing.machineId,
              enablingTool: 'cancel_work_order',
            },
          };
        }
        const herdReferences = herdsReferencingMachine(
          state.livestock,
          listing.machineId,
        );
        if (herdReferences.length > 0) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: {
              listingId,
              machineId: listing.machineId,
              herdIds: [...new Set(herdReferences.map((ref) => ref.herdId))],
              roles: [...new Set(herdReferences.map((ref) => ref.role))],
              reason:
                'a herd is bound to this machine; unbind it before auctioning',
              enablingTool: 'manage_dairy',
            },
          };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          listing.machineId,
        );
        if (!lien.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              listingId,
              machineId: listing.machineId,
              reason: lien.reason,
              enablingTool: 'release_lien',
            },
          };
        }
        const reserveRaw =
          input['reservePriceCents'] ?? input['reserve_price_cents'];
        let reservePriceCents = listing.reservePriceCents;
        if (reserveRaw !== undefined) {
          if (
            typeof reserveRaw !== 'number' ||
            !Number.isSafeInteger(reserveRaw) ||
            reserveRaw < 0
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'reservePriceCents' },
            };
          }
          reservePriceCents = reserveRaw;
        }
        const relistCostCents = listing.relistCostCents ?? 0;
        const relistCount = (listing.relistCount ?? 0) + 1;
        const listings = [...(state.machineAuctions ?? [])];
        listings[index] = {
          ...listing,
          status: 'relisted',
          ...(reservePriceCents !== undefined ? { reservePriceCents } : {}),
          relistCostCents,
          relistCount,
        };
        return {
          state: { ...state, machineAuctions: listings },
          code: 'OK',
          data: {
            listingId,
            status: 'relisted',
            relistFeeCents: 0,
            relistCostCents,
            relistCount,
            reservePriceCents: reservePriceCents ?? null,
            dealerMarketContext: { ...dealerQuote, relatedMachineId: null },
            ignoredArgs: dealerQuote.ignoredArgs,
          },
        };
      },
    },
  },
];

/**
 * Closes every non-terminal auction listing for a machine that left the fleet.
 * Purpose: a direct sale or a ghost settlement must not leave an unsettleable
 * listing occupying one of the bounded auction slots. Owner: machinery
 * auction. Sync: `sell_machine` and the settle/relist unknown-machine paths
 * share this one write so listing state cannot diverge by outlet.
 */
export function closeMachineAuctionListings(
  state: FarmState,
  machineId: string,
): FarmState {
  const listings = state.machineAuctions ?? [];
  let changed = false;
  const closed = listings.map((listing) => {
    if (
      listing.machineId !== machineId ||
      (listing.status !== 'open' &&
        listing.status !== 'relisted' &&
        listing.status !== 'not_sold')
    ) {
      return listing;
    }
    changed = true;
    return { ...listing, status: 'withdrawn' as const };
  });
  return changed ? { ...state, machineAuctions: closed } : state;
}
