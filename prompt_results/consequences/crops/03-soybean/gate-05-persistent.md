# Gate 5 — Persistent (soybean)

Seedbank, pathogen pressure, the N credit, lot condition and debts survive documented tick, phase and crop-year boundaries with no silent reset or phantom credit.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_observation`, `get_inventory` are phase `'*'`, so day 365/730 rotation state is observable. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Registration/availability predicate | Read tools always available; no year-boundary handler clears field history or soil N. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `endPhase`/`runTick` do not rebuild fields at rollover; `buildStartingState` is only the opening constructor. | `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | `advanceWeedSeedbank` carries seedbank; `refinedRotationQualityFactor` reads last four seasons (`ROTATION_INTERVAL_YEARS.soybean = 1`); the banked N stays in soil pools until successor uptake; `advanceStoredCropQuality` regrades lots in place capped at 0.95. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Scheduler/Night caller | `runNightDomainPasses` keeps owner-only fields advancing; night quality/storage passes age soybean lots. | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Soil N/seedbank/pathogen pressure, field history, lot grade/moisture, apiary contracts and debts persist across ticks and years. | `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation/alert | `projectWeedSeedbank` and `grainStorageRiskReadout` disclose carried seedbank and lot condition. | `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Paid weeding/lime/drying changes persisted state without rewriting history. | `src/farmbench/engine/soil.ts#applyLime`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Buyer/disposal gate | Carried lot still faces `effectiveGradeForLot`; standing unharvested soybean is marked by `growingCropValueCents`, never phantom inventory or a phantom credit. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` |
| Ledger/NAV settlement | Ledger rows hash-verified on read; `scoreFarmRun` recomputes NAV from terminal state. | `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Year-boundary assertions (source-derived): at day 365/730 a failed soybean stand is not healed, seedbank/pathogen pressure persist, the 40 lb/ac N credit remains in soil until a successor draws it, lot moisture/grade persist, and an unharvested stand past Nov 15 becomes no phantom inventory, cash or credit. Consecutive soybean does not mint a second N credit.

Verdict: Fully functional
Evidence class: source-verified
