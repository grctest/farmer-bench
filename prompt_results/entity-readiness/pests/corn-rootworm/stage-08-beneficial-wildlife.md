# Stage 8: Beneficial and wildlife interaction — `corn_rootworm`

Verdict: **Fully functional (generic wiring)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| beneficial suppression live | `beneficials.ts#cropRelevantBeneficialSuppression:320-342`, `#beneficialSuppression:273,332,339` | source-verified | PASS |
| beneficial factor consumed by quality | `agronomy.ts:451`; `field-work.ts:1380` | source-verified | PASS |
| wildlife floor live | `wildlife.ts#wildlifeFieldFactor:320`; `agronomy.ts:1153` | source-verified | PASS |
| `beneficialFieldFactor` advisory | `beneficials.ts:268-288` | source-verified | PASS — read only |

**Trace/analysis:** `cropRelevantBeneficialSuppression` is called in `agronomy.ts:451` and `field-work.ts:1380`; `beneficialFieldFactor` remains a read-only scouting helper. `economicThresholdPressure` also feeds `wildlife.ts:318`. No caller label can invent a suppression benefit. Generic wiring is live for corn/corn_early hosts; no stage-specific open finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **beneficial wildlife**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
