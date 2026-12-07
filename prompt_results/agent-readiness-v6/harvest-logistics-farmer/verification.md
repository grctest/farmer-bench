# Verification (V33)

## Fixed setup

- seed `42`, current ruleset, opening scenario `standard diversified farm`,
  horizon `365` days.
- Runtime: **not re-probed**.

## Verified (source-verified)

- `manage_harvest` actions cart/crew/straw/status are registered and dispatched
  (`src/farmbench/tools/registry/harvest-logistics.ts:21-133`).
- Crew booking gates hand harvest (`src/farmbench/tools/registry-work-order-harvest.ts:175-188`)
  — V33-02 confirmed resolved.
- `settleDueContractorBookings` has a live Night caller
  (`src/farmbench/engine/labor-system.ts:516`).
- Cart starvation and straw fate have no production consumer (repo-wide grep).

## Not verified

- No dispatcher call, no 365-day run, no terminal NAV/ledger, no second cycle.
  Economic viability unproven.

## Queries used

- `grep starvationRisk|assignGrainCart|strawFate|settleDueContractorBookings|bookCustomCrew|harvestLogisticsAlerts`
- `grep` for contractor-capacity exports
- `grep` for finance exports (cross-prompt)

## Evidence summary

All claims source-verified. Prior-audit notes V33-01/V33-03 re-derived as still
open; V33-02 re-derived as resolved.
