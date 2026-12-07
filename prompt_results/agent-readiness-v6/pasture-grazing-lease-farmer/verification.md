# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified

- Registered tools: `lease_pasture` (`leases.ts:1196`), `manage_pasture` (`field-work.ts:1481`), `fence_check` (`housing.ts:1015`), `rotate_pasture` (`:1027`), `check_rotation` (`:1040`), `graze_paddock` (`:1119`), `heat_paddock_water` (`:1132`), `assign_pasture` (`:1144`), `get_herd_status` (`foundation.ts:136`), `get_field_status` (`observability.ts:460`), `get_lease_status` (`leases.ts:1751`).
- Engine symbols at current owners: `PADDOCK_REST_DAYS_REQUIRED` (21), `RESIDUAL_MIN_CM` (8), `checkRotation`, `grazePaddock`, `restPaddockGrowth`, `PARASITE_DECAY_PER_REST_DAY` (0.95), `manureHandlingEconomics` (`grazing.ts`), `AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `pastureGrowthKgHa`, `grazingDaysAvailable` (`housing-grazing.ts`), `pastureIntake` (`livestock-tick-helpers.ts:127`), `advanceHerdForTick` (`livestock-tick.ts:729`), `reserveCoverageDays`, `allocateSequentialShares`, `conditionDrift` (`livestock-reserves.ts`), `failedInfrastructureKinds` (`infrastructure-assets.ts:1203`).
- Paddocks are supplied by the opening scenario; no public paddock-creation tool was found (`grep name: '...'` in registry).

## What was not verified

- No 365-day run and no rotation/rest cycle execution: technical loop not proven at runtime; economics not established.
- `availableToolsForState` phase admission, dispatcher normalization, and persistence across the year boundary were not probed.
- Prior "still open" items were re-checked in source: **F1 not reproduced** — `pastureIntake` (`livestock-tick-helpers.ts:142-162`) maps over *all* eligible fields, debiting each until demand is met, rather than only the first; **F2 reproduced** (F-81-2); **F3 not reproduced** in the inspected rotation/graze handlers, which guard an undefined destination (`housing.ts:585-591`) rather than throwing.

## Searches used

- `grep "export (function|const) (pastureIntake)" include livestock-tick-helpers.ts`
- `grep "export (function|const) (PADDOCK_REST_DAYS_REQUIRED|RESIDUAL_MIN_CM|checkRotation|grazePaddock|restPaddockGrowth|PARASITE_DECAY_PER_REST_DAY|manureHandlingEconomics)" include grazing.ts`
- `grep "export (function|const) (AU_PER_HEAD_BY_SPECIES|stockingDensityAuHa|...)" include housing-grazing.ts`
- `grep "name: '(assign_pasture|manage_pasture|rotate_pasture|graze_paddock|fence_check|heat_paddock_water|check_rotation)'"` (registry)
- `grep "paddockIndex|paddocks\["` (registry/housing.ts)

## Scope note

`lat.md/` was not modified per the audit contract; no Lat CLI was run.
