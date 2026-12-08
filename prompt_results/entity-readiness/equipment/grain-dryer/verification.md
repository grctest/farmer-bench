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

## Enhancement pass

Re-verified against the current tree (no runtime re-probe; fixed setup unchanged: seed 42,
current ruleset, "standard diversified farm", 365 days).

- **Re-verified:** GD-01's two ceilings (`drying.ts:1467,1476`), the live generic heat path
  (`registry/infrastructure.ts:99-109`, `storage.ts:905-911`), GD-02's absent dryer writer
  (`storage.ts:849,875,998-999`; writers only at `infrastructure-assets.ts:2555` and
  `machinery.ts:1964-1969`), GD-03's unregistered `repair_dryer` (`storage.ts:857`), GD-04's
  read-only condition (`storage.ts:395-401`) and GD-05's `buy_automation` surface
  (`operations.ts:643-654`). NEW-01's controller/manual divergence was found at
  `automation-effects.ts:448-481,533-541`.
- **Not re-verified:** any 365-day economic outcome, live sale handlers for the dryer, and
  invariant conservation line by line - still only settleable at runtime or with a live
  disposal outlet.
- **Queries used:** grep for `MAX_DRYING_AIR_TEMP_C|DRY_BEAN_MAX_DRYING_AIR_TEMP_C|
  cropHeatDamageShare|maxDryingAirTempCForCrop`; `state\.dryer\b|\.dryer\s*=|dryer:`;
  `repair_dryer|service_dryer|serviceDryer`; `dryer` across `src/farmbench`; reads of
  `drying.ts` 30-200, 440-560, 605-830, 1400-1630; `storage.ts` 340-460, 780-1230;
  `automation-effects.ts` 420-600; `infrastructure-assets.ts` 2505-2570; `types.ts` 438-455,
  528-549.
- **Evidence classes:** all enhancement-pass claims are source-verified; no committed artifact
  or runtime probe was used.
