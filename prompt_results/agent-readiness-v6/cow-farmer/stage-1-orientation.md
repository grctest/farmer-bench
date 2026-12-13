# Stage 1 - Orientation

Question: can the agent see calving dates, lactation stage, care-due reasons, feed cover,
manure standing and the next enabling tool before acting?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Herd overview | `get_herd_status` | generated livestock tool (condition, reserves, cover days, BCS, withdrawal, standstill, alerts) | `src/farmbench/tools/registry/foundation.ts:137-170` | source-verified (registration) |
| Health status | `get_herd_health_status` | herd-health registry entry | `src/farmbench/tools/registry/herd-health.ts:137` | source-verified (registration) |
| Reproduction status | `get_advanced_reproduction_status` | sync/embryo status | `src/farmbench/tools/registry/advanced-reproduction.ts:91` | source-verified (registration) |
| Forage status | `manage_forage status` | forage work-order registry | `src/farmbench/tools/registry-work-order-forage.ts:38` | source-verified (registration) |
| Profit levers | `get_profit_levers` | validated opportunities + prerequisites | `src/farmbench/tools/registry/profit-levers.ts:21-80` | source-verified |
| Observation | `get_observation` | bulk tank, manure readiness, dairy alerts | `src/farmbench/engine/observe.ts:302`, `:3383`; `observe-alerts.ts:1748-1765` | source-verified |
| Calving countdown | breeding read | `BREEDING_WINDOWS[species].gestationDays - daysBred` alert | `src/farmbench/engine/observe-alerts.ts:1775-1800` | source-verified |
| Lactation/dry-off | dairy alert | `shouldDryOff(herd.lactationDay)` | `src/farmbench/engine/observe-alerts.ts:1761-1768` | source-verified |
| Tank state | observation | `bulkTankObservation(dairyHerds)` | `src/farmbench/engine/dairy-operations.ts:515-530` | source-verified |
| MMP standing | `get_mmp_status` | `manureManagementStatus` | `src/farmbench/tools/registry/compliance.ts:778-800`; `manure-management.ts:281-336` | source-verified |

## What works

- Observation merges the dairy bulk tank (temperature, dump share, occupancy), manure readiness (MMP/storage/application records with enabling tools) and dated dairy alerts (cooler failure, warm tank) with the herd's own status tools.
- Breeding countdown is derived from the persisted `breeding.daysBred` and the species gestation window, and the dry-off and rebreeding alerts name `manage_livestock`/`manage_dairy`.
- Forage and reproduction have dedicated status tools, and `get_profit_levers` lists cattle-relevant opportunities (dairy, herd, health, manure) with prerequisites once the enterprise exists.

## What is broken or missing

- **The dry-off alert is 60 days late.** The alert calls
  `shouldDryOff(herd.lactationDay)` without `dryPeriodDays`
  (`observe-alerts.ts:1761`), so it fires at day 305; actual dry-off is day
  305 - 60 = 245 (`calibrated-livestock.ts:318-327`; `livestock-breeding.ts:275-281`). By
  the time the agent sees "due for dry-off" the cow is already dry.
- **`get_herd_health_status` and `get_advanced_reproduction_status` were only verified as
  registered**, not traced field by field.
- **No single calving-date read for the next calving** beyond the alert countdown; the
  advanced-reproduction status is the only structured view and was not opened.

## Verdict for this stage

Partially functional: the tank, manure and alert surfaces are real; the dry-off timing read is wrong and two status tools were not verified in depth.

## Fixes

1. Pass `CALIBRATED_DAIRY.dryPeriodDays` in the dry-off alert (or call `dairyDryOffDue`),
   and separately alert for "dry-off overdue" at 245.
2. Publish a structured `nextCalvingDay` per bred herd in `get_advanced_reproduction_status`.

## Regression scenarios

- Positive: a cow at 240 days in milk alerts "dry off in 5 days"; at 245 it alerts "dry".
- Negative: a cow at 200 days in milk gets no dry-off alert.
