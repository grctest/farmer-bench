# Stage 6 - Observation and alerts

Verdict: **Fully functional** (source-verified; WS-02 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Status tool | Raw state + thresholds | `get_field_status` returns `weedSeedbank` and a `weedRisk` block with stage, carryover, resistance, three-season projection and alerts | `src/farmbench/tools/registry/observability.ts` (446-490, 974) |
| Observation tail | Field block | Stage band, pressure band, row-crop flag, row spacing, hoe injury risk and next enabling tools | `src/farmbench/engine/observe-views.ts` (2940-2962) |
| Alerts | Actionable, with enabling tool | Stage alert at medium/large (`scout_field`, `settlementInput: true`) and a low advisory projection alert (`settlementInput: false`) | `src/farmbench/engine/observe-alerts.ts` (2270-2312) |
| Scouting | Pressure read | `scout_field` returns observed weed pressure, stage-derived thresholds and the weed ladder, but not the persisted seedbank value | `src/farmbench/tools/registry/field-work.ts` (874-1007) |
| Next tool | Enabling tool | `start_work_order`/`activate_work_order` for control; `scout_field` for confirmation | `observe-views.ts` (2952-2957); `observe-alerts.ts` (2277, 2298) |

## Trace

`get_field_status` is the single raw-state reader; the observation tail deliberately bands the value; `scout_field` reads the derived pressure but not the raw number. All three are state-derived, and alerts name the next tool. The banding is intentional ("never the hidden raw seedbank value", `observe-views.ts` 2951) but conflicts with the raw read in `get_field_status`.

## Findings

### WS-02 - Three surfaces disagree on seedbank disclosure (Low)

- Severity: Low (observation/surface drift). Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/observability.ts` (974); `src/farmbench/engine/observe-views.ts` (2940-2962); `src/farmbench/tools/registry/field-work.ts` (874-1007).
- Why: the raw value is exposed by one tool, hidden behind a band by the observation tail and absent from scouting, so an agent relying on scouting cannot see the number the yield and pest formulas use.
- Fix: publish the same bounded stage band plus the raw value (or a consistent quantised band) on all three surfaces, or document in `scout_field` that `get_field_status` is the raw-state reader and add it to the scouting result.
- Positive regression: scout -> status -> observation for the same field report the same stage and either all publish the raw value or all band it identically.
- Negative: an undefined seedbank remains absent/null rather than being invented as 0.

## Regression scenarios

- Positive: seedbank 0.5 -> stage `large`, alert with `scout_field`, projection present and marked advisory.
- Negative: seedbank 0.1 -> no stage alert, no projection alert, no phantom pressure.
