# Gate 9 - Settled and durable

**Gate verdict: Partial** - the cash settlements I traced post balanced ledger entries once, with state-derived keys and replay guards, and NAV follows the posted cash and lot values. One settlement defect remains: a missed processor pickup cuts the scheduled payment but never writes off the receivable booked at sale, so the penalty survives as an uncollectible receivable and NAV stays overstated. Physical shrink at some Night passes also reduces lot value without a matching ledger loss.

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Runtime not re-probed.

## Settlement trace

| Product | Settlement event | Inventory removal | Fee / energy | Cash | Receivable / liability | NAV effect | Once / replay mechanism | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Grain / oilseed | Elevator settlement | `sellSpotLot` consumes the hauled quantity | Elevator drying fee (net of `dryingFeePaidCents`), queue idle, cracked/inspection dockage | Debited by net ticket cash | None; malting/certification premiums ride the price | Cash up, lot down | `elevatorSettlementTicketId` + `persistElevatorSettlement` replay; `ALREADY_SETTLED`; ticket reconciles to cash | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`settle_elevator`); `src/farmbench/engine/elevator.ts#persistElevatorSettlement` | source-verified |
| Grain / oilseed | Dryer batch | Quantity shrink with value repriced at the same per-bu price | Drying fee + metered fuel | Credited | None | Cash down by fee/fuel; lot quantity down (no economic loss from water) | `dryerBatchFeeOnceKey`/`dryerBatchOnceKey`; a replay returns `OK replayed:true` | `src/farmbench/tools/registry/storage.ts#dryBatch`; `src/farmbench/engine/drying.ts#dryGrainLot` | source-verified |
| Grain / oilseed | Night storage/heating loss | Quantity and value cut | n/a | n/a | n/a | Losses debit / inventory credit; lot value falls by the same cents | One deterministic pass per Night tick | `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` | source-verified |
| Milk | Milk sale | Consumed milk lots | n/a | For immediate sale: cash; for processor pickup: receivable | Pickup receivable | Cash/receivable up, lot down | `processorPickupFromSale` carries the crop year; `settleProcessingItems` pays due items once and removes them | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/market-system.ts#settleProcessingItems` | source-verified |
| Milk | Missed processor pickup | n/a | Penalty applied to the scheduled amount | Reduced payment at settlement | **Gap**: the sale booked the full receivable; settlement credits only the reduced amount; the penalty is never written off (F-05-11) | NAV keeps the residual receivable | Reschedule +3 days, reputation -3 to -6 | `src/farmbench/engine/livestock.ts#updateLivestock`; `src/farmbench/engine/market-system.ts#settleProcessingItems` | source-verified |
| Milk | Cooler service / emergency cool | n/a | 4,500 c / 900 c | Credited | None | Cash down, machine condition/capacity up | Each call posts its own documented charge; no free repeat | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` | source-verified |
| Eggs | Egg sale | Consumed egg units | n/a | Credited | None | Cash up, lot down | Grade multiplier from the lot | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Eggs | Contaminated disposal | Lot removed | 2,500 c | Credited | None | Losses debit / cash credit | `postOnceKeyedLedgerEntry` with `contaminated-egg-disposal:<lot>` | `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs` | source-verified |
| Forage | Night spoilage | `consumeInventoryQuantity` | n/a | n/a | n/a | Lot value down; **no ledger loss posted for ordinary spoilage** (combustion does post) | One pass per Night | `src/farmbench/engine/forage.ts#advanceForageNight` | source-verified |
| Forage | Combustion | Burned kg removed | n/a | n/a | n/a | Losses debit / inventory credit | One seeded roll per lot per day | `src/farmbench/engine/forage.ts#advanceForageNight` | source-verified |
| Forage | Sale | Consumed kg | n/a | Credited | None | Cash up, lot down | Caller prices ignored | `src/farmbench/tools/registry/markets.ts` (`sell_forage`) | source-verified |
| Produce / root | Post-harvest graded shelf-life write-down | Value cut 1 - `SHELF_LIFE_SPOILAGE_SHARE` | n/a | n/a | n/a | Losses debit / inventory credit | `gradedSpoiled:true` prevents a second Night | `src/farmbench/engine/postharvest.ts#advancePostharvestNight` | source-verified |
| Produce / root | Night holding loss (produce/flower/root) | Value and quantity cut | n/a | n/a | n/a | Lot value down; **no ledger loss posted** from this sweep | Monotone loss share prevents a second same-day pass | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |
| Produce / root | Expired graded disposal | Lot removed | 2,500 c | Credited | None | Losses debit (book + fee) / inventory and cash credit | `postharvest-expired-disposal:<lot>` | `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` | source-verified |
| Flowers | Cooler operating cost | n/a | Energy + handling per Night | Credited | None | Cash down | One memo per structure per day | `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost` | source-verified |
| Honey | Storage carryover | n/a | Storage cost | Credited | None | Cash down | Caller storage args echoed | `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` | source-verified |
| Honey | Sale | Lot consumed | n/a | Credited | None | Cash up | Hold gate before cash | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Fish | Sale | Lots consumed | n/a | Credited | None | Cash up, lot down | Lien guard over every fish lot | `src/farmbench/engine/animal-enterprises.ts#sellFish` | source-verified |
| Cross-outlet | Refused disposal | Lot removed | `lotDisposalCostCents` | Credited | None | Losses debit / cash credit | `refused-lot-disposal:<lot>` | `src/farmbench/engine/food-safety.ts#disposeRefusedLot` | source-verified |

## Durability analysis

- `src/farmbench/engine/ledger.ts#postLedgerEntry` calls `assertLedgerBalanced(next)` (line 264), so every posting I traced is double-entry balanced.
- Cash is re-derived from the ledger after each posting (`accountBalanceCents(ledger, 'cash')`), so `finance.cashCents` cannot drift from the posted entries in these handlers.
- `computeNav` values `state.inventory` at its persisted `valueCents` and cash at the ledger balance, so a settlement that lowers both cash and the lot moves NAV exactly once.
- **F-05-11**: `processorPickupFromSale` books `proceedsAccountId: 'receivables'` at the full sale revenue; a miss reduces `scheduled[].amountCents`; `settleProcessingItems` then credits receivables only by the reduced amount. No write-off entry exists, so the penalty amount stays in receivables and NAV.
- **Ledger completeness caveat**: `advanceForageNight` ordinary spoilage and `advanceStoredCropQuality` reduce lot value without a `losses`/`inventory` posting. The score (NAV-based) still records the loss, and the ledger stays balanced, but the ledger's inventory account does not track the lot value for those paths. The grain Night pass and post-harvest pass do post their losses, so the treatment is inconsistent across products.
- Replay: `settle_elevator` checks the derived ticket (or an echoed ticket id) before the lot lookup; `dry_batch` checks its batch once keys; disposal uses once keys; processing items are removed from `scheduled` after payment.

## Positive and negative settlement regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Settle one elevator lot twice, second call echoing the ticket id | Second call `ALREADY_SETTLED`; cash unchanged; one settlement record |
| N1 | Settle two different lots | Two distinct tickets and two cash postings |
| P2 | Dry the same batch twice | One fee and one fuel entry; second result `replayed: true` |
| N2 | Dry two different lots | Two fee entries |
| P3 | Force a processor pickup miss, then settle | Receivables must be fully cleared: penalty written off to losses (currently fails - F-05-11) |
| N3 | Processor pickup on time | Receivables fully cleared, cash equals revenue |
| P4 | Dispose a contaminated egg lot twice | One 2,500 c posting; second call no mutation |
| N4 | Dispose a clean lot | `LOT_NOT_CONTAMINATED`, no posting |
| P5 | Post-harvest graded lot expires | One write-down and one `gradedSpoiled` stamp; a second Night posts nothing |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | `gate-03-progressive-and-bounded.md` |
| Persisted state | `gate-05-persistent.md` |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | `gate-08-valued-and-refused-correctly.md` |
| Ledger/NAV settlement | This gate, settlement table |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
