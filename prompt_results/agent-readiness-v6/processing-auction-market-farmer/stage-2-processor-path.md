# Stage 2 — Processor path (partially functional)

`send_to_processing` and the older `manage_livestock action=processor_delivery` share capacity, sale gates and welfare floors; the former cannot target a herd by id.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `send_to_processing` (`tools/registry/markets.ts:1057`, `marketsToolEntries`); `manage_livestock action=processor_delivery` (`tools/livestock/registry-livestock-depth.ts:452`) |
| Reachable | Pass | source-verified | phase M/A/E; `LIVESTOCK_ONLY_TOOLS` in `tools/registry.ts` |
| Executed | Pass | source-verified | both call `livestockSaleGate`, `processorCapacityForState` and `processorDeliverySlots` |
| Effective | Pass | source-verified | species-specific pricing via catalog weight/price; `NO_DELIVERY_SLOT` when requested day lacks capacity; feedlot `NOT_READY` gate; unweighed carcass `VALIDATION_ERROR` with `manage_herd_work action:run_weigh_session` enabling tool |
| Observable | Pass | source-verified | gate codes forwarded with enabling tools and slot plan |
| Settled | Pass | source-verified | receivable booked at send, cleared at Night (stage 6) |
| Repeatable | Pass | source-verified | default pickup day `clock.day + 14`, validated >= current day |

## Trace

`send_to_processing` reads `species`, integer `headCount`, optional `pickupDay` (default +14) — but **no `herdId`**; it selects `state.livestock.findIndex(herd => herd.speciesId === species && herd.head >= headCount)` (`markets.ts:1073,1100`). Both handlers use `processorCapacityForState(state).usedToday` and `Math.max(0, dailyCapacityHead - usedToday)` with `processorDeliverySlots`, so slot capacity is genuinely shared. Caller `grade`/weight overrides are ignored; carcass grade is derived from the persisted pen.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Shared finite capacity | source-verified | `markets.ts:1165-1192`; `registry-livestock-depth.ts:559-590` |
| No herdId targeting | source-verified | `markets.ts:1073-1110` (no `herdId` read) |

Finding: PA-01. No runtime probe.
