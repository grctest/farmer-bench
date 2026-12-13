# Stage 7 - Profit

Goal: reconcile seed premium, deposit/refund, refusal or short fill, establishment, class/stone/compaction effects, yield, grade and market settlement; repeat an order-to-harvest path and cross a year boundary. Technical support and economic viability are reported separately.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, no seed-level profit claimed.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Result | Class |
|---|---|---|---|
| Seed premium | `order_input` variety pricing (`inputs.ts:243-262`) and early-order discount | prepaid cost reflects the SKU premium/discount | source-verified |
| Deposit/refund | `seedOrderDepositCents` reported (`input-market.ts:1010`); cancel refunds less `seedOrderCancellationFeeCents` | deposit is a disclosed basis; full prepaid amount moves at order, partial refund at cancel | source-verified |
| Refusal / short fill | `placeInputOrder` `STOCK_OUT`/`PARTIAL_FILL`; `INPUT_ETA_REVISED` notice | partial quantity is what is prepaid and delivered | source-verified |
| Establishment | population factor, seedbed, seed quality, frost gate (`crop-completion.ts:770-856`) | stand population and yield potential | source-verified |
| Soil effects | class, compaction, stone, lime via `soilGradingQualityFactor` and `yieldPotential` | yield and cost | source-verified |
| Variety effects | yield factor, drought/disease sensitivities, clamped GDD (`crop-completion.ts:734-758`, `:1047`, `:1057-1075`) | stand yield and stress response | source-verified |
| Harvest and grade | `src/farmbench/engine/harvest.ts#harvestGrade`, `#harvestToInventory` | graded, dried lots | source-verified |
| Market settlement | `src/farmbench/engine/markets.ts#sellSpotLot` and `#spotQuoteForLot`; specialty `src/farmbench/engine/specialty-contracts.ts#contractSettlementCents` | one state-derived payable price | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` | cash, inventory and growing-crop marks | source-verified |
| Year boundary | absolute-day arithmetic (`src/farmbench/core/calendar.ts#absoluteRunDay`); `order_input` forward dates roll over (`input-market.ts:885-910`); variety availability is day-based | decisions survive rollover | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | seed lot and field shapes validated | source-verified |

## Repeat cycle

Order -> plant -> harvest -> sell can repeat: inventory lots are consumed, work orders retire and fields replant. The refuge requirement re-arms per signed contract; the seed stock-out path never fires (F-VS-03). No runtime evidence proves a second full cycle completes without a harness fault; that is **not re-probed**.

## Economic viability

Source-derived: seed cost (base price × premium/discount), prepaid cash, establishment loss, class/compaction/stone/lime drag (class ceiling down to 0.72C, compaction floor 0.75, lime 3%, stone dockage), variety yield factor (catalog 92-106%), harvest and market grade. Whether the matched variety outperforms the default on seed `1` is **not established** and requires an authorized fixed-seed run.

## Verdict

Technical support: wired and reconcilable (source-verified). Economic result: **not established**.
