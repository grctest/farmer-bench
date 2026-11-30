# Stage 4: Live settlement path — `corn_rootworm`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| `advancePestPressure` called from agronomy | `pests.ts#advancePestPressure`; `agronomy.ts:512` | source-verified | PASS |
| insect pressure via `fieldPestQuality` | `agronomy.ts:557-633` | source-verified | PASS |
| sclerotinia helper is dry-bean-only | `crop-completion-harvest.ts:947-959` | source-verified | PASS — not a rootworm path |
| persisted pressure consumed at harvest | `crop-completion-harvest.ts:922-941` | source-verified | PASS |

**Trace/analysis:** the live path changes persisted stand state; for host disease paths it sets `diseaseFactor`/`diseaseGrade` at harvest (`crop-completion-harvest.ts:937-941`). Sclerotinia settlement is a separate dry-bean path, not credited to rootworm. The insect profile's 25% loss band is booked as `pestEconomics` but does not multiply `settledValueFactor` (V-05). No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **live settlement**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
