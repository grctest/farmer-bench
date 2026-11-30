# Stage 7: Resistance across seasons — `corn_rootworm`

Verdict: **Fully functional (resistance live, projection advisory-turned-input)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| `resistanceFactorAfterSpray` constants | `application-constraints.ts:1516-1548` | source-verified | PASS — 2 / 0.15 / +0.05 |
| live in agronomy | `agronomy.ts:332-398` | source-verified | PASS |
| live in zoned spray | `spatial-nutrients-spray-health.ts:861` | source-verified | PASS |
| trajectory projection live seeding input | `pests.ts:815-850`; `agronomy.ts:332-338` | source-verified | PASS |

**Trace/analysis:** `fieldMoaResistance` (`agronomy.ts:315-404`) reads prior-year work orders, calls `projectResistanceTrajectory` for the season-opening factor, then applies `resistanceFactorAfterSpray` with label-derived under-dosing and booked tank-mix conflicts. The penalty reaches `fieldPestQuality` efficacy (`agronomy.ts:598-601`). Repeated same-mode sprays persist a real penalty. No stage-specific open finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **resistance seasons**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
