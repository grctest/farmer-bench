# Stage 6 — Auction tools

Question: call `auctionToolEntries` entries through the dispatcher; confirm the
engine-derived quote is authoritative and a caller-supplied price is rejected.

## Verdict

**Pass on reachability and price authority; fail on input schema quality and the
delivery guard.** All three tools are registered, phase-open and dispatchable; the
hammer is always engine-derived and caller price keys are rejected or ignored; the
work-order and herd guards fire. Two defects: no delivery gate (an undelivered
machine can be listed and sold), and the generated schemas for settle/relist are
giant fallback unions rather than the narrow args the handlers read.

## Registered tools

`src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`:

| tool | order | phase | reads |
|---|---|---|---|
| `list_machine_auction` | 45.5 | `M/A/E` | `machineId`, optional `reservePriceCents` |
| `settle_machine_auction` | 45.6 | `M/A/E` | `listingId` |
| `relist_machine_auction` | 45.7 | `M/A/E` | `listingId`, optional `reservePriceCents` |

They are spread into `machineryToolEntries` in
`src/farmbench/tools/registry/machinery.ts` (line 1728) and appear in
`get_observation`'s `availableTools` (`list_machine_auction`,
`settle_machine_auction`, `relist_machine_auction` all present in the seed-1
response). `get_auction_quote` in
`src/farmbench/tools/registry/quotes.ts#quotesToolEntries` is the read-only
estimate.

## Guards that fire

- **Machine in a live work order:** a reserved `till` work order bound to
  `chisel_plow_12ft` (operator `W-owner`) made `list_machine_auction` return
  `MACHINE_IN_USE` with `data: {machineId, enablingTool: 'cancel_work_order'}`.
  The same `boundMachineIds` check exists on the settle and relist paths
  (`src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds`).
- **Herd-bound tank/parlor:** `herdsReferencingMachine` returns `MACHINE_IN_USE`
  with `enablingTool: 'manage_dairy'` on list/settle/relist (source-verified;
  `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` covers it).
- **Leased kit:** `LEASED_MACHINE` on list and relist; settled path does not need a
  separate check because a leased machine can never be listed.
- **Liens:** `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` with
  `enablingTool: 'release_lien'` on list, settle and relist.
- **Duplicate live listing:** `ALREADY_LISTED` returns the existing listing id.
- **Concurrency cap:** `FOUNDATION_BOUNDS.maxMachineAuctions = 32` live listings;
  `AUCTION_LIMIT_EXCEEDED` names `settle_machine_auction` as the enabling tool.
  Terminal `sold`/`withdrawn` rows do not occupy a slot.
- **Closed states:** settle of a `sold` listing → `AUCTION_CLOSED`; settle of a
  `not_sold` listing → `NEEDS_RELIST`; relist of anything but `not_sold` →
  `AUCTION_STATE`.

## Caller-supplied price

- `list_machine_auction {machineId, reservePriceCents, priceCents}`: the schema is
  closed (`additionalProperties: false`) and `priceCents` is not a declared
  property, so the call returns `VALIDATION_ERROR` (`must NOT have additional
  properties`) with `ignoredArgs: ['priceCents']`. No listing is created.
- `settle_machine_auction {listingId, priceCents: 1}`: returned `OK` with
  `ignoredArgs: ['priceCents']` and still settled at the engine gross **735,675c**
  (proceeds 698,605c). `priceCents` has no effect.
- `equipmentDealerQuote` (`src/farmbench/engine/quote.ts#equipmentDealerQuote`)
  echoes `priceCents`, `price`, `rateBps`, `relistFeeCents`, `repairQuoteCents` etc.
  into `ignoredArgs`, and the handler never reads a price from `args`.

## Defects

1. **No delivery gate.** `buy_machine {equipmentId:'subsoiler'}` returned
   `delivered: false` with the machine at `availableDay: 8` on day 1. Both
   `list_machine_auction` and `settle_machine_auction` returned `OK` on day 1.
   `resolveFleetBinding` and `machineDelivered` exist for the fleet-binding path
   (`src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding`), but
   the auction path never checks them.
2. **Bloated fallback schemas.** `settle_machine_auction` and
   `relist_machine_auction` have no declared `inputSchema`, so the registry exposes
   the global fallback union: hundreds of unrelated properties (`bookCents`,
   `commissionBps`, `priceCentsPerBu`, `transport_cents`, …) with
   `additionalProperties: false`. That advertises arguments the handler never
   reads and makes an off-schema typo a hard `VALIDATION_ERROR`.
3. **`get_auction_quote` schema** similarly exposes the fallback union; `machineId`
   is not in the visible `properties` (only `machine_id`), though the alias
   expansion accepts it. `list_machine_auction` advertises `machine_id` /
   `reserve_price_cents` snake_case only.

## Fixes

1. In `src/farmbench/tools/registry/machinery-auction.ts` add a
   `machineDelivered(machine, state.clock.yearIndex, state.clock.day)` check to the
   list and settle handlers, returning a `MACHINE_NOT_DELIVERED` refusal with the
   `availableDay`.
2. Declare explicit `inputSchema`s for the three auction tools (and
   `get_auction_quote`) in `input-schema-fallbacks.ts` so the advertised properties
   match what the handler reads.
3. Optionally treat `priceCents` on `list_machine_auction` the same way settle does
   (ignored + echoed) for parity instead of a hard validation error.

