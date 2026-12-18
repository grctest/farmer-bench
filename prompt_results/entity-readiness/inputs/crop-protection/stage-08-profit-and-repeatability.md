# Stage 8 — Profit, invariants and repeatability

Result: **not verifiable** (source-only). Gates: E pass · R pass · X pass · F pass · O pass · S pass · P **not verifiable**. Evidence class: **source-verified** for mechanics and arithmetic bounds; **no runtime-probed** or committed-artifact profitability claim.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Per-tick engine pass advances stands and settles work | `src/farmbench/engine/tick.ts#runTick` (83); `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Ledger posting is balanced and once-key disciplined | `src/farmbench/engine/ledger.ts#postLedgerEntry` (150) | source-verified |
| NAV computed on holding and forced bases; growing crops included | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1291), `#computeNav`, `#forcedLiquidationNav`, `#FORCED_LIQUIDATION_HAIRCUTS`; `engine/crop-valuation.ts#growingCropValueCents` | source-verified |
| Invariants cover sprayer hygiene and inventory seams after tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (127, calls `#assertSprayerHygieneState` at 155) | source-verified |
| Cycle can repeat across year boundary (plant-back/carryover stamps are year-indexed) | `crop-operations.ts` (992–1001, 1146–1163); `application-constraints.ts#carryoverPlantBackMet` | source-verified |
| Catalog-derived cost bounds for one pass | `crop_protection.json` prices + `CROP_PROTECTION_LABELS` max/annual rates | source-verified |
| Fixed-seed spray economics reaches terminal state | none run — dispatcher probe not authorized | not re-probed |

## Complete trace

- **Public tool/action and exact schema:** the repeatable loop is `order_input` → `spray_field`/`activate_work_order` → `scout_field`/`get_field_status` → `sell_spot`/`settle_elevator` → `get_nav_breakdown`, all through the registered tool surface. No test or probe invocation was made.
- **Registration and availability:** same single registrations as stages 2–7; no separate repeatability tool.
- **Handler:** purchase and spray handlers are pure state transformers whose returned `FarmState` is committed by the dispatcher after validation/idempotency; repeat calls with the same content hash are deduped at the dispatcher layer (`lat.md/tools.md#Dispatcher sessions`).
- **Engine mutation:** `runTick` advances the four-phase clock; `market-system.ts#deliverDueInputOrders` mints inventory; the scheduler settles work orders into `applySprayWorkOrderCore`; Night finance/scoring reads the posted ledger.
- **Scheduler/Night caller:** `engine/scheduler/index.ts#runScheduler`; `engine/finance-system.ts#createFinanceSystem` Night composer; `season/attempt.ts#terminalSettlementPosting` posts forced-basis payouts only.
- **Persisted state and invariants:** `state.inventory`, `state.ledger`, `state.finance.cashCents`, `field.sprayRateByProduct`, `field.herbicideCarryover`, `field.rei`/plant-back stamps, hygiene storage expiry, harvest summaries. `assertStateInvariants` runs on committed state and bounds the hygiene/carryover/inventory seams.
- **Observation/alert:** `buildObservation`, `get_nav_breakdown`, `get_field_status`, `get_inventory` provide the readback needed to verify a cycle.
- **Ledger/NAV settlement:** purchase posts prepaid/cash once; spray posts crop_protection/inventory once at completion; harvest lot sale settles at `market-sale-paths.ts#settledLotPriceCents`; NAV reads growing crops and inventory through `computeNav`.
- **Exact source symbols:** `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Evidence class:** source-verified for structure; not re-probed for runtime.

## Source-derived economic bounds (not a profitability result)

| SKU | Catalog price | Label max per pass | Per-pass chemical cost ceiling | Annual cap | Annual chemical cost ceiling |
|---|---|---|---|---|---|
| `herbicide-broadleaf` | 1,850 c/L | 2.5 L/ac | 4,625 c/ac | 5.0 L/ac | 9,250 c/ac |
| `herbicide-grass` | 2,200 c/L | 1.5 L/ac | 3,300 c/ac | 3.0 L/ac | 6,600 c/ac |
| `insecticide-generic` | 3,400 c/L | 0.75 L/ac | 2,550 c/ac | 1.5 L/ac | 5,100 c/ac |
| `fungicide-generic` | 4,100 c/L | 1.0 L/ac | 4,100 c/ac | 2.0 L/ac | 8,200 c/ac |
| `fungicide-blight` | 4,800 c/L | 1.2 L/ac | 5,760 c/ac | 3.6 L/ac | 17,280 c/ac |

Prices are catalog `base_price.amount_cents` per litre; rate ceilings are `CROP_PROTECTION_LABELS[*].maxRateLPerAcre` / `annualMaxRateLPerAcre` in `application-constraints.ts`. Real quotes additionally move with supplier standing, macro index and supply shocks (`input-market.ts#placeInputOrder`), so these are ceilings on the nominal per-acre chemical bill, not a season net.

**Economic verdict: not established.** No fixed-seed run reconciled purchase plus application cost against yield/quality gained, and no second-season replay was executed. Neither generic reference profitability nor one seed can establish entity profitability; a dedicated spray-vs-no-spray lens is proposed as CP-4.
