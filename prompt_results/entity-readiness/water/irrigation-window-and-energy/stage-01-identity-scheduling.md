# Stage 1 — Identity and scheduling

**Verdict: Partially functional.** Scheduling is a real loop over the two sources and their rights, and the current stage weight is visible, but the full weight table is not.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Sources | `domestic_well` (well), `river_surface_right` (surface) | `catalog/data/water/water.json:5`, `:16` | source-verified |
| Stage weights | `IRRIGATION_STAGE_WEIGHTS` (corn 1.5/1.25, soybean 1.4, potato 1.4, …) | `engine/water-rights.ts:819` | source-verified |
| Stage weight fn | named peak else 0.7 planted/emergence, 0.5 mature/failed, 1 otherwise | `engine/water-rights.ts:839` | source-verified |
| Advice | current weight, in-peak flag, peak stages | `engine/water-rights.ts:863` | source-verified |
| Status exposure | per-field `windowAdvice` only | `tools/registry/water.ts:219` | source-verified |
| Sensor scheduling | `schedule_irrigation` from noisy moisture | `tools/registry/crop-animal-expansion.ts:296` | source-verified |
| Irrigation booking | `irrigate_field` | `tools/registry/field-work.ts:452` | source-verified |

## Trace

The agent reads `get_water_status` (window advice), the sensor-based `schedule_irrigation`, or `inspect_pivot`; it then books `irrigate_field` (or lets `schedule_irrigation` book it), which creates an `irrigate_run` work order gated by the shared feasibility/setback check. Settlement applies the stage weight. The agent can see the current weight but not the numeric weights of other stages.

## Findings

- **WI-07 (Medium):** the full table is not exposed.
- **WI-11 (High):** the stage used at settlement can be supplied by the caller rather than read from the stand.
