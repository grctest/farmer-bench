# Gate 7 — Recoverable at real cost (sugar beet)

Replant, re-schedule, re-lift, clamp sale, sort, feed diversion and next-season plow are reachable and charged once, but clamp protection has no paid path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Replant, harvest, sale and diversion verbs accept the affected field/lot ids. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Recovery verbs share the standard availability predicates; no free-recovery bypass. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` routes recovery orders through the same validated handlers. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Replant rewrites the stand with fresh seed cost; re-lift and sorting act on persisted lots without restoring sucrose. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` |
| Scheduler/Night caller | Completion hook settles recovery once; duplicate completion is idempotent. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Persisted state | Residual damage (lower sucrose, higher tare, rotation history) remains after recovery. | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` |
| Observation/alert | Post-recovery alerts reflect the residual, not the original, state. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | MISSING — paid clamp-protection (cover/frost-guard) action: no work order located that improves `storageQuality` for a charge. | MISSING — clamp-protection work order |
| Buyer/disposal gate | Diverted lots settle through the fallback/feed path at grade truth. | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Seed, N, fuel, clamp, freight and tare/shrink charges post once; no free value restoration. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional
Evidence class: source-verified
