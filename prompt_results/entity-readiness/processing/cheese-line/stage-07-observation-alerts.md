# Stage 7 - Observation and alerts

**Prompt claim.** Verify `get_value_added_status`, `buildObservation` and spoilage alerts disclose capacity, batches, age, shelf life and the next enabling tool (`process_value_added_batch`, a sale).

**Stage verdict: Present, with readout gaps.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Status tool exposed | `get_value_added_status` (`tools/registry/value-added-processing.ts:167-295`), phase `*`, read-only | source-verified | PASS |
| Capacity disclosed | per line `capacityKgPerDay`, `usedTodayKg` (`:212-219`) | source-verified | PASS |
| Batch age and shelf life | `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct` per batch (`:180-199`) | source-verified | PASS |
| Finished-lot price and expected revenue | `salePriceCentsPerKg`, `expectedRevenueCents`, zero when spoiled/expired (`:232-290`) | source-verified | PASS |
| Spoiled lot names a next tool | `enablingTool: 'dispose_expired_finished_good'` when spoiled (`:270-275`) | source-verified | PASS |
| Unspoiled lot names a next tool | no `enablingTool` on an ordinary finished lot | source-verified | GAP - CL-10 |
| Source lineage disclosed | no `sourceLotId` in the `finishedLots` projection (it is in `batches`) | source-verified | GAP - CL-10 (Low) |
| Observation section | `src/farmbench/engine/observe.ts:3954-3957` adds `valueAdded: valueAddedObservation(...)`; `observe-alerts.ts:2188-2203` reports counts only (lines, batches, in-flight, spoiled) | source-verified | PASS - summary is deliberately compact |
| Spoilage alert | `observe-alerts.ts#valueAddedAlerts` (`:2114-2186`) emits `value_added:spoilage` with `get_value_added_status` |
| Pending-expiry alert with deadline | `value_added:pending_expiry:<batch>`, 7-day window (`VALUE_ADDED_PENDING_EXPIRY_DAYS`, `:2113`), severity high at <= 2 days, enabling tool `sell_direct`, `deadlineDay` wrapped into a valid crop-year day (`:2158-2181`) | source-verified | PASS - the year-rollover wrap is present in current source |
| Night notices mirrored | `recordNightNotice` writes the notice and a non-payable scheduled deadline row (`value-added-processing.ts:354-395`) | source-verified | PASS |

## Trace

Observation is assembled per tick by `buildObservation`; the value-added slices come from the persisted `extendedSystems.valueAdded` seam, the inventory finished lots and the clock. Alerts are derived, never stored: `valueAddedAlerts` recomputes age from `producedYearIndex/producedDay` and the batch's own `shelfLifeDays`, so a caller cannot move a deadline. Night additionally writes durable Inbox notices for the 7-day warning and for the settled expiry, keyed by batch id.

The readout does not expose the next enabling tool for a healthy lot (process another batch or sell), and the finished-lot rows omit the batch's source lot id even though the batch record has it.

## Findings

- CL-10 (Low): status/observation readout gaps (no enabling tool on healthy finished lots, no source lineage on finished-lot rows, no line-level next action).
