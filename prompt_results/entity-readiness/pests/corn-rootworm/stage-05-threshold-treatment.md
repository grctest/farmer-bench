# Stage 5: Economic threshold and treatment — `corn_rootworm`

Verdict: **Partially functional (cost advisory-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| `economicThresholdPressure` live | `pests.ts`; `field-work-advisory.ts:163`; `wildlife.ts:318` | source-verified | PASS |
| spray label/PHI/REI/buffer gates | `field-work.ts#spray_field:181`; `application-constraints.ts` | source-verified | PASS |
| profile cost posts to cash | `pests.ts:108` vs `field-work.ts:181` | source-verified | WARN — V-02 |
| alert crop value state-derived | `pests.ts:343,392` | source-verified | WARN — V-04 |

**Trace/analysis:** `pestTreatmentDecision` derives cost/efficacy from the profile (`pests.ts:603`), and `pestObservationAlerts` uses the fixed 100,000¢/acre crop value (V-04). The actual spray ledger charge is product/rate based (`field-work.ts:181`), so the advertised 2,600¢/ac cost is advisory-only (V-02). No caller-supplied efficacy enters settlement. No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **threshold treatment**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
