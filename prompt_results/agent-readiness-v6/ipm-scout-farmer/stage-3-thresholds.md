# Stage 3 — Thresholds (IPM scout farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
Degree-day, leaf-wetness, disease-infection and economic-threshold calculations into treat/wait advice using crop value, stage susceptibility, current pressure and recent-control suppression from persisted state.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_field_status`, advisory info tools registered once. | source-verified |
| Reachable | Advisory requires profile/weather/stand inputs from state. | source-verified |
| Executed | `pestEpidemiologyAdvice:107` computes degree-days (`:145-150`) and leaf wetness (`:137-144`) for display. | source-verified |
| Effective | Advice feeds `stand.infectionPressure ?? (1-quality)` to `pestTreatmentDecision:583`; advertised degree-day model has no caller (H-40-1, M-40-2). | source-verified |
| Observable/recoverable | Advisory discloses today/accumulated degree-days, wetness and threshold. | source-verified |
| Settled/durable | Infection pressure persisted by Night pass; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Advisory is read-only; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_field_status`, advisory reads (`pestEpidemiologyAdvice` in `field-work-advisory.ts:107`).
- **Registration/availability:** field-work-advisory/info registry; `TOOL_REGISTRY:579`.
- **Handler:** advisory handlers.
- **Engine mutation:** none in advisory; Night writes `stand.infectionPressure` via `diseaseInfectionPressure:504`.
- **Scheduler/Night caller:** Night disease pass is live; `pestDegreeDayPressure:543` is **not** called anywhere.
- **Persisted state/invariants:** stand pressure/GDD; `assertStateInvariants:115`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** none.
- **Exact symbols:** `src/farmbench/tools/registry/field-work-advisory.ts:107,137,145,153,157,163`; `src/farmbench/engine/pests.ts:504,543,583`; `src/farmbench/engine/application-constraints.ts:1527`.

## Positive path
Night writes infection pressure; assert advice uses the persisted pressure and flips to treat above threshold.

## Negative / guard path
No pressure written: advice falls back to `(1-quality)`. Current behavior fails the IPM claim that degree-days drive treatment (H-40-1/M-40-2).

## Findings raised in this stage
H-40-1 (High), M-40-2 (Medium).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — H-40-1, M-40-2 remain open in current source. Current relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Historical stage analysis above is retained; no runtime probe was run.
