# Stage 07 — Observation and alerts — postharvest lines

**Stage verdict:** Fully functional (source-verified)

`get_postharvest_status` discloses line capacity and graded-lot age; `postharvestAlerts` emits capacity and dated shelf-life alerts with enabling tools.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status capacity/age | `tools/registry/crop-animal-expansion.ts:149-183` | source-verified | PASS — remaining kg + gradeAgeDays. |
| Capacity alert | `engine/observe-alerts.ts:1460-1472` | source-verified | PASS — enables process_harvest_lot. |
| Shelf-life alert | `engine/observe-alerts.ts:1473-1495` | source-verified | PASS — enables sell_direct. |
| Observation wiring | `engine/observe-views.ts:2690` | source-verified | PASS — postharvestAlerts in buildObservation views. |

## Complete trace

1. Public tools: `get_postharvest_status` (read-only) and the generic observer.
2. Registration: status entry phase `*`.
3. Engine: age computed from persisted gradedAt stamps and the current clock.
4. Alerts: specific codes/messages with `enablingTool` for capacity and expiry.
5. Recovery: stock out, wait for next day or sell now; all non-destructive.
6. Persistence: read-only tools do not mutate state.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **observation and alerts**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
