# Stage 3: Thresholds — IPM scout farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Degree-day, leaf-wetness, disease-infection and economic-threshold calculations into treat/wait advice using persisted state.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `pestEpidemiologyAdvice` called from `field-work.ts:450` | source-verified |
| Provider schema / fallback | Advice fields returned in `scout_field` data | source-verified |
| Dispatcher validation | Crop profile required; no profile → no advice | source-verified |
| Handler | `tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (107-181) | source-verified |
| Engine mutation | None; advice is read-only | source-verified |
| Scheduler / Night caller | `diseaseInfectionPressure` written at Night (`agronomy.ts:1471-1472`) and read as `stand.infectionPressure` | source-verified |
| Persisted state / invariants | `infectionPressure` persisted on crop stand; catalog economics supply crop value per acre | source-verified |
| Observation / alert | `treatment` object carries `economicThreshold`, `netBenefitCentsPerAcre`, `treat` | source-verified |
| Ledger / NAV / scoring | No posting on advice; treatment cost enters economics at spray completion | source-verified |

## Positive path

With night-written infection pressure, `pestTreatmentDecision` compares preventable loss against catalog treatment cost and returns a state-based `treat` flag that the spray gate enforces.

## Negative / guard path

Below-threshold advice is persisted and `sprayThresholdBlock` refuses the booking until pressure rises or a fresh scout changes the advice.

## Exact source citations

- `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`
- `src/farmbench/engine/pests.ts#pestTreatmentDecision`, `#diseaseInfectionPressure`, `#pestDegreeDayPressure`
- `src/farmbench/engine/agronomy.ts:1471-1472`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **H-40-1 (High):** `pestDegreeDayPressure` (`pests.ts:543-561`) has no caller anywhere in `src/`; `pestEpidemiologyAdvice` computes `degreeDays` and `leafWetnessHours` for display only, then feeds `stand.infectionPressure ?? (1-quality)` into `pestTreatmentDecision` (`:142-164`). For insect pests the advertised degree-day/leaf-wetness model never changes the treat/wait decision.
- **M-40-2 (Medium):** the `(1 - quality)` fallback couples threshold advice to crop quality rather than pest pressure whenever the Night infection pass has not written `infectionPressure`. Fix: use the catalog pest profile's degree-day pressure via `pestDegreeDayPressure` as the fallback.
