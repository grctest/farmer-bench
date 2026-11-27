# Stage 9 — Observation and enabling tool (`flower_grading_line`)

Verdict: **partially functional** — adjacent readouts exist; no line-driven sale gate. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Status | `get_value_added_status` reports lines, batches, profiles, finished lots with engine price and expected revenue | `tools/registry/value-added-processing.ts:91–131` |
| Flower detail | finished lot rows include `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct`, `sourceUnit`, `enablingTool:'process_value_added_batch'` | lines 117–126 |
| Postharvest status | `get_postharvest_status` reports `flower_grading` capacity, graded lots and `enablingTool:'sell_direct'` | `tools/registry/crop-animal-expansion.ts:129–186` |
| Observation | `buildObservation` projects alerts/deadlines/opportunities | `engine/observe.ts#buildObservation` |
| Gate gap | `sell_direct`/`sell_product` do not require a graded/packed flower batch; raw cut bunches are ordinary inventory lots and can be sold without the line | `market-channels.ts:335–700`; `markets.ts:654–700` |

## Complete trace

- **Tool/schema**: read-only status tools in phase `*`; no selector for a flower line because it does not exist.
- **Availability/reachability**: status tools always visible; mutation tools require a line.
- **Execution**: none on reads.
- **Scheduler/Night**: nightly decay changes the fields the status tools show.
- **Persisted state/invariants**: reads persisted lots/batches.
- **Observation/alert**: disclosed fields enumerated above.
- **Ledger/NAV**: none at read.
- **Exact fix**: add a `get_flower_grading_status` (or extend `get_value_added_status`) row with `capacityBunches`, `gradeCounts`, `holdingTemperatureC`, `holdingRhPct`, `packedBatches`, `shelfLifeDays`, and make the florist sale actions require a packed graded lot; update `engine/observe.ts#buildObservation` and `tools/registry.ts#availableToolsForState` so the sale tool is disclosed only once a graded/packed lot exists.
- **Positive regression**: an agent sees grade counts and the next enabling tool after grading; a raw bunch sale returns `PACKED_LOT_REQUIRED`.
- **Negative regression**: a cull lot cannot be relabelled into a premium sale by observation alone.
