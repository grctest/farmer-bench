# Stage 3: Thresholds — ipm-scout-farmer

## Stage verdict

Partially functional (live engine decision real; several models advisory — source-verified)

## Scope

Degree-day, leaf-wetness, disease-infection and economic-threshold calculations into treat/wait advice using crop value, stage susceptibility, pressure and recent-control suppression.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `pestEpidemiologyAdvice` advisory helper and `get_profit_levers`/scouting reads; no dedicated threshold mutation tool | source-verified |
| Provider schema / fallback / aliases | Advice reads cropId/stage/pressure values from state, not caller-supplied prices | source-verified |
| Dispatcher validation | Dispatcher applies to the calling read tools; advice itself is computed in the handler | source-verified |
| Handler | `field-work-advisory.ts#pestEpidemiologyAdvice` → `leafWetnessHours`, `pestDegreeDaysForDay`, `pestTreatmentDecision` | source-verified |
| Engine mutation | `pests.ts#diseaseInfectionPressure` writes `infectionPressure` to the field Night; `agronomy.ts#pestPressureComponents` supplies live components | source-verified |
| Scheduler / Night caller | Night pest pass is called by the agronomy system; advice is computed at scout time | source-verified |
| Persisted state / invariants | Infection pressure and crop catalog values are persisted/validated | source-verified |
| Observation / alert | `buildObservation` publishes pressure, leaf wetness and treatment advice with enabling tools | source-verified |
| Ledger / NAV / scoring | No direct posting from advice; treatment changes later spray inventory/residue and yield/lot value | source-verified |

## Positive path

A scout on a susceptible stage with pressure above the profile's economic threshold records `treat:true`; below it records `treat:false`, and the spray gate refuses booking.

## Negative / guard path

A crop with no profile yields no advice; advisory-only `pestDegreeDayPressure`/`pestLossBand`/`projectResistanceTrajectory` do not change settlement (L-40-2).

## Exact source citations

- src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice
- src/farmbench/engine/pests.ts#pestTreatmentDecision#diseaseInfectionPressure
- src/farmbench/engine/agronomy.ts#pestPressureComponents

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **L-40-2 (Low)** — Projection helpers have no live caller.
