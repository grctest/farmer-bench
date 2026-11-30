# Stage 3: The advisory-only trap — `corn_rootworm`

Verdict: **Partially functional (prompt premise stale)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| degree-day helpers caller-free | `pests.ts:543-564`, `:682-731` | source-verified | PASS — definitions only |
| `pestLossBand` live caller | `pests.ts#pestSettlementEconomics:423-442`; `crop-completion-harvest.ts:1075` | source-verified | STALE PREMISE — live |
| `pestTreatmentDecision` live caller | `pests.ts#pestObservationAlerts:352-404`; `observe-views.ts:2693` | source-verified | STALE PREMISE — live |
| `projectResistanceTrajectory` live | `pests.ts:815-850`; `agronomy.ts:332-338` | source-verified | STALE PREMISE — live |
| `economicThresholdPressure` live | `pests.ts`; `wildlife.ts:318` | source-verified | STALE PREMISE — live |

**Trace/analysis:** four of the five named helpers have production callers (V-01); only the degree-day helpers are genuinely advisory (V-03). This audit counts those callers as live but does not credit `lot.pestEconomics` as a lot price (V-05). A source-wide caller search was used; no runtime probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **advisory trap**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
