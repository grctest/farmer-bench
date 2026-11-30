# Gate 10 — Repeatable and economical (dairy cow and milk)

A second lactation/year reaches terminal state without harness faults, guard paths fail safely, and technical support is separated from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second cycle repeats `buy_livestock speciesId=dairy_cow` → `manage_livestock action=collect/treat` → `sell_product product=milk`; `advance_one_day`/`rest_until_fit` are available for guard recovery. | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/registry.ts#availableToolsForState` |
| Registration/availability predicate | Cap 40 fixed by `HERD_HOUSING_CAPS`; `purchaseLactationDay` clamps an opening lactation day to [0,305]; `shouldDryOff` uses published 305/60-day clocks; `COOLER_MAX_CAPACITY_C_PER_TICK` bounds service. | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `src/farmbench/engine/dairy-operations.ts#purchaseLactationDay`, `#shouldDryOff`, `#COOLER_MAX_CAPACITY_C_PER_TICK` |
| Handler | Repeats remain idempotent on ledger ids, notice ids and `lotId` derived from posting count; `recordHerdBirth` uses `sameBirth` to avoid double newborn counts. | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`; `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Engine mutation | `lactationDay`, `scc`, `mastitis`, `missedMilkings`, `tankTempC`, `milkHoldUntilTick`, `treatments` and lot history persist into the next lactation; no clean-slate reset. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear` |
| Scheduler/Night caller | The same Night chain runs on day 366+; `advanceHerdDisease` can add a new hold; `advanceDisposalCompounding` stays `realism_v1`-gated; `createMarketSystem` keeps settling receivables. | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` |
| Persisted state | `HerdState`, `inventory` lots, `ledger`, `notices`, `scheduled`, `genetics.records` survive snapshot/replay and year rollover. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/persistence/run-store.ts#scoreFarmRun` |
| Observation/alert | `get_dairy_status`, `enterpriseAlerts` and `milkHoldStatus` remain live in year two; warnings appear before the dump, not only after. | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus` |
| Recovery action | Second-lactation recovery reuses treatment, diagnostic, cooler service and cull/replace with the same bounds; a persisted withdrawal or hold is not cleared by a new lactation. | `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`; `src/farmbench/engine/dairy-operations.ts#COOLER_SERVICE_COST_CENTS` |
| Buyer/disposal gate | The same `MILK_HOLD`, screen, SCC, withdrawal and consumption gates apply each cycle; caller clear flags remain ignored. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav` and `scoreFarmRun` recompute deterministically; profitability is a run-level economic result, not support evidence. | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — no source-only proof of a second-lactation terminal state, seed-level economics, or a working `bulkTankObservation` caller; no dispatcher probe was authorized.

Verdict: Partially functional
Evidence class: source-verified
