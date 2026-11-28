# Stage 3 — Thresholds

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
Degree-day, leaf-wetness, disease-infection and economic-threshold calculations into treat/wait advice using persisted crop value, stage susceptibility, pressure and recent-control suppression.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | advisory tool registered once. | source-verified |
| Reachable | requires profile, stand, weather, catalog. | source-verified |
| Executed | `pestEpidemiologyAdvice` computes display values and decision. | source-verified |
| Effective | decision uses quality proxy, not degree-day model. | source-verified — H-40-1/M-40-2 |
| Observable/recoverable | advice discloses degree-days/wetness/threshold. | source-verified |
| Settled/durable | read-only; no cash. | source-verified |
| Repeatable/economical | stable advice at same state. | source-verified |

## Complete trace
- **Tool/action and schema:** field-work advisory tool.
- **Handler:** `field-work-advisory.ts#pestEpidemiologyAdvice:107`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** Night infection pass writes `stand.infectionPressure` when present.
- **Persisted state/invariants:** infection pressure persisted on stand.
- **Observation/alert:** advice surfaced.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:130-163; src/farmbench/engine/pests.ts#pestDegreeDayPressure:543 / #diseaseInfectionPressure:504 / #pestTreatmentDecision:583.

## Positive path
With persisted infection pressure, assert treat/wait follows it.

## Negative / guard path
With no infection pressure, assert degree-days drive advice (currently fails: H-40-1/M-40-2).

## Findings raised in this stage
H-40-1 (High), M-40-2 (Medium).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
