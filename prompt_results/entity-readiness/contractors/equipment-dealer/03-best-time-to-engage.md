# Stage 3 — Best time to engage

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The dealer read is free (0¢) and immediate (0-day lag), with a published 3-day
freshness window (`ADVICE_FRESHNESS_DAYS = 3`). The tier lead time is visible
before committing: `get_machinery_status` returns catalog `leadTimeDays` for
every machine and per-owned-machine `delivered`/`availableDay`, and the
`buy_machine` response returns `leadTimeDays` and `queuePosition`. Freshness is
enforced, not assumed: `buy_machine` rejects a recommendation past its
`expiresAt` with `STALE_ADVICE`, and `get_advice` rejects an expired retained
read with `STALE_ADVICE`.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Free, immediate read | `get_advice` `source=equipment_dealer`, `topic=equipment` | Order 54; phase `*`; exact source | `visitCostCents = advisedVisitCostCents(...) = 0`; `lagDays = advisedLagDays(...) = 0`; no `PendingAdviceRequest` is staged for a market/equipment read | `AdviceRead.expiresAt = current + 3 days`; request key recorded; `adviceOwnerHoursToday` +0.25 | Response publishes `costCents: 0`, `publishedLagDays: 0`, `ownerHours: 0.25`, `freshnessDays: 3`, `expiresAt`, `decisionUsable: false` | No ledger posting when the fee is 0 | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, `#ADVICE_FRESHNESS_DAYS`; `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents`, `#advisedLagDays` | source-verified |
| Lead time visible before commit | `get_machinery_status` (phase `*`) returns `equipmentCatalog[].leadTimeDays/purchasePriceCents/usedPriceCents`, per-machine `delivered`, `availableDay`, `leadTimeDays`; `buy_machine` returns `leadTimeDays`, `queuePosition`, `delivered` | `get_machinery_status` order 43; `buy_machine` order 44, phase `M/A/E` | `get_machinery_status` reads catalog; `buy_machine` reads `equipmentLeadTimeDays(equipment)` | Machine persists `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` when > 0 | `get_machinery_status` and `buy_machine` responses; `MACHINE_DELIVERED` notice on the arrival Night tick | Purchase posts at order time (cash/loan), asset enters inventory immediately | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`, `#machineDelivered` | source-verified |
| Freshness enforced | `get_advice` with an expired `adviceReadId`/`read_id`; `buy_machine` with an expired `recommendationId` | Same tools | `staleRead` returns the expired read → `STALE_ADVICE`; `buy_machine` calls `infoNotExpired` → `STALE_ADVICE` with `enablingTool: 'get_advice'` | No mutation on the refusal | Specific rejection code and next enabling tool | No charge on the refusal | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/info-state.ts#infoNotExpired`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Same-day dedupe | Repeated `get_advice` for the same source/topic on one crop-year day | Same tool | Request key `advice:<source>:<topic>:<yearIndex>:<day>` is persisted in `adviceRequestKeys`; a repeat returns `DUPLICATE_ADVICE_REQUEST` | No second read or owner-hour charge | Clear code with `requestKey` | No charge | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | source-verified |
| Recommendation read-back | The response carries `adviceReadId`; `buildObservation` `info.adviceReads` carries the id but not the recommendation | Same tools | `get_advice` with an active `adviceReadId` does not return the stored read (only stale reads short-circuit) | n/a | Agent must retain `recommendationId`/`recommendation` from the original response | n/a | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |

## Trace

1. Before ordering, the agent calls `get_machinery_status` and reads
   `equipmentCatalog[].leadTimeDays` (0–42 days), `purchasePriceCents`,
   `usedPriceCents`, `sellerConflict`, and the per-machine `delivered` flag.
2. It calls `get_advice(sourceId: 'equipment_dealer', topic: 'equipment')`:
   free, immediate, 0.25 owner-hours, 3-day expiry, returning a persisted
   `recommendation` with `enablingTool: 'buy_machine'`.
3. `buy_machine` stamps `availableYearIndex/Day = today + leadTimeDays` (used:
   immediate) and reports `queuePosition`. Because the recommended read expires
   in 3 days, the agent must order within that window or re-read on a later day.
4. The Night machinery pass emits `MACHINE_DELIVERED` on the arrival day and
   `machineDelivered` gates binding from that day onward.

## Defects touching this stage

- **EQD-06 (Low):** the recommendation is not projected into `buildObservation`
  and an active `adviceReadId` does not return it, so an agent that trimmed its
  context cannot recover the recommendation without paying/re-blocking the same
  day's dedupe.
- **EQD-07 (Low, documentation):** the lead-time "by tier" summary is not an
  exact tier table; the live values are per catalog row.

## Evidence class

`source-verified` throughout. No runtime probe was performed.

