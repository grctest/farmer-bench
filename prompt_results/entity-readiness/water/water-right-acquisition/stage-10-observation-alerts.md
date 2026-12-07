# Stage 10 — Observation and alerts

**Verdict: Partially functional.** The right's limit, acres, expiry and remaining volume are visible, but the energy tariff is misstated and the stage table is partial.

## Evidence matrix

| Surface | Discloses | Symbol (file:line) | Evidence |
|---|---|---|---|
| `get_water_status` | persisted rights (limit, acres, expiry, used), remaining litres, sources, recommendation, window advice, winterisation, burst | `tools/registry/water.ts:111-241` | source-verified |
| Window advice | current weight, peak flag, peak stages | `engine/water-rights.ts:863` | source-verified |
| Budget view | rights/used/remaining, well LPM, advice, winterisation, priority | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |
| Priority advisory | seniority, curtailment risk | `engine/water-rights.ts:1993` | source-verified |
| Hazard alerts | due day, daysUntil, burst, enabling tool | `tools/registry/infrastructure.ts:563-590` | source-verified |

## Trace

The acquisition readout discloses the right's limit, acres, expiry and remaining volume from persisted state. Scarcity is not hidden.

## Findings

- **WA-03 (Medium):** advertised cost/ML omits the efficiency divisor.
- **WA-10 (Low):** the full stage-weight table is not exposed.
