# Gate 1 — Triggerable and reachable (combines and headers)

Every omission, delay, mismatch, rock, breakdown, contamination, fire/spill and safety case for all four assets is reachable through public harvest, configuration, maintenance or Night paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Harvest work orders bind combine plus header with mismatch check | `src/farmbench/tools/registry-work-order-harvest.ts` (imports `headerMismatchAtOrder`) |
| Registration/availability | Header/crop compatibility refused before binding | `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop`, `src/farmbench/engine/machinery.ts#headerCoversCrop` |
| Handler | Power/capability/header-scope validation with explicit code | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (`IMPLEMENT_INCOMPATIBLE`) |
| Engine mutation | Header mismatch outcome and rotor/cracked loss computed at harvest | `src/farmbench/engine/harvest.ts#headerMismatchAtOrder`, `#headerMismatchOutcome` (committed-artifact), `src/farmbench/engine/machinery.ts#combineRotorLossPct`, `#crackedGrainDockPct` |
| Scheduler/Night caller | Night applies combine loss and calibration consequences; fire/spill settle | `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (local), `#applyCalibrationConsequences` (local), `#settleMachineSpills` (local) |
| Persisted state | Combine settings windows bound rotor/fan/sieve inputs | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` (committed-artifact) |
| Observation/alert | Rock ingestion outcome names damage and downtime | `src/farmbench/engine/harvest.ts#rockIngestionOutcome`, `#ROCK_INGESTION_DAMAGE_CENTS`, `#ROCK_INGESTION_DOWNTIME_DAYS` |
| Recovery action | Unload, repair, clean, custom harvest reachable as public tools | `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`, `#cleanImplementToolEntry` |
| Buyer/disposal gate | Wrong header/crop refused with explicit code at order build | `src/farmbench/tools/registry-work-order-harvest.ts` mismatch refusal (`IMPLEMENT_INCOMPATIBLE` pattern) |
| Ledger/NAV settlement | Harvest completion posts lots through ledger/scoring | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#postHarvestLedger` (committed-artifact) |

Verdict: Holds.
Evidence class: source-verified.
