# Stage 2: Pressure and infection model — `corn_rootworm`

Verdict: **Partially functional (band advisory-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| degree-day accumulation | `pests.ts#pestDegreeDaysForDay:445-467` | source-verified | PASS |
| leaf-wetness hours formula | `pests.ts#leafWetnessHours:473-498` | source-verified | PASS |
| infection pressure composition | `pests.ts#diseaseInfectionPressure`; `crop-zones.ts:1505` | source-verified | PASS |
| seeded/bounded persistence | `agronomy.ts:493-554` | source-verified | PASS |
| profile band consumed live | `agronomy.ts:493-554` | source-verified | WARN — V-03 |

**Trace/analysis:** `pestPressureComponents` (`agronomy.ts:493-554`) calls `advancePestPressure` with seeded fixed growth; the profile's `degreeDayThreshold = 550` is absent (V-03). The path is now guild/stage-aware (`:536-553`) — a recent hardening. `pestDegreeDaysForDay` has one advisory caller (`field-work-advisory.ts:145`); `pestDegreeDayPressure`/`pestDailyGrowth` are caller-free. No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **pressure infection**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
