# Stage 10 — Observation and alerts

**Verdict: Partially functional.** The window and hazards are visible; the tariff and the full weight table are not accurate/complete.

## Evidence matrix

| Surface | Discloses | Symbol (file:line) | Evidence |
|---|---|---|---|
| `get_water_status` | per-field window advice, source availability/capacity/cost, rights remaining, winterisation, burst | `tools/registry/water.ts:111-241` | source-verified |
| Window advice | current weight, peak flag, peak stages | `engine/water-rights.ts:863` | source-verified |
| Budget view | rights/used/remaining, well LPM, advice, winterisation, priority | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |
| Observation | water budget fields | `engine/observe.ts:969`, `:3082`; `engine/observe-alerts.ts:3004` | source-verified |
| Hazard alerts | due day, daysUntil, burst, enabling tool | `tools/registry/infrastructure.ts:563-590` | source-verified |

## Trace

The agent sees the current stage weight and peak stage names, the drought severity and source availability, and the winterisation/burst state with the next enabling tool. It does not see the numeric weights of other stages, and the energy cost it sees is not the settled cost.

## Findings

- **WI-07 (Medium):** full weight table hidden.
- **WI-04 (Medium):** advertised tariff omits the efficiency divisor.
- **WI-01 (High):** advertised surface availability can be 0 while settlement still delivers.
