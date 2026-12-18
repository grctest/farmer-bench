# Stage 3 — Sell pivot: what shrinks, what stays

The sell pivot is the first half of the prompt's persona: sell livestock and machines so the arrays shrink and ids are freed. This stage records exactly which arrays shrink and which persisted references survive.

## Livestock sale removes the herd

- Product sales through `sell_product` reach `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, which removes the herd from `state.livestock` when the removed head reaches zero: lines 1466–1467 (`state.livestock.filter((_, index) => index !== herdIndex)`).
- Cull / animal-care sales go through `src/farmbench/tools/registry/animal-care.ts#removeHead`, which does the same at lines 250–255.
- Processor deliveries through `src/farmbench/tools/registry/markets.ts#send_to_processing` splice the herd out at lines 1875–1876.

The herd object is gone, but its id survives in other state:

- genetics records (`appendGeneticsRecord`, `src/farmbench/engine/livestock-cohorts.ts` lines 994–1013) are only pruned at `GENETICS_LEDGER_CAP` = 400 (line 73), dead/sold records first;
- scheduled rows whose ids embed the herd id (parturition forecasts `PART-<year>-<day>-<herdId>-<n>`, processor pickups `PROC-…`);
- inventory-lot provenance written by processing (`sourceHerdIds` / `sourceHerdId`, read by `src/farmbench/engine/food-safety.ts#lotWithdrawalProbe` lines 82–88);
- notices such as `NOTICE-PICKUP-<item.id>-…` (`engine/livestock.ts` line 730);
- work orders, tasks, care ledgers, health episodes and memory refs.

## Machine sale removes the machine

`src/farmbench/tools/registry/machinery.ts` `sell_machine` (lines 1466–1605) ends with `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (lines 78–99), which filters the machine out of `state.machinery.machines`.

What survives:

- Auction listings are **not** deleted. `src/farmbench/tools/registry/machinery-auction.ts#closeMachineAuctionListings` (lines 522–540) only flips open/relisted/not-sold rows to `withdrawn`, so `machineAuctions[].machineId` keeps naming the sold machine.
- Term loans keep ids that embed the machine id: `src/farmbench/tools/registry/machinery.ts#equipmentLoanId` returns `equipment-loan-<machineId>-<sequence>` and its comment at lines 244–247 says explicitly "machine id alone is reused after a sale".
- The tax basis survives in `programsState.funds`: `src/farmbench/engine/tax.ts#recordPurchaseBasis` writes `tax_basis:<assetId>` (lines 44–71) and nothing removes it on sale.
- Work orders may keep `machineId`, `lastMachineId`, `powerUnitId` or `configuredAttachmentId`; only the first is checked for liveness by the hub (`invariants.ts` `assertWorkOrders` lines 928–953).

## Scheduled items are removed constantly

`state.scheduled` is the array that shrinks most in normal play. Examples of removal:

- limit orders on fill/rejection/expiry: `src/farmbench/engine/market-system.ts` lines 1698, 1771, 1827;
- credit disbursements on settlement: `src/farmbench/engine/finance.ts` lines 1026–1028;
- processor pickups and parturition forecasts: `src/farmbench/engine/livestock.ts` lines 748–758, `market-system.ts` processing settlement;
- co-op and contractor bookings: `src/farmbench/engine/coop-system.ts` lines 218, 275, 602.

## Inventory lots are removed

`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (lines 873–892) drops a lot when its quantity reaches zero; safety disposal paths (`food-safety.ts` lines 790, 863) and processing (`value-added-processing.ts` line 1365) do the same.

## Workers are not removed

`fire_worker` keeps the row with `employed: false` (`src/farmbench/tools/registry/labor.ts` lines 1075–1090) instead of deleting it. This is a positive finding: `nextSequenceNumber('worker', existing)` at line 624 can never re-mint a fired worker's `W-` id, at the cost of an ever-growing worker array.

## Leases and land

- `terminate_lease` marks the agreement `terminated` and keeps it (`leases.ts` lines 2046–2050); it does not remove the field.
- `sell_land` removes both the parcel and every field on it (`leases.ts` lines 1262–1267) while leaving water, harvest-summary, compliance and manure records in place (see stage 4).

## Tool availability across the pivot

`src/farmbench/tools/registry.ts#availableToolsForState` hides nine livestock-only tools once `hasDomain(state, 'livestock')` is false (lines 1041–1051, 1074–1077). `buy_livestock` is deliberately **not** in that set, so re-buying after selling the last herd stays reachable. `sell_product` is the exception: it stays only when processed inventory or value-added lines/batches exist, so raw livestock-product lots left in inventory after the last herd is sold can lose their sale tool. That is outside the id-uniqueness lens but is a real pivot dead end worth recording.

## Sell-pivot verdict

Every collection the persona touches does shrink, and the herd/machine/scheduled removals are real. The pivot leaves a trail of persisted string references to the removed ids, and nothing in the state records which ids have been retired.
