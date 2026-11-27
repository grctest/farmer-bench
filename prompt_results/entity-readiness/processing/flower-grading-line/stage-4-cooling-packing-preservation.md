# Stage 4 — Cooling and packing quality preservation (`flower_grading_line`)

Verdict: **not functional** for the named line. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Holding inputs | `FlowerNightInput` carries `holdingTemperatureC` / `holdingRhPct` from persisted state | `engine/flower-quality.ts:118–127` |
| Decay math | `advanceFlowerQuality` applies temperature/humidity penalties, downgrades grade monotonically to cull | `flower-quality.ts:134–179` |
| Preservation | A cool (4 °C), humid (≥80%) holding pass yields `decayPerDay = 1`; warm/dry passes degrade faster | `flower-quality.ts:141–150` |
| No line stages | Neither `PROCESSING_LINES` nor `POSTHARVEST_LINES` declares cool or pack stages or a packaging cost row | `value-added-processing.ts:44–185`; `postharvest.ts:36–92` |
| No cool tool | No public tool action sets holding temperature/RH or records a pack step for the named line | registry sweep (source-verified) |

## Complete trace

- **Public tool/action**: absent. Nearest actions are `process_value_added_batch` and `process_harvest_lot`, which apply a flat shelf life only.
- **Registration/availability**: no cool/pack entry exists in any registry group.
- **Handler → engine**: none.
- **Scheduler/Night**: `advanceFlowerQuality` runs at harvest-quality night (`crop-quality.ts:1040`), not as a line stage.
- **Persisted state/invariants**: holding conditions are inputs to a pure function; no line-level holding record is written by a tool.
- **Observation**: `get_value_added_status` reports vase-life days remaining but not holding temperature/RH from a line.
- **Ledger/NAV**: no cooling energy or packaging consumable charge tied to a cool/pack step.
- **Exact fix**: add `cool` and `pack` stage handlers to a new `flower_grading_line` in `engine/value-added-processing.ts#PROCESSING_LINES`, persisting `holdingTemperatureC`, `holdingRhPct` and `packed` on the batch and calling `flower-quality.ts#advanceFlowerQuality` with those persisted values; expose them as tool actions in `tools/registry/value-added-processing.ts#valueAddedToolEntries`.
- **Positive regression**: a correct cool+pack pass keeps grade `florist_a` and vase life after several nights; a warm pass downgrades to `florist_b`/`cull`.
- **Negative regression**: a pack-only pass cannot upgrade a `cull` lot to `florist_a`.
