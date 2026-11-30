# Gate 5 — Persistent (corn_early)

Hybrid stand failure, seedbank, pathogen pressure and lot condition survive their documented boundaries; no year rollover silently re-aliases or heals the hybrid.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_observation`, `get_inventory` are phase `'*'`, so day 365/730 hybrid state is observable. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Registration/availability predicate | Read tools always available; no rollover handler clears crop state. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `endPhase`/`runTick` do not rebuild fields at year boundary; `buildStartingState` is only the opening constructor. | `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | `advanceWeedSeedbank` carries seedbank; `refinedRotationQualityFactor` reads last four seasons with `ROTATION_INTERVAL_YEARS.corn_early = 1`; `advanceStoredCropQuality` regrades lots in place capped at 0.95. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Scheduler/Night caller | `runNightDomainPasses` keeps owner-only fields advancing; night storage/quality passes age the hybrid lot. | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | `cropStand.cropId = corn_early`, GDD target 1250, field history, seedbank, pathogen pressure, lot moisture/grade and debts persist across ticks and years. | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation/alert | `projectWeedSeedbank` and storage risk readouts disclose carried-over pressure and lot condition. | `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Paid weeding/lime/dry mutates persisted state; history is retained. | `src/farmbench/engine/soil.ts#applyLime`, `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` |
| Buyer/disposal gate | Carried hybrid lot still faces `effectiveGradeForLot` and `settledLotPriceCents`; a standing unharvested hybrid is marked by `growingCropValueCents`, never minted to grain or straw. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` |
| Ledger/NAV settlement | Ledger/event rows hash-verified on read; `scoreFarmRun` recomputes NAV from terminal state. | `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Year-boundary assertions (source-derived): at days 365/730 a failed hybrid stand is not healed, its GDD target stays 1250, compaction/seedbank/pathogen pressure persist, lot moisture/grade persist, and an unharvested hybrid past Oct 15 becomes no phantom grain or straw lot or cash. `calibratedPlantingCropForCrop` aliasing affects only the timing factor, not identity or persistence.

Verdict: Fully functional
Evidence class: source-verified
