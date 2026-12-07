# Stage 10 — Observation and alerts

**Verdict: Partially functional.** Scarcity and hazards are disclosed, but the advertised energy tariff is wrong and the surface drought figure is inconsistent between status and settlement.

## Evidence matrix

| Surface | Discloses | Symbol (file:line) | Evidence |
|---|---|---|---|
| `get_water_status` | rights limit/remaining, per-source reliability/drought/availability/capacity/cost, recommendation, window advice, winterisation, burst | `tools/registry/water.ts:111-241` | source-verified |
| Window advice | current weight, peak flag, peak stages | `engine/water-rights.ts:863` | source-verified |
| Budget view | rights/used/remaining, well LPM, window advice, winterisation, priority | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |
| Observation | water budget fields | `engine/observe.ts:969`, `:3082`; `engine/observe-alerts.ts:3004` | source-verified |
| Hazard alerts | due day, daysUntil, burst, enabling tool | `tools/registry/infrastructure.ts:563-590` | source-verified |

## Trace

The agent can see the right's remaining litres, the per-source availability factor and recommendation, and the winterisation/burst state with the next tool. Hidden scarcity would be a high-severity friction finding; here scarcity is disclosed, but the *surface* availability shown (possibly 0) does not match what settlement will actually allow (75% capacity) — see RS-01.

## Findings

- **RS-01 (High):** status says the surface source is unavailable under severe drought while settlement still delivers.
- **RS-04 (Medium):** `costCentsPerMl` understates the settled tariff.
- **RS-11 (Low):** the full stage-weight table is not exposed.
