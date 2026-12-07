# Stage 5 - Health and biosecurity

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Reportable pathogens | `SWINE_REPORTABLE_PATHOGENS = ['asf','prrs']`; `CALIBRATED_DISEASE_RESPONSE.asfSwine = { standstillMiles: 3, traceBackLockDays: 30 }` (`src/farmbench/engine/livestock-reportable.ts`, `calibrated-livestock.ts`) | source-verified |
| Standstill/trace-back | `#insideStandstillRadius`, `standstillDaysFor`, persisted on `herd.disease`; `livestockSaleGate` returns `STANDSTILL_BLOCK` | source-verified |
| Treatment/withdrawal | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining` | source-verified |
| Disease | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Feed hazard | `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor(hazardPpb, tolerancePpb)`: at tolerance factor 1, above tolerance linearly to 0 - a real DON refusal factor rather than an alert | source-verified |
| Quarantine | bought herd quarantine seam (`BOUGHT_HERD_QUARANTINE_DAYS = 14`, max 90) | source-verified |
| No self-certification | disease state comes from the engine, not a caller flag | source-verified |

## Findings

None new. SW-01 (ASF/PRRS standstill) is resolved in current source, matching the prompt note.
