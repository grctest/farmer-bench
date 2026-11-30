# Gate 07 — Recoverable at real cost — soybean

Gate statement: soybean replant, spray, drying, aeration, and disposal are reachable, bounded, charged once, with residual damage and no free value.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Replant `plant_field`; corrective spray (hive-aware timing); drying/aeration; disposal |
| Registration/availability predicate | `src/farmbench/engine/timing-curves.ts#replantTriggered` + `#replantEconomics`; `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed) |
| Engine mutation | New stand; pressure reduction; moisture rewrite via `src/farmbench/engine/drying.ts#estimateDrying`; clock clearing at/below `#safeStorageMoisture` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Residual thinning, cracked-seed dockage, grade history remain |
| Observation/alert | Post-recovery state shows residuals |
| Recovery action | This gate's subject: each recovery charged once; N credit is not re-minted by recovery |
| Buyer/disposal gate | Recovered lots settle from persisted grade (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) |
| Ledger/NAV settlement | One charge each; NAV carries residuals |

Verdict: Pass
Evidence class: source-verified.
