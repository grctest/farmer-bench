# Stage 3 — Reserves

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `manage_livestock action=reserves`, feed/water top-ups, quality reports, freeze effects and nominal stored-feed valuation work?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_livestock` action `reserves`/`feed`/`water` (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`), `manage_water` (`livestock.ts:184`) |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` → `LIVESTOCK_ACTION_HANDLERS` (feed/water claimed first) |
| Engine | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`, `#waterFreezeFraction`, `#NOMINAL_FEED_VALUE_CENTS_PER_KG` (30), `#feedQualityFromValue` (≥90% of nominal is fully usable, floor 0.5), `#waterQualityFromTest` (nitrate >200 ppm, salinity >8 ppt discounted) |
| Mutation | Feed/water top-ups add to `feedReserveKg`/`waterReserveL` with the reserve headroom cap; direct fills above remaining headroom are rejected; drought caps credits at current-day need via `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` |
| Freeze | `waterFreezeFraction` removes up to 75% below −5 °C and all below −15 °C unless heated; usable-water calc keeps the frozen part in the physical reserve |
| Water source | `src/farmbench/engine/water-operations.ts#waterSystemStatus` + `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage` require a working source |
| Persisted state | `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `waterQuality` |
| Observation | `reserves` block in `get_herd_status`; quality alerts |
| Ledger/NAV | feed purchases post inventory/cash; stored feed is valued at nominal in reads, not re-booked |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
