# Gate 5 — Persistent (winter wheat)

Stand stage, failed stands, chill hours, seedbank, pathogen pressure, grain/straw lot condition and debts survive the Day-365 boundary and later years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Persistence is passive: no public tool deletes stands, chill, seedbank, pressure, lots or ledger at rollover. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No rollover predicate clears wheat state; `runTick` carries `yearIndex` forward (`previous.day === 365 ? yearIndex + 1`). | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` |
| Handler | Rollover is a clock increment, not a completion handler; nothing in `applyCropWorkOrderCompletion` fires at day 365. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `advanceCropStandTick` rolls `day`/`yearIndex` without resetting stage, GDD, or chill; quality history is appended, not cleared. | `src/farmbench/engine/phenology.ts#advanceCropStandTick` |
| Scheduler/Night caller | Night close + `assertStateInvariants` validate quantities at the boundary; no healing pass exists. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand stage/GDD, `vernalizationHours`, failed-stand record, compaction, `weedSeedbank`, pathogen pressure, lot moisture/grade, autumn ledger entries all survive day 365; MISSING — a committed 730-day replay artifact proving the Jul 5–20 year-two harvest settles exactly once is absent and recorded in findings. | `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | Post-boundary `buildObservation` still reports the carried stand/lot/liability state with the same ids. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Debts and field history remain actionable (replant is autumn-only; a failed autumn stand cannot be spring-cured). | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Lots carried across the boundary keep grade/moisture/DON; sale reads the carried truth. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Autumn costs stay posted in year one; revenue posts in year two; snapshot reload deduplicates `(run_id, tick, state_hash)` so no double-post. | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional
Evidence class: source-verified
