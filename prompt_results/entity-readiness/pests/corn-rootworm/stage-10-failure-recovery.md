# Stage 10: Failure modes and recovery — `corn_rootworm`

Verdict: **Fully functional (source-verified guards)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Mode | Exact source symbol | Evidence | Result |
|---|---|---|---|
| out-of-stage pressure zeroed | `pests.ts#profileForCropState:264-311`; `agronomy.ts:538-553` | source-verified | PASS |
| insufficient cash for spray | `field-work.ts#spray_field` | source-verified | `INSUFFICIENT_FUNDS` |
| label/PHI/buffer blocked | `application-constraints.ts` | source-verified | specific code |
| weather-washed spray | `agronomy.ts:602-604` (driftBlown) | source-verified | reduced deposit |
| duplicate treatment / forged efficacy | `application-constraints.ts:1516-1548`; `pests.ts:603` | source-verified | state-derived |
| no mint on failure | guard-before-write pattern | source-verified | PASS |

**Trace/analysis:** pressure is gated by `susceptibleStages`, treatment efficacy/cost are profile-derived, and duplicate same-mode passes are penalised (`resistanceFactorAfterSpray`). All codes source-verified; no runtime probe. No failed action mints a lot or cash.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **failure recovery**, the current source is fully functional at the source-wiring level: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The entity-level caveat (V-03/F03 (Degree-day band is advisory-only in the live settlement path)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
