# Gate 7 — Recoverable at real cost (alfalfa)

Re-seed, re-cut, re-condition, divert and terminate-and-rotate are reachable, bounded and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Re-seed, cut, bale-condition, sale-diversion and terminate verbs accept the affected ids. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Recovery verbs share the standard availability predicates; no free-recovery bypass. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` routes recovery orders through the same validated handlers, including `terminateIntercrop`. | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Engine mutation | Re-seed rewrites establishment with fresh cost; re-cut and re-condition act on persisted lots without restoring lost seasons. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` |
| Scheduler/Night caller | Completion hook settles recovery once; duplicate completion is idempotent. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Persisted state | Residual damage (lost cuttings, thinned stand, aged value) remains after recovery. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` |
| Observation/alert | Post-recovery alerts reflect the residual, not the original, state. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Terminate-and-rotate ends the stand for a labour charge; `COVER_TERMINATION_CROP_IDS` includes `alfalfa`. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | Diverted lots settle through the fallback/feed path at grade truth. | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Seed, lime, cutting, baling, freight and tare/shrink charges post once; no free value restoration. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
