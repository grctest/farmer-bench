# Gate 07 — Recoverable at real cost — corn_early

Gate statement: hybrid replant, spray, drying, aeration, and disposal are reachable, bounded, charged once, and leave residual damage — including the wet-clock path.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Replant `plant_field`; fungicide order; drying/aeration; disposal |
| Registration/availability predicate | `src/farmbench/engine/timing-curves.ts#replantTriggered` + `#replantEconomics`; `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed) |
| Engine mutation | New stand; pressure reduction; moisture rewrite; `src/farmbench/engine/drying.ts#clearWetClockIfDry` now resolves `corn_early→corn` via `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` (prior stuck-clock defect resolved) |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` pauses once dry at/below `#safeStorageMoisture` |
| Persisted state | Residual thinning, 0.55-resistance disease history, dockage remain |
| Observation/alert | Post-recovery state shows residuals, not full restoration |
| Recovery action | This gate's subject: each recovery charged once; no free return to the 195 bu/ac ceiling |
| Buyer/disposal gate | Recovered lots settle from persisted grade (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) |
| Ledger/NAV settlement | One charge each (`src/farmbench/engine/ledger.ts#postLedgerEntry`); NAV carries residuals |

Verdict: Pass
Evidence class: source-verified.
