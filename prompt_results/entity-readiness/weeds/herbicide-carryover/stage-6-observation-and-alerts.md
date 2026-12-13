# Stage 6 - Observation and alerts

Verdict: **Fully functional** (source-verified; HC-02 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Status tool | Raw state + thresholds | `get_field_status` returns `herbicideCarryover` and a `weedRisk` block with alerts | `src/farmbench/tools/registry/observability.ts` (447, 470-478, 975) |
| Alert | Actionable with enabling tool | `HERBICIDE_CARRYOVER_HIGH` at >= 0.4, message names the decay and `get_crop_guide` | `src/farmbench/engine/observe-alerts.ts` (2328-2342) |
| Observation tail | Field state | Stage band and weed-risk fields; carryover is in the alert payload | `src/farmbench/engine/observe-views.ts` (2940-2962); `observe-alerts.ts` (2328) |
| Scouting | Discloses carryover | **Not present** in `scout_field` output | `src/farmbench/tools/registry/field-work.ts` (940-1010) |
| Next tool | Enabling tool | `get_crop_guide` for rotation choice; `advance_one_day` for the plant-back clock | `observe-alerts.ts` (2340); `field-work.ts` (358) |

## Trace

`get_field_status` publishes the raw residue and the alert threshold; the field alert repeats it with an enabling tool. `scout_field` reads pest pressure but not carryover, so an agent that scouts before planting does not see the residue that can refuse the plant order.

## Findings

### HC-02 - `scout_field` omits carryover (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/field-work.ts` (940-1010) vs `src/farmbench/tools/registry/observability.ts` (975).
- Why: the planting gate reads carryover, but the scouting surface does not publish it; the agent must call `get_field_status` separately.
- Fix: add `herbicideCarryover` (or the stage band plus `plantBackDays`) to the scouting result, or name `get_field_status` in the scouting output.
- Positive regression: scout -> status report the same carryover and required plant-back days.
- Negative regression: an undefined carryover stays absent/null.

## Regression scenarios

- Positive: carryover 0.5 -> alert present with `get_crop_guide`, status shows 0.5.
- Negative: carryover 0.1 -> no alert, no phantom value.
