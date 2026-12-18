# Stage 7 - Realized buyer

**Question:** does the grain go to the top-ranked buyer and the cash match the quoted net
revenue?
**Verdict: BROKEN.** The grain can go to a buyer, but not reliably the top-ranked one, and
the cash never matches the quoted net. On seed 1 the top-ranked buyer's settlement was
refused outright by the handler's own reconciliation guard.

## What works

- A completed haul stamps `buyerId` on the received lot
  (`src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`, received lot), and
  `settle_elevator` reads it as `dest`, so the buyer chosen at booking reaches settlement.
- Settlement is a real ledger write: `src/farmbench/engine/markets.ts#sellSpotLot`
  posts `crop_sales` credit and `cash` debit, and `settle_elevator` reconciles the
  advertised ticket against the posted cash before persisting the ticket
  (`elevator.ts#persistElevatorSettlement`).

## What is broken or missing for an AI agent

1. **P0 - the reconciliation guard rejects legitimate settlements.**
   `settle_elevator` builds the ticket from `quantity` and `shrinkQuantityBu`, while cash
   is posted from `paidQuantity = quantity - shrink`. `buildSettlementTicket` rounds
   `round(shrink x price)` and `sellSpotLot` rounds `round(paidQuantity x price)`;
   `round(quantity x price) - round(shrink x price)` need not equal
   `round((quantity - shrink) x price)`. Seed-1 probe, 1,000 bu corn at 16% moisture,
   `buyerId: 'coop_contract'`: `SETTLEMENT_RECONCILIATION_FAILED
   {cashPosted:454669, expectedCents:454668, varianceCents:1}` - no cash, no inventory
   change. At 20% moisture the same one-cent failure occurred. 8 of 10 probed moisture
   levels settled; 2 failed. The rejection carries no `enablingTool`.
2. **The top-ranked buyer is not used when no buyer stamp exists.**
   `settle_elevator` falls back to `lot.storageStructureId` (`'elevator'`), not
   `ranked[0]`. Seed-1 probe: matrix ranked `coop_contract` first, but settling the lot
   used `dest: 'elevator'`, realized 460 c/bu with no co-op premium. In a real haul the
   stamp exists, so this is a fallback bug, not the main path.
3. **Quoted net != cash.** Seed-1 probe, 1,000 bu corn 18%:
   matrix top offer `coop_contract` `netRevenueCents 449446`; matrix ticket
   `settlementCents 451000`; actual settlement at `spot_elevator` `417370`
   (ticket: gross 460000, moisture_shrink -18630, drying -24000). At `coop_contract`
   the expected cash would be ~426,006 (469 c/bu x 959.5 bu - 24,000 drying), still
   ~23,440 below the ranked net. The ranked net omits shrink and handling, prices
   drying at the catalog midpoint instead of the settlement's 8 c/bu/pt, and includes
   freight that haul already paid.
4. **Two "net" numbers inside one matrix response.** `destinations[].netRevenueCents`
   includes freight; `settlementCents` (the ticket) does not. Probe: 449,446 vs
   451,000 for the same buyer - the 1,554 freight difference.
5. **The matrix ticket deducts a field the ranker says settlement does not charge.**
   `elevator.ts#ElevatorBuyerOffer.discountCents` is documented "reported for
   transparency only: settlement does not charge it", but `getElevatorMatrix` passes it
   as `gradeDiscountCents`. It is currently always 0 because `buyerTermsOverrides` has
   no writer, but the wiring is contradictory.
6. **`sell_spot` sells without any buyer choice in the default opening.** Because
   `markets-tool-sell-spot.ts#hasDeliveryInfrastructure` does not count
   `configId === 'standard'` while `market-system.ts#deliveryEnforcementEnabled` does,
   `enforceDelivery` resolves false at opening. Seed-1 probe, 500 bu corn: `sell_spot
   {scheduleHaul:true}` sold directly - `deliveryEnforcementEnabled: false`, price 460,
   gross 230,000, friction 575, net 229,425 - with no booking and no work order. The
   ranking, queue and haul chain are skipped entirely.

## How to fix

- Build the shrink line as the exact remainder:
  `shrinkCents = round(quantity x price) - round(paidQuantity x price)`, so ticket
  lines sum to posted cash by construction; or reconcile with an explicit 1-cent
  tolerance and document it. Add an `enablingTool` if a refusal can survive.
- In `settle_elevator`, resolve `dest` from `lot.buyerId` and, when absent, the top
  ranked offer - not `storageStructureId`.
- Extract one offer/price function shared by `rankHaulDestinations`,
  `get_elevator_matrix` and `settle_elevator` (same drying rate, shrink, handling,
  grade, standing), or publish the ranked number as an estimate with the missing
  deductions named.
- Make `hasDeliveryInfrastructure` delegate to `deliveryEnforcementEnabled` so the
  standard run enforces delivery consistently.

## Evidence

- File/symbol: `logistics.ts#settle_elevator` (ticket 1990-2001, reconciliation
  2007-2026, `dest` 1551-1558); `elevator.ts#buildSettlementTicket` (922),
  `#elevatorDryingFeeCents` (206), `#destinationRealizedPriceCents` (1270);
  `markets.ts#sellSpotLot` (932); `markets-tool-sell-spot.ts#hasDeliveryInfrastructure`
  (86) vs `market-system.ts#deliveryEnforcementEnabled` (269).
- Seed-1 probes quoted above (synthetic lots `L-PROBE-CORN`, `L-PROBE-COOP`,
  `L-PROBE-SPOT`, `L-M16`, `L-M20`, `L-SELL-CORN`, driven through `createSession` +
  `invokeTool`).
