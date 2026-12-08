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

## Enhancement pass

Re-verified against current source (runtime not re-probed; fixed setup
unchanged: seed 42, current ruleset, `standard diversified farm`, 365 days):

- H1: `starvationRisk` written at `engine/harvest-logistics.ts:95-104`, read
  only by `harvestLogisticsAlerts` (`:235`) and the 0..1 invariant
  (`invariants-extra.ts:982-983`).
- H2: `strawFate` written at `:219`, echoed at
  `tools/registry/harvest-logistics.ts:117-123` and `observe-views.ts:2037`,
  declared at `field-state.ts:55`; `residueKgHaForHarvest`
  (`crop-completion.ts:533-552`) ignores it.
- M1: `tools/registry/harvest-logistics.ts:38`; `assignGrainCart` `:80-114`
  (no cart/order validation, duplicates allowed, cap `:17`).
- M2: `bookCustomCrew` `:117-204` versus `bookContractor`
  `contractor-capacity.ts:354-431`.
- M3: only consumer is `handHarvestCrewCovers`
  (`tools/registry-work-order-harvest.ts:175-188`).
- L1: corrected scope - also `registry-work-order-harvest.ts:185-186` and the
  missing end-of-window horizon bound.

Could not re-verify: dispatcher acceptance, a 365-day run, terminal
NAV/ledger, a second harvest cycle (no probe authorized). Queries used:
`starvationRisk`, `harvestLogisticsAlerts`, `strawFate`,
`residueKgHaForHarvest`, `assignGrainCart|bookCustomCrew|setStrawFate`,
`MAX_CART_ASSIGNMENTS`, plus direct reads of `engine/harvest-logistics.ts`,
`tools/registry/harvest-logistics.ts`, `contractor-capacity.ts` and
`registry-work-order-harvest.ts`.

Evidence classes: source-verified for all enhancement claims; runtime-probed
none; committed-artifact none; historical only the original prompt notes.
