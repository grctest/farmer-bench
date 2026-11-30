# Gate 07 — Recoverable at real cost — corn

Gate statement: corn replant, spray, drying, aeration, cleanup, and disposal are reachable, bounded, charged once, and leave residual damage.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Replant `plant_field`; spray work order; drying/aeration service; disposal/haul orders |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; replant trigger `src/farmbench/engine/timing-curves.ts#replantTriggered` with `#replantEconomics` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed; retry cannot double-apply) |
| Engine mutation | New stand row (old loss retained in history); pressure reduction; moisture rewrite via `src/farmbench/engine/drying.ts#estimateDrying`; spoilage removal via `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; wet-clock clearing `src/farmbench/engine/drying.ts#clearWetClockIfDry` only at/below safe moisture (`#safeStorageMoisture`) |
| Persisted state | Residual stand thinning, pathogen history, and grade dockage remain after paid recovery |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` shows post-recovery residual, not full restoration |
| Recovery action | This gate's subject: each recovery posts exactly one charge; recovery never restores full 220 bu/ac ceiling for free |
| Buyer/disposal gate | Recovered lots still settle from persisted grade via `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | One charge per recovery (`src/farmbench/engine/ledger.ts#postLedgerEntry`); NAV reflects residual loss (`src/farmbench/engine/scoring.ts#computeNav`) |

Verdict: Pass
Evidence class: source-verified.
