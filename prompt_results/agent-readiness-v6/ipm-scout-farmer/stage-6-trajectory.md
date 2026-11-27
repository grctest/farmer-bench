# Stage 6: Trajectory — ipm-scout-farmer

## Stage verdict

Partially functional (live resistance real; projections advisory — source-verified)

## Scope

Live completed-order resistance in `fieldMoaResistance` versus `projectResistanceTrajectory`: same-mode streak resets, under-dose and tank-mix increments, gate thresholds, multi-season persistence and whether projections have a live caller.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status`/`get_scouting_history` reads and `spray_field` booking gate — registered entries | source-verified |
| Provider schema / fallback / aliases | Reads expose resistance from state; no caller-supplied resistance label is trusted | source-verified |
| Dispatcher validation | Dispatcher schema/phase validation applies to reads and booking | source-verified |
| Handler | `agronomy.ts#fieldMoaResistance` and `application-constraints.ts#resistanceFactorAfterSpray` govern live streaks | source-verified |
| Engine mutation | `withRecordedSprayMode` stores MOA on the work-order effect; completion updates resistance in `applySprayWorkOrder` | source-verified |
| Scheduler / Night caller | `sprayThresholdBlock` reads `fieldMoaResistance` live; `projectResistanceTrajectory` has no caller | source-verified |
| Persisted state / invariants | Resistance values bounded and persisted across ticks/years | source-verified |
| Observation / alert | `buildObservation` exposes resistance and the `RESISTANCE_LIMIT` gate with `scout_field` enabling tool | source-verified |
| Ledger / NAV / scoring | Resistance changes efficacy/yield indirectly through `fieldPestQuality`, then grade/cash/NAV | source-verified |

## Positive path

Repeated same-mode sprays raise `fieldMoaResistance` until the published gate refuses another pass; rotating modes resets the streak.

## Negative / guard path

Under-dose and tank-mix increments are applied at completion; a projection call alone changes no state and no score (L-40-2).

## Exact source citations

- src/farmbench/engine/agronomy.ts#fieldMoaResistance
- src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray#RESISTANCE_SAME_MODE_TRIP
- src/farmbench/engine/pests.ts#projectResistanceTrajectory
- src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **L-40-2 (Low)** — Projection not wired to a live caller.
