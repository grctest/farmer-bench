# Gate 7 — Recoverable at real cost (cover mix)

Late termination, mowing, grazing, residue management and re-seed are reachable and charged once, but the grazing and residue-removal outcomes are only partially confirmed.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late-terminate, mow, graze, residue and re-seed verbs accept the affected field ids. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Recovery verbs share the standard availability predicates; no free-recovery bypass. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` routes recovery orders through the same validated handlers. | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Engine mutation | Late termination kills the stand with residual seed-set loss; re-seed restarts biomass with fresh cost. | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | Completion hook settles recovery once; duplicate completion is idempotent. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Persisted state | Residual damage (escaped seedbank, lost N/quality/weed benefit, delayed follower) remains after recovery. | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` |
| Observation/alert | Post-recovery alerts reflect the residual, not the original, state. | `src/farmbench/engine/intercropping.ts#intercropAlerts` |
| Recovery action | PARTIAL — premature-grazing and residue-removal loss outcomes: `grazeCoverCrop` is a verified handler but the no-N-credit forfeit caller is unconfirmed; no residue-removal settlement caller was confirmed. | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` |
| Buyer/disposal gate | No sale revenue exists to reconcile; recovery never mints a lot. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed, labour and the single service credit post once; recovery charges post once. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |

Verdict: Partially functional
Evidence class: source-verified
