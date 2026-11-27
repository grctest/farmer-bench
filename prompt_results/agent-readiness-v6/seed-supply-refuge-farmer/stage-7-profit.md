# Stage 7 — Profit

## Stage verdict: Not verifiable

Deposits, fills and seed lots settle real cash and inventory, but no persona-specific profitability result exists; planting can proceed without real seed, so supply security does not have a measured economic edge.

## Scope

Compare early, late, short, cancelled and compliant orders through planting completion, harvest, crop sale gates, prepaid/inventory value, cash and NAV.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `order_input`, `cancel_input_order`, planting and sale tools | source-verified |
| Provider schema/fallback/aliases | graded lot id and quantity aliases normalized | source-verified |
| Dispatcher validation | sale gates and result-code narrowing | source-verified |
| Handler | cancellation refunds less deposit; planting posts provisional seed cost without an inventory gate (registry-work-order-planting.ts:481-526, 859-947) | source-verified |
| Engine mutation | `requireSeedInventoryForPlantOrder`/`consumeSeedInventoryForPlantOrder` exist but have no dispatcher caller | source-verified |
| Scheduler/Night caller | `deliverDueInputOrders`, `runScheduler` | source-verified |
| Persisted state/invariants | cash/ledger agreement, safe-integer lots | source-verified |
| Observation | `inputMarketObservation` shortage alerts | source-verified |
| Ledger/NAV/scoring | `scoreFarmRun`, `computeDetailedNav`; committed reference seeds 1/2/3 = −2,095,172 / −3,531,137 / +1,315,119¢ | committed-artifact |

## Positive path

Early compliant orders deliver seed lots, planting consumes them (when the proposed gate is wired) and graded harvest lots sell through `sell_spot`.

## Negative/guard path

Late, cancelled or rationed orders lose deposit or deliver less; current source cannot demonstrate that a never-short farm out-earns a short farm because planting does not consume held seed.

## Findings

- **SS-01 (High):** planting ignores real seed inventory. Fix: call `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` and `#consumeSeedInventoryForPlantOrder` from `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` and `src/farmbench/tools/registry-work-order-activation.ts`, returning `INSUFFICIENT_INVENTORY` with `enablingTool:'order_input'`; remove the `provisionalSeedCost` fallback for dispatcher runs.
- **SS-06 (Low):** no persona profitability floor/counterfactual. Fix: publish a paired early-order vs just-in-time lens via `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` and a reviewed floor; do not invent constants.

Source label: source-verified for mechanics; committed-artifact for baseline. No runtime probe was run.
