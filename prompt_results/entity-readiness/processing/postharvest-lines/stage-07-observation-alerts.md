# Stage 7 - Observation and alerts

**Prompt claim.** Verify `get_value_added_status`, `buildObservation` and spoilage alerts disclose capacity, batches, age, shelf life and the next enabling tool (`process_value_added_batch`, a sale).

**Stage verdict: Present (via the post-harvest readout and the shared graded-lot alert).**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Status tool exposed | `get_postharvest_status` (`crop-animal-expansion.ts:136-200`), phase `*`, read-only | source-verified | PASS |
| Capacity disclosed | `capacityRemainingKgByLine` from persisted processed kg (`:150-162`) | source-verified | PASS |
| Graded-lot age and shelf life | `gradeAgeDays`, `shelfLifeDays`, `spoiled`, `enablingTool` (`:163-197`) | source-verified | PASS |
| Enabling tool disclosed | `dispose_expired_finished_good` when spoiled, else `sell_direct` (`:188-195`) | source-verified | PASS |
| Line condition disclosed | `lines` includes `conditionPct` (always 100; PH-06) | source-verified | PASS (but dead) |
| Observation section | post-harvest alerts and views (`observe-alerts.ts:2210-2265`, `observe-views.ts:5070-5095`) | source-verified | PASS |
| Spoilage alert | `postharvestAlerts` reports a spoiled graded lot with disposal tool (`observe-alerts.ts:2230-2255`) | source-verified | PASS |
| Capacity-exhausted alert | `postharvest:<line>:capacity` with `process_harvest_lot` (`observe-alerts.ts:2225-2235`) | source-verified | PASS |

## Trace

`get_postharvest_status` reads `extendedSystems.postharvest` and the inventory graded lots; remaining capacity is `profile capacity - today's processed kg per line`. Alerts are recomputed each tick from persisted stamps. The status readout is complete for the post-harvest seam (capacity, age, shelf life, spoilage, next tool).

## Findings

None specific to observation (PH-06 covers the dead condition field).
