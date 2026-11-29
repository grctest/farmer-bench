# Stage 9 — Observation and enabling tool — flower grading line

**Stage verdict:** PASS (source-verified)

`buildObservation` reports line capacity, grade/shelf-life facts and enabling tools; downstream florist sales require graded bunches.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status facts | `tools/registry/value-added-processing.ts:98-129 + crop-animal-expansion.ts:129-186` | source-verified | PASS — profile, grade, vase life, capacity, age. |
| Sale gate requires grade | `market-channels.ts:536-588 + markets-specialty.ts:1151-1173` | source-verified | PASS — grade-based channel acceptance. |
| Alerts | `engine/observe-alerts.ts:1455-1497` | source-verified | PASS — enabling tools named. |
| Enabling tool discovery | `engine/observe.ts:3123` | source-verified | PASS — valueAddedObservation embedded. |

## Complete trace

1. Public tools: `get_value_added_status`, `get_postharvest_status`, generic observer.
2. Registration: read-only, phase `*`.
3. Availability: no prerequisite beyond installed lines.
4. Engine: status derives facts from persisted lots/batches; no caller labels.
5. Recovery: rejections disclose `enablingTool` such as `hold_flowers`, `process_harvest_lot`, `sell_direct`.
6. Persistence: read-only.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
