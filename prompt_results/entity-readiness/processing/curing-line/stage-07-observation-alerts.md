# Stage 7 - Observation and alerts

**Prompt claim.** Verify `get_value_added_status`, `buildObservation` and spoilage alerts disclose capacity, batches, age, shelf life and the next enabling tool (`process_value_added_batch`, a sale).

**Stage verdict: Present, with readout gaps.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Status tool exposed | `get_value_added_status` (`tools/registry/value-added-processing.ts:167-295`), phase `*`, read-only | source-verified | PASS |
| Capacity | `capacityKgPerDay`, `usedTodayKg` (`:212-219`) | source-verified | PASS |
| Batch age/shelf life | `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct` (`:180-199`) | source-verified | PASS |
| Price/expected revenue | `salePriceCentsPerKg`, `expectedRevenueCents` (`:232-290`) | source-verified | PASS |
| Spoiled lot next tool | `dispose_expired_finished_good` (`:270-275`) | source-verified | PASS |
| Healthy lot next tool | absent | source-verified | GAP - CU-10 |
| Source lineage on finished-lot row | absent | source-verified | GAP - CU-10 |
| Observation section | `observe.ts:3954-3957` -> `valueAddedObservation` (`observe-alerts.ts:2188-2203`) | source-verified | PASS |
| Spoilage alert | `valueAddedAlerts` (`observe-alerts.ts:2114-2186`) | source-verified | PASS |
| Pending-expiry alert with valid deadline | 7-day window, `sell_direct`, wrapped deadline (`:2113`, `:2158-2181`) | source-verified | PASS |
| Durable Night notices | `recordNightNotice` (`value-added-processing.ts:354-395`) | source-verified | PASS |

## Trace

`buildObservation` adds the value-added summary each tick from persisted state; alert ages are recomputed from batch production dates and shelf life. `get_value_added_status` is the detailed readout, and Night writes durable cure-deadline, expiry-warning and settlement notices. Healthy lots and idle capacity have no explicit next-tool hint, and finished-lot rows omit their source lot.

## Findings

- CU-10 (Low): readout gaps.
