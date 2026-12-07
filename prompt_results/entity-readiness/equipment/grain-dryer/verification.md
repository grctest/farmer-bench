# Verification: Grain dryer

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no probe authorized; no tests, check chain, provider or lat CLI).

## Verified in source

- `DryerAssetState` shape and `state.dryer` slot (`engine/state/types.ts:444,539-548`).
- `dry_batch` handler gates and posting (`tools/registry/storage.ts:793-1010`).
- Provisional capacity 500 bu/h and engine bushel ceiling
  (`engine/drying.ts:57-65`).
- Dry-matter-conserving shrink (`engine/drying.ts:144-193`).
- Heat-damage onset at the applicable ceiling: 60 C generic, 35 C dry beans
  (`engine/drying.ts:1467,1476,1509-1551`).
- Planner cap and fuel math (`engine/drying.ts:713-806, 638-670`).
- Dryer controller handling including `AUTOMATION_NO_DRYER`
  (`engine/automation-effects.ts:435-474`).
- Dryer service helper posts one 15000c entry, but has no tool caller
  (`engine/infrastructure-assets.ts:2514-2565`).
- Dryer resale/auction/disposal helpers (`engine/machinery.ts:1935-1969`).

## Not verified / not re-probed

- Whether any opening scenario or hidden handler outside the searched registry seeds
  `state.dryer` (a `dryer:` write grep found only the service and disposal sites).
- Live sale handlers for dryer disposal.
- `assertStateInvariants` bushel/moisture conservation line by line.
- Any 365-day economic outcome.

## Queries used

`rg` over `src`: `DryerAssetState|grain_dryer|dryerAssets|dryers`; `repair_dryer|dryer:`;
`serviceDryer|dryerServiceGate|DRYER_SERVICE_COST_CENTS|repair_dryer`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.
