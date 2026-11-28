# Stage 3 — Housing and stocking — welfare-premium farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_herd_guide` | phase `*`, read | housingToolEntries | reads `HOUSING_GUIDE_MATRIX` | none | capacity and fence/water requirements | source-verified |
| `create_housing`, `move_herd`, `assign_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock` | M/A/E, ids and acres | housingToolEntries | `checkHousingCapacity`, `stockingDensityAuHa`, `grazingDaysAvailable` persisted | Night pasture/rest and condition/mortality effects | 21-day rest and residual limits observable | source-verified |

## Complete trace

Capacity, failed-barn headroom, fence/water gates, 21-day paddock rest, residual limits and stocking-density pressure feed `herdWelfare` through live tick callers. The stale 'dead helpers' header comment (WP-05) is documentation drift only.

## Findings raised in this stage

- **WP-05 (Low) — stale header comment.**
