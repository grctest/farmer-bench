# Stage 3 - Thresholds

Degree-day, leaf-wetness, disease-infection and economic-threshold arithmetic
feeding treat/wait advice from persisted state.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `pestEpidemiologyAdvice` is surfaced in the scouting report (`src/farmbench/tools/registry/field-work-advisory.ts:116`). |
| Reachable | pass | Advice needs a stand profile; forecast is omitted with a reason when inputs are short (`:276-285`). |
| Executed | pass | Pure functions compute degree days, wetness and treatment decision. |
| Effective | pass | Disease pressure is bootstrapped from weather and persisted back to the stand (see below). |
| Observable/recoverable | pass | `pressureSource`, `advisoryOnly`, `economicThreshold`, `treatment` and `forecastUnavailableReason` are returned. |
| Settled/durable | pass | `infectionPressure` persists in crop-stand telemetry. |
| Repeatable/economical | not verifiable | No runtime comparison of threshold versus calendar spray. |

## Trace

- Public tool/action and schema: scouting report block inside `scout_field_visit`/`scout_field` and `get_field_status`.
- Registration/availability: read block, no separate tool.
- Handler: `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (`:116`).
- Engine mutation: Night agronomy writes `infectionPressure` telemetry (`src/farmbench/engine/agronomy.ts:1973-1975`) from `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1645-1658`).
- Scheduler/Night caller: agronomy Night tick (`src/farmbench/engine/agronomy.ts:1546-1561`).
- Persisted state/invariants: `stand.infectionPressure`; consumed by scouting truth (`src/farmbench/engine/scouting.ts:81`) and quality (`src/farmbench/engine/agronomy.ts:1610-1613`, `:1669`).
- Observation/alert: `pestObservationAlerts` (`src/farmbench/engine/pests.ts:634`); spray-window alerts (`#cropSprayWindowAlert`, `:1294`).
- Ledger/NAV: none in the model itself; treatment decisions feed stage 4.
- Source symbol: `src/farmbench/engine/pests.ts#diseaseInfectionPressure` (`:869`), `#pestDegreeDayPressure` (`:905`), `#pestAdvisoryPressure` (`:925`), `#pestTreatmentDecision` (`:963`).
- Evidence class: source-verified.

## Notes

`pestDegreeDayPressure` is not dead: it is called by
`pestAdvisoryPressure` (`src/farmbench/engine/pests.ts:936`), by the scouting
forecast (`src/farmbench/tools/registry/field-work-advisory.ts:232`) and by an
observation alert (`src/farmbench/engine/observe-alerts.ts:1930`). The
"still open H-40-1" note in the prompt is therefore stale relative to current
source; see findings F-40-5. Disease pressure also reaches the stand through
`diseaseInfectionPressure` in `crop-zones`, not only through the advisory path.
