# Gate 5 — Persistent (corn)

Failed/thin stands, compaction, `weedSeedbank`, pathogen pressure, lot grade/moisture and debts survive their documented tick, phase and crop-year boundaries rather than silently resetting.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_observation` and inventory reads are phase `'*'`, so persistence is observable at day 365 and 730 through public tools. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Registration/availability predicate | Read tools are always available; mutation verbs are phase-filtered but state itself is not phase-cleared. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | No year-boundary handler deletes field history, seedbank or lot condition; `endPhase` short-circuits only on terminal bankruptcy/owner death. | `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | `advanceWeedSeedbank` carries seedbank across seasons; `refinedRotationQualityFactor` reads the last four seasons (`ROTATION_INTERVAL_YEARS` corn = 1); `advanceStoredCropQuality` regrades stored lots in place and caps cumulative loss at 0.95; `continuousCornYieldFactor` reads consecutive seasons. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/yield.ts#continuousCornYieldFactor` |
| Scheduler/Night caller | Night passes advance soil/quality/charges; `runNightDomainPasses` keeps owner-only domains advancing; state is not rebuilt at rollover. | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand failure, compaction uplift, seedbank, pathogen pressure, lot quality and receivables/liabilities remain in `FarmState`; `assertStateInvariants` validates on Night close. | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation/alert | `projectWeedSeedbank` and stale-lime status are published through `get_field_status`; lot storage risk is published nightly. | `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Paid reclamation (tillage/weeding/lime, drying) mutates persisted state; it does not rewrite history to a pristine value. | `src/farmbench/engine/soil.ts#applyLime`, `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` |
| Buyer/disposal gate | A carried-over lot still faces `effectiveGradeForLot` at sale; a standing mature corn stand produces no phantom lot because `growingCropValueCents` marks a stand, not inventory. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` |
| Ledger/NAV settlement | Ledger rows and score components persist through snapshots; `readLedgerRows` hash-verifies on read; NAV recomputes from terminal state. | `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Year-boundary assertions (source-derived, not probed): at day 365/730 a failed `corn` stand is not healed, `weedSeedbank` and `infectionPressure` persist, compaction uplift persists, lot moisture/grade persist and an unharvested mature stand contributes `growingCropValueCents` (or remains standing) — never a minted grain lot or cash entry. No source path resets these at rollover.

Verdict: Fully functional
Evidence class: source-verified
