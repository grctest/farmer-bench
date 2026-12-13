# Stage 7 - Observation and alerts

**Prompt claim.** Verify `get_value_added_status`, `buildObservation` and spoilage alerts disclose capacity, batches, age, shelf life and the next enabling tool (`process_value_added_batch`, a sale).

**Stage verdict: Present, with readout gaps.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Status tool exposed | `get_value_added_status` (`tools/registry/value-added-processing.ts:167-295`), phase `*`, read-only | source-verified | PASS |
| Capacity disclosed | `capacityKgPerDay`, `usedTodayKg` (`:212-219`) | source-verified | PASS |
| Batch age/shelf life | `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct` (`:180-199`) | source-verified | PASS |
| Price and expected revenue | `salePriceCentsPerKg`, `expectedRevenueCents` zero when spoiled/expired (`:232-290`) | source-verified | PASS |
| Spoiled lot names next tool | `dispose_expired_finished_good` (`:270-275`) | source-verified | PASS |
| Healthy lot names next tool | absent | source-verified | GAP - BL-10 |
| Source lineage on finished-lot rows | absent (`sourceLotId` only on batches) | source-verified | GAP - BL-10 |
| Observation section | `observe.ts:3954-3957` -> `valueAddedObservation` (`observe-alerts.ts:2188-2203`, counts only) | source-verified | PASS (compact by design) |
| Spoilage alert | `valueAddedAlerts` (`observe-alerts.ts:2114-2186`) | source-verified | PASS |
| Pending-expiry alert with valid deadline | 7-day window (`:2113`), `sell_direct`, wrapped crop-year deadline (`:2158-2181`) | source-verified | PASS |
| Durable Night notices | `recordNightNotice` (`value-added-processing.ts:354-395`) | source-verified | PASS |

## Trace

`buildObservation` adds the value-added summary each tick from the persisted seam; alerts are recomputed from batch production dates and shelf life, never stored caller values. `get_value_added_status` is the detailed readout; the Night notices are the durable record. Healthy lots and idle lines have no "next tool" hint, and the finished-lot rows omit their source lot.

## Findings

- BL-10 (Low): readout gaps (no enabling tool on healthy lots, no source lineage on finished-lot rows).
