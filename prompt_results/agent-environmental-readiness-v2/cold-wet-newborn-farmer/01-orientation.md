# Stage 1 - Orientation

## What works (source-verified)

- Daily weather carries tMin and precipitation, and the forecast tool publishes 1-7 day bands.
- `get_herd_status` publishes head, newborn/colostrum state (`herd.colostrum.newborns`), bedding condition, shelter kind, brooder temperature and the herd detail view.
- Brooder and creep settings are persisted on the herd and settable through `manage_livestock action=microclimate` (`registry-livestock-husbandry.ts` line 1190, keys `brooderTempC`, `creepZoneWarmed`, `predatorProofed`, `airflowHours`) and housing defaults (`housing.ts#HOUSING_GUIDE_MATRIX` rows carry `defaultCreepZoneWarmed`).
- `get_herd_health_status` and the newborn alerts surface cold-wet risk.

## Gaps for an agent

- The exposure-versus-protection view is scattered across the herd record, alerts and housing reads; there is no one card (Low).
- The bedding-dry threshold the agent is judged against is not published, and differs between readers (High, stage 3).

## Verdict

**Exposed and functional** for the raw state.
