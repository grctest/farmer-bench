# Gate 10 — Repeatable and economical

A second sunflower season (two-year rotation) must terminate without harness faults, with guard paths failing safely and support cost separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `end_phase`, `end_day`, `reflect`, `advance_one_day`; second-season `plant_field`. | `tools/registry/clock.ts#clockToolEntries`, `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Reflection admits only memory/read tools; `availableToolsForState` filters by phase. | `tools/registry.ts#availableToolsForState`, `tools/registry.ts#providerVisibleTools` |
| Handler | `reflect` returns a preview; dispatcher owns the phase transition and clamps sleeps to horizon. | `runner/dispatcher.ts#invokeToolCore`, `runner/dispatcher.ts#clampSleepToHorizon` |
| Engine mutation | `endPhase` short-circuits on bankruptcy/death; `runTick` throws on a missing/extra system set. | `engine/facade.ts#endPhase`, `engine/tick.ts#runTick` |
| Scheduler/Night caller | `autoResumeDecision` preserves resumable orders across rollover. | `engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Four-season `fieldHistory`, `ROTATION_INTERVAL_YEARS.sunflower = 2`, inventory and receivables carry forward. | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `engine/field-history.ts#rotationAcceptance` |
| Observation/alert | `get_field_status` publishes rotation and legacy; alerts carry enabling tools. | `tools/registry/observability.ts#observabilityToolEntries`, `engine/observe.ts#buildObservation` |
| Recovery action | Replant and protest paths remain bounded in the second season. | `engine/timing-curves.ts#replantEconomics`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Unsigned sunflower lot settles at 0.8x; verified graded lots settle at catalog truth. | `engine/timing-curves.ts#contractSettlementMode`, `engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Published reference year is unprofitable on seeds 1/2/3; technical support is reported separately. | `docs/reference/scripted-year-baseline.json`, `engine/scoring.ts#scoreFarmRun` |

Two-year sunflower rotation is representable: `ROTATION_INTERVAL_YEARS.sunflower = 2` and `refinedRotationQualityFactor` charges a consecutive-haircut plus Sclerotinia host pressure if sunflower follows dry bean too closely. `MULCH_BONUS_CROPS` includes sunflower for the stubble/mulch leg. Guard paths fail safely: an unknown crop id is rejected at `CROP_IDS`, a missing system set throws in `runTick`, and a caller-supplied price cannot enter settlement.

Economic result is **not verifiable** from source alone: the committed artifact marks all three seeds unprofitable, and per-enterprise margin for sunflower with hives versus without was not re-measured. Support cost (tool plumbing and alerts) is therefore reported separately from economic viability.

Verdict: Partially functional. Evidence class: source-verified with committed-artifact economics.
