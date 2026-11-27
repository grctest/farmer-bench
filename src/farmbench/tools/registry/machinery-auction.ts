/** Machinery auction tools: listings, seeded settlement, reserves and relists . */
import { applyEffects } from '../../engine/effects.ts';
import { accountBalanceCents } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  auctionHammerWithReserve,
  auctionRealisedGrossCents,
  auctionSettlement,
  fullConditionValueCents,
  machineBookValueCents,
} from '../../engine/machinery.ts';
import { boundMachineIds } from '../../engine/scheduler/work-orders.ts';
import { FOUNDATION_BOUNDS } from '../../engine/state/foundation-seams.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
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
        'List a machine at auction with an optional reserve in cents. Settle via settle_machine_auction: the hammer price is book × condition × hours × age × market-day noise (machinery.auction stream), net of the 3% commission and transport. A reserve above the hammer fails as not_sold and posts the flat 7,500¢ failed-sale fee; relisting via relist_machine_auction costs nothing extra.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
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
            data: { machineId, reason: 'leased kit cannot be auctioned' },
          };
        }
        if (boundMachineIds(state.workOrders).includes(machineId)) {
          return { state, code: 'MACHINE_IN_USE', data: { machineId } };
        }
        const alreadyOpen = (state.machineAuctions ?? []).find(
          (listing) =>
            listing.machineId === machineId &&
            (listing.status === 'open' || listing.status === 'relisted'),
        );
        if (alreadyOpen !== undefined) {
          return {
            state,
            code: 'ALREADY_LISTED',
            data: { machineId, listingId: alreadyOpen.id },
          };
        }
        if (
          (state.machineAuctions ?? []).length >=
          FOUNDATION_BOUNDS.maxMachineAuctions
        ) {
          return {
            state,
            code: 'AUCTION_LIMIT_EXCEEDED',
            data: { max: FOUNDATION_BOUNDS.maxMachineAuctions },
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
          data: { listing },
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
        'Settle an open machinery auction listing: draws the hammer price, pays commission and transport on a sale, or records not_sold when the reserve fails and posts the flat 7,500¢ failed-sale fee. No guaranteed book value; relisting is free.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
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
          return {
            state,
            code: 'UNKNOWN_MACHINE',
            data: { machineId: listing.machineId },
          };
        }
        if (boundMachineIds(state.workOrders).includes(listing.machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: { listingId, machineId: listing.machineId },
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
        // Stable full-condition basis: the engine hammer applies condition
        // exactly once (the old fallback re-applied it to already-scaled
        // opening-fleet resale). The engine reserve gates settlement.
        const bookCents = fullConditionValueCents(machine);
        const realised = auctionRealisedGrossCents({
          bookCents,
          condition: machine.condition,
          engineHours: machine.engineHours,
          seed,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          machineId: machine.machineId,
          ...(machine.acquisitionYearIndex === undefined ||
          machine.acquisitionDay === undefined
            ? {}
            : {
                acquisitionYearIndex: machine.acquisitionYearIndex,
                acquisitionDay: machine.acquisitionDay,
              }),
        });
        const hammer = auctionHammerWithReserve({
          bookCents,
          condition: machine.condition,
          engineHours: machine.engineHours,
          seed,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          machineId: machine.machineId,
          ...(machine.acquisitionYearIndex === undefined ||
          machine.acquisitionDay === undefined
            ? {}
            : {
                acquisitionYearIndex: machine.acquisitionYearIndex,
                acquisitionDay: machine.acquisitionDay,
              }),
          reservePriceCents: listing.reservePriceCents ?? null,
        });
        if (!hammer.reserveMet) {
          // The flat fee pays for a failed sale, not for the next attempt:
          // post it once here so relisting itself is free.
          if (AUCTION_RELIST_COST_CENTS > state.finance.cashCents) {
            return {
              state,
              code: 'INSUFFICIENT_CASH',
              data: { costCents: AUCTION_RELIST_COST_CENTS },
            };
          }
          const failed = applyEffects(state, [
            {
              type: 'post',
              memo: `Auction not sold ${listingId}`,
              entries: [
                {
                  accountId: 'contractor_expense',
                  direction: 'debit',
                  amountCents: AUCTION_RELIST_COST_CENTS,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: AUCTION_RELIST_COST_CENTS,
                },
              ],
            },
          ]);
          const listings = [...(failed.machineAuctions ?? [])];
          listings[index] = {
            ...listing,
            status: 'not_sold',
            realisedPriceCents: realised.grossCents,
            relistCostCents:
              (listing.relistCostCents ?? 0) + AUCTION_RELIST_COST_CENTS,
          };
          return {
            state: { ...failed, machineAuctions: listings },
            code: 'OK',
            data: {
              listingId,
              sold: false,
              machineId: machine.machineId,
              bookCents,
              grossCents: realised.grossCents,
              noisePct: realised.noisePct,
              reservePriceCents: listing.reservePriceCents ?? null,
              reserveMet: false,
              relistFeeCents: AUCTION_RELIST_COST_CENTS,
              relistCostCents:
                (listing.relistCostCents ?? 0) + AUCTION_RELIST_COST_CENTS,
              reason: 'reserve_not_met',
            },
          };
        }
        // Hammer clears the reserve: settle net of commission + transport.
        const settlement = auctionSettlement(realised.grossCents);
        const proceeds = settlement.netCents;
        const bookValue = machineBookValueCents(
          machine,
          accountBalanceCents(state.ledger, 'equipment'),
        );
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
                  memo: `Auction sale ${machine.equipmentId ?? machine.machineId}`,
                  entries,
                },
              ])
            : state;
        const listings = [...(posted.machineAuctions ?? [])];
        listings[index] = {
          ...listing,
          status: 'sold',
          realisedPriceCents: realised.grossCents,
        };
        return {
          state: {
            ...posted,
            machinery: {
              machines: posted.machinery.machines.filter(
                (item) => item.machineId !== machine.machineId,
              ),
            },
            machineAuctions: listings,
          },
          code: 'OK',
          data: {
            listingId,
            sold: true,
            machineId: machine.machineId,
            bookCents,
            grossCents: settlement.grossCents,
            noisePct: realised.noisePct,
            reserveMet: hammer.reserveMet,
            commissionCents: settlement.commissionCents,
            transportCents: settlement.transportCents,
            proceedsCents: proceeds,
            gainCents,
            lossCents,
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
        'Relist a not_sold machinery auction for another sale day. The published 7,500¢ fee was already posted by settle_machine_auction when the sale failed, so relisting posts no additional cash; an optional new reserve replaces the failed one. A successful first auction never posts this fee.',
      invoke: (state, args) => {
        const input = asRecord(args);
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
        if (machine?.leased === true) {
          return {
            state,
            code: 'LEASED_MACHINE',
            data: {
              listingId,
              machineId: listing.machineId,
              reason:
                'leased kit cannot be relisted; return it at lease expiry',
              enablingTool: 'end_lease',
            },
          };
        }
        if (boundMachineIds(state.workOrders).includes(listing.machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: { listingId, machineId: listing.machineId },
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
        const listings = [...(state.machineAuctions ?? [])];
        listings[index] = {
          ...listing,
          status: 'relisted',
          ...(reservePriceCents !== undefined ? { reservePriceCents } : {}),
        };
        return {
          state: { ...state, machineAuctions: listings },
          code: 'OK',
          data: {
            listingId,
            status: 'relisted',
            relistFeeCents: 0,
            relistCostCents: listing.relistCostCents ?? 0,
            reservePriceCents: reservePriceCents ?? null,
          },
        };
      },
    },
  },
];
