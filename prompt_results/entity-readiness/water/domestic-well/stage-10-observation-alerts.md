# Stage 10 — Observation and alerts

**Verdict: Partially functional.** Most state is disclosed, but the advertised energy tariff is wrong and the full stage-weight table is hidden.

## Evidence matrix

| Surface | Discloses | Symbol (file:line) | Evidence |
|---|---|---|---|
| `get_water_status` | rights limit/remaining, per-source reliability/drought/availability/capacity/cost, recommendation or blocked reason, per-field window advice, winterisation, burst and repair deadline | `tools/registry/water.ts:111-241` | source-verified |
| `irrigationWindowAdvice` | current weight, in-peak flag, peak stages | `engine/water-rights.ts:863` | source-verified |
| `fieldWaterBudgetView` | rights/used/remaining ML, well LPM, last irrigation, window advice, winterisation, priority advisory | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |
| `buildObservation` | field water budget fields | `engine/observe.ts:969`, `:3082`; `engine/observe-alerts.ts:3004` | source-verified |
| Winterisation/burst alerts | due day, daysUntil, burst active/until, enabling tool | `tools/registry/infrastructure.ts:563-590` | source-verified |
| Priority advisory | seniority + curtailment risk from persisted `priorityYear` | `engine/water-rights.ts:1993` | source-verified |

## Trace

The agent can read the right's remaining litres, the drought severity and per-source availability, the current stage weight, and the winterisation/burst state with the next enabling tool. Hidden scarcity would be a high-severity friction finding; here scarcity is disclosed.

## Findings

- **DW-03 (Medium):** `costCentsPerMl` understates the settled energy cost by the 0.65 efficiency divisor.
- **DW-09 (Low):** the full stage-weight table is not exposed; only the current stand's weight/peak stages are.
