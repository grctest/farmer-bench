# Stage 1 - Orientation

## What works (source-verified)

- Daily weather carries tMax and precipitation, so hot and wet months are visible in the forecast.
- `get_herd_status` publishes health, condition, withdrawal, welfare band and the herd detail; `get_herd_health_status` adds programme due work.
- Parasite programme status is readable through `manage_livestock action: parasite_status` (`registry-livestock-parasites.ts` line 354: footbath rotation id, last footbath, fly window, FEC).
- Shearing status is readable from the herd record (`woolLastShearYearIndex`, `shearReliefActive`).

## Gaps for an agent

- The fly window id, fly-season state and lameness score are not published per herd before penalties fire; the agent sees health loss after the fact (Medium).
- The footbath interval (`FOOTBATH_INTERVAL_DAYS`) and fly-control window (`FLY_WINDOW_DAYS` 90) are engine-internal (Low).

## Verdict

**Exposed and functional** for raw state.
