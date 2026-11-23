/** Agent tool for realizing the NAV structures bucket through an engine-quoted sale. */

import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { auctionSettlement } from '../../engine/machinery.ts';
import type { FarmState } from '../../engine/state/types.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, numberArg, stringArg } from '../registry-types.ts';

/** Price-like caller arguments a structure sale never honours. */
const IGNORED_STRUCTURE_PRICE_ARGS: readonly string[] = [
  'priceCents',
  'price',
  'price_cents',
  'salePriceCents',
  'sale_price_cents',
  'priceCentsPerKg',
  'grossCents',
  'marketValueCents',
];

/** True when a structure is committed to a work order or holding stored grain. */
function structureInUse(state: FarmState, structureId: string): boolean {
  const occupancy = state.inventory.some(
    (lot) =>
      lot.storageStructureId === structureId &&
      typeof lot.quantity === 'number' &&
      lot.quantity > 0,
  );
  if (occupancy) return true;
  return state.workOrders.some((order) => {
    if (
      order.status !== 'active' &&
      order.status !== 'reserved' &&
      order.status !== 'paused_weather' &&
      order.status !== 'paused_operator' &&
      order.status !== 'paused_zone_blocked'
    ) {
      return false;
    }
    return JSON.stringify(order.effectData ?? {}).includes(structureId);
  });
}

/** Engine-derived gross quote for a structure at its current condition. */
function structureSaleGrossCents(
  state: FarmState,
  structureId: string,
): number {
  const structure = state.structures.find((item) => item.id === structureId);
  if (structure === undefined) return 0;
  const fullValue =
    (structure as { fullResaleValueCents?: number }).fullResaleValueCents ??
    structure.resaleValueCents;
  const condition = Math.min(100, Math.max(0, structure.condition));
  return Math.max(0, Math.round((fullValue * condition) / 100));
}

/** Shared structure sale tool entries constant used across structure calculations. */
export const structuresToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 46.6,
    tool: {
      name: 'sell_structure',
      domain: 'machinery',
      action: 'sell_structure',
      phase: 'M/A/E',
      description:
        'Sell a farm structure at its engine resale basis scaled by condition, net of the 3% auction commission and flat transport cost. Caller-supplied prices are ignored and reported in ignoredArgs; the structure is removed and a balanced cash/structures/other_income ledger entry reports any gain or loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const structureId =
          stringArg(input, 'structureId') || stringArg(input, 'structure_id');
        if (structureId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'structureId' },
          };
        }
        const index = state.structures.findIndex(
          (item) => item.id === structureId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
        }
        const structure = state.structures[index];
        if (structure === undefined) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
        }
        if (structureInUse(state, structureId)) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              structureId,
              reason:
                'structure is bound to an active work order or holding inventory',
              enablingTool: 'manage_storage',
            },
          };
        }
        const ignoredArgs = IGNORED_STRUCTURE_PRICE_ARGS.filter(
          (key) => input[key] !== undefined,
        );
        const grossCents = structureSaleGrossCents(state, structureId);
        const settlement = auctionSettlement(
          grossCents,
          Math.max(0, Math.round(numberArg(input, 'transportCents', 0))),
        );
        const proceedsCents = settlement.netCents;
        const bookValueCents = Math.max(
          0,
          Math.round(structure.resaleValueCents),
        );
        const gainCents = Math.max(0, proceedsCents - bookValueCents);
        const lossCents = Math.max(0, bookValueCents - proceedsCents);
        const entries = [
          ...(proceedsCents > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: proceedsCents,
                },
              ]
            : []),
          ...(bookValueCents > 0
            ? [
                {
                  accountId: 'structures',
                  direction: 'credit' as const,
                  amountCents: bookValueCents,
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
                  accountId: 'losses',
                  direction: 'debit' as const,
                  amountCents: lossCents,
                },
              ]
            : []),
        ];
        const ledger =
          entries.length > 0
            ? postLedgerEntry(
                state.ledger,
                state.clock,
                `Structure sale ${structureId}`,
                entries,
              )
            : state.ledger;
        const structures = state.structures.filter(
          (_, position) => position !== index,
        );
        return {
          state: {
            ...state,
            structures,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            structureId,
            structureName: structure.name,
            condition: structure.condition,
            grossCents: settlement.grossCents,
            commissionCents: settlement.commissionCents,
            transportCents: settlement.transportCents,
            proceedsCents,
            bookValueCents,
            gainCents,
            lossCents,
            ignoredArgs,
          },
        };
      },
    },
  },
];
