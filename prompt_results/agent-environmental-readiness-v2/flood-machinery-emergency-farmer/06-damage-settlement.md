# Stage 6 — Damage settlement

Question: is flood damage applied to equipment and cold stores and reflected in NAV?

## What works

- **source-verified** `applyFloodAssetExposure` lowers machine `condition` and recomputes `resaleValueCents`, lowers structure condition through `applyStructureConditionWrite`, records `lastFloodDamageEventId`/year, and applies `COLD_STORE_FLOOD_DAMAGE_FACTOR` (0.5) to cold stores with a further 0.5 protection factor when sandbagged.
- **source-verified** structure condition and resale feed the NAV structures bucket, and machine resale feeds the machinery bucket; the write-down therefore reaches scoring.
- **source-verified** the exposure is bounded: `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15) plus `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` (10) of extra drainage-runoff damage.

## Gaps

- Once per event id and only on one Night, as above; a protected structure is cleared after the exposure night even if the flood continues.
- No insurance or disaster-aid path is opened by the damage itself; the agent must file separately and there is no linkage from the damaged asset ids to the aid documents.

## Fix

- Persist the damaged asset ids on the incident and publish them with a disaster-aid enabling path (`file_disaster_aid`).
