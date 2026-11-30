# Gate 5 — Persistent (oats)

Failed stands, seedbank, pathogen pressure, grain/straw lot condition and debts survive tick, phase and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Persistence is passive: no public tool deletes stands, seedbank, pressure, lots or ledger at rollover. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No rollover predicate clears oats state; `runTick` carries `yearIndex` forward without a healing pass. | `src/farmbench/engine/tick.ts#runTick` |
| Handler | Rollover is a clock increment, not a completion handler; nothing in `applyCropWorkOrderCompletion` fires at day 365. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `advanceCropStandTick` appends quality history without clearing stage/GDD; seedbank/pathogen/lot clocks only advance, never reset. | `src/farmbench/engine/phenology.ts#advanceCropStandTick`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | Night close + `assertStateInvariants` validate quantities at the boundary; no silent-heal pass exists. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Persisted state | Failed stands, compaction, `weedSeedbank`, pathogen pressure, lot moisture/grade (32 lb/bu basis), receivables and debts all survive day 365 and into season two; an unharvested nurse crop or grain stand mints no phantom inventory. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Observation/alert | Post-boundary `buildObservation` still reports carried stand/lot/liability state with the same ids. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Debts and field history remain actionable next season (paid replant/rotation/aeration); nothing is forgiven by the calendar. | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Lots carried across the boundary keep grade/moisture/mould; sale reads the carried truth. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Ledger/NAV persist across the boundary and snapshot reload (`run_id, tick, state_hash` dedup); no double-post on replay. | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified
