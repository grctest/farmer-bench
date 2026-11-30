# Gate 07 — Recoverable at real cost — winter_wheat

Gate statement: wheat replant, Feekes-timed spray, drying, aeration, and disposal are reachable, bounded, charged once, with residual damage on the correct side of the boundary.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Autumn replant `plant_field`; spring Feekes spray; drying/aeration; disposal |
| Registration/availability predicate | `src/farmbench/engine/timing-curves.ts#replantTriggered` + `#replantEconomics`; `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed) |
| Engine mutation | New autumn stand (chill restarts); pressure reduction; moisture rewrite via `src/farmbench/engine/drying.ts#estimateDrying`; spoilage removal via `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` on both sides of 365; wet-clock clearing at/below `#safeStorageMoisture` |
| Persisted state | Residual thinning, disease history, DON marking remain after paid recovery |
| Observation/alert | Post-recovery state shows residuals, not full restoration |
| Recovery action | This gate's subject: each recovery charged once; no free vernalization or grade restoration |
| Buyer/disposal gate | Recovered lots settle from persisted grade (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) |
| Ledger/NAV settlement | Autumn and spring charges post once on their own side of the boundary |

Verdict: Pass
Evidence class: source-verified.
