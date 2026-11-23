# Stage 7 — Realized buyer

Does the grain go to the top-ranked buyer and does the cash match the quoted net revenue? `haul_load` does choose and charge freight to the ranked destination, but the haul work order's completion relabels every load to a generic `'elevator'` receiving structure, dropping the destination. Settlement therefore defaults to the literal buyer id `'elevator'`, finds no matching catalog offer, applies zero premium/basis, and credits standing to `'elevator'` rather than the ranked buyer. The cash is real; the buyer attribution is not.

## What works

- `haul_load` picks `dest = ranked[0]?.buyerId ?? 'elevator'` when the caller does not name one (`src/farmbench/tools/registry/logistics.ts:330-344`), checks a same-day booking covering the bushels (`:345-363`), charges `freightCostCents(haulDistanceKm(dest), truckLoads)` through a real `marketing`/`cash` ledger entry (`:364-373,421-447`), and binds a `haul_grain` work order carrying `dest` (`:403-414`). [[lat.md/tool-catalog#Markets and logistics]]
- Work-order binding is functional: `createOperationWorkOrder` plus activation gates a real machine/operator or a queued order, and scheduler CDL checks use `order.effectData.dest` (`src/farmbench/engine/scheduler/index.ts:206-219`). [[lat.md/tool-domains#Work-order tools]]
- `applyHaulWorkOrder` consumes the source lot, charges the 3 c/bu handling fee to cash, and creates a new elevator lot carrying grade, moisture, test weight and value (`src/farmbench/engine/crop-haul.ts:16-79`).
- `settle_elevator` then posts real cash via `sellSpotLot` and records dockage, grade, drying, shrink, malting and inspection effects (`logistics.ts:672-893,923-1011`), and `recordSaleReputation` mutates standing (`logistics.ts:894-898`). [[lat.md/community-welfare#Counterparty reputation]]

## What is broken or missing for an AI agent

- **Destination is lost at receipt.** `applyHaulWorkOrder` hard-codes `storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID` (`crop-haul.ts:70`) regardless of `effectData.dest`; the constant is `'elevator'` (`src/farmbench/engine/state/invariants.ts:368`). The `dest` survives only in the work order and the freight memo.
- **Settlement cannot match a buyer offer.** `settle_elevator` requires `lot.storageStructureId === 'elevator'` (`logistics.ts:585-595`), defaults `dest = lot.storageStructureId ?? 'elevator'` (`:599-603`), then `ranked.find(offer => offer.buyerId === dest)` (`:611`) — but no catalog channel has id `'elevator'` (`catalog/data/markets/markets.json:5,32,43,54,77`). `buyerOffer` is `undefined`, so `buyerPremiumCentsPerBu = 0` (`:612-618`) even if the ranking had found a premium buyer.
- **Standing accrues to the wrong party.** `buyerScore = getReputationScore(state, dest)` and `recordSaleReputation(sale.state, dest, finalRevenue)` use the generic `'elevator'` id (`logistics.ts:627,894-898`). `sell_spot` does the same unconditionally (`markets.ts:539-543`). Reputation multipliers that price trust (`src/farmbench/engine/reputation.ts:103-112`) can never be earned by `spot_elevator`/`coop_contract` through these paths.
- **The quoted net revenue is not the paid cash.** `elevatorBuyerAlternatives` reports `netRevenueCents` after basis, premium, discount, drying, freight and queue (`elevator.ts:472-503`), but settlement price is `settledLotPriceCents(...).priceCentsPerUnit` built from the engine market quote and lot value (`logistics.ts:728-764`), then dockages and queue cost are applied (`:855-919`). The result's `netRevenueCents` is `finalRevenue - queueCostCents` (`:1008`), not the ranked offer's number; no reconciliation between the two is asserted. [[lat.md/marketing-channels#Elevator and freight]]

## How to fix

1. Carry `effectData.dest` onto the received lot: add a `buyerId`/`destinationId` field in `applyHaulWorkOrder` (`crop-haul.ts:62-76`) and use it as the default `dest` in `settle_elevator` (`logistics.ts:599-603`), keeping `storageStructureId` for physical bin semantics.
2. Resolve the ranked offer once at `haul_load` time and persist its `premiumCents`/`basisCents` on the work-order effect or lot so settlement applies the **same** terms that won the ranking; reconcile the result's `netRevenueCents` against `settlementTicket.netCents` (`logistics.ts:923-934`).
3. Replace the literal `'elevator'` counterparty in `settle_elevator` (`logistics.ts:627,894`) and `sell_spot` (`markets.ts:539-543`) with the resolved destination id so buyer standing follows the ranked buyer.

## Evidence

Source-verified: `logistics.ts:330-414,421-447,585-627,672-764,855-919,923-1011`; `crop-haul.ts:16-79`; `invariants.ts:368`; `scheduler/index.ts:206-219`; `markets.json:5,32,43,54,77`; `markets.ts:539-543`; `reputation.ts:103-112`; `elevator.ts:472-503`. Probe unavailable, see folder README.
