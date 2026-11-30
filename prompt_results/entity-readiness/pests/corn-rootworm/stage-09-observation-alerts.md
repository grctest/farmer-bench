# Stage 9: Observation and alerts — `corn_rootworm`

Verdict: **Partially functional (fixed crop value)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| `scout_field` exposure | `field-work.ts#scout_field`; `field-work-advisory.ts:107-180` | source-verified | PASS |
| threshold alert with enabling tool | `pests.ts#pestObservationAlerts:352-404`; `observe-views.ts:2693` | source-verified | PASS |
| threshold crop value state-derived | `pests.ts:343,392` | source-verified | WARN — V-04 |
| stage window disclosed | `pests.ts:111`; `field-work-advisory.ts` | source-verified | PASS |

**Trace/analysis:** `pestObservationAlerts` names the profile and `enablingTool = spray_field` and reaches the observation tail (`observe-views.ts:2693`) with severity based on pressure. The alert threshold uses the fixed 100,000¢/acre crop value (V-04), so it can differ from the host crop's real economics. No hidden outbreak. No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **observation alerts**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
