# Stage 11: Profit, invariants and repeatability — `corn_rootworm`

Verdict: **Not verifiable (source-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| pressure/resistance persist across year | `agronomy.ts:315-338`; `state/invariants.ts#assertStateInvariants` | source-verified | PASS |
| loss reaches scored lot | `crop-completion-harvest.ts:1037-1048,1072-1079`; `scoring.ts#scoreFarmRun` | source-verified | PARTIAL — V-05 |
| second-season host path | `pests.ts#PEST_PROFILES:99-112` | source-verified | PASS by arithmetic |
| single-seed profitability | not run | not re-probed | Not verifiable |

**Trace/analysis:** a second season on corn/corn_early preserves resistance via work-order history and pressure via seeded state. The advisory treatment cost (V-02) and unsettled loss band (V-05) prevent an honest entity-profit figure; no dispatcher probe was performed. Technical support partial; economic viability not verifiable from a source-only audit.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **profit repeatability**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
