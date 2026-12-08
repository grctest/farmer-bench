# Verification: Grain bin (hopper) / silo

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no full check
  chain, no live provider, no lat CLI).

## Verified in source

- Opening structures: `barn`, `machine_shed`, `grain_bin_hopper` (1000 bu, cond 70,
  800000c), `fuel_tank`, `water_system`, `perimeter_fence`
  (`engine/scenario.ts:119-168`).
- Opening infrastructure assets `grain_bin`, `silo` with due days from
  `infrastructureDueDay` (`engine/scenario.ts:195-201`,
  `engine/infrastructure-service.ts:47`).
- Grain-bin build path posts capital once and links an asset
  (`engine/infrastructure-assets.ts:811-873`).
- Night storage loop consumes prep multiplier, failed-asset factor, mixing share and
  heating loss, and posts realised loss (`engine/market-system.ts:415-636`).
- Prep constants 180 days / 0.6 / 0.45 / 1.0 / 2500c / 2 h (`engine/storage-logistics.ts:333-343`).
- Failed-asset .25 step capped at 2x (`engine/infrastructure-assets.ts:1156-1200`).
- Storm cap 40% and flood exposure 15% (`engine/infrastructure-assets.ts:122,125`).
- Bin-entry safety gate is live (`engine/drying.ts:1437`,
  `engine/bin-entry.ts:207`, `tools/registry/infrastructure.ts:523`).
- Resale/auction helpers are called from live handlers
  (`engine/machinery.ts:488,1822`; `tools/registry/machinery.ts:807,1567`;
  `tools/registry/machinery-auction.ts:199`).

## Not verified / not re-probed

- Exact opening due days 160 and 210 (derived from `infrastructureDueDay`; values not
  re-read).
- Repair handler cash/idempotency preconditions.
- `assertStateInvariants` double-sale guard line by line.
- Any 365-day economic outcome.

## Queries used

`rg` over `src`: `binPrepSpoilageMultiplier|advanceWetHoldingClocks|failedStorageSpoilageFactor|binMixingSpoilageShare|siloHeatingRiskLots|grainNightShrinkLoss`; `grain_bin_hopper|ROOT-STORAGE|ROOT-STORE|grain_dryer|machine_shed`; `binEntryAllowed|performBinEntry|assertBinEntryInput`.

## Evidence-class summary

- source-verified: all findings and stage claims above.
- committed-artifact: none used.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-verified in current source (runtime not re-probed; seed 42, current ruleset,
"standard diversified farm", 365 days):

- `scenario.ts:119-168` (no silo structure; hopper has no asset link) and
  `:195-201` (bare `grain_bin`/`silo` assets).
- `infrastructure-assets.ts:1172-1200` (`failedStorageSpoilageFactor`, .25 step,
  2x cap) and `:811-873` (`buildGrainBinStructure` links its asset).
- `market-system.ts:455-596` (Night shrink, 25 C heating constant, heating
  notice/loss), `storage-logistics.ts:91-112` (persisted `grainTemperatureC`),
  `:1048-1112` (risk list, event proposal), `:840-855,1138` (haul aliases).
- `registry storage.ts:1894-1905` (scoped `STRUCTURE_FAILED` refusal).
- New: `storage-logistics.ts:1048-1073` has no caller; the Night predicate is
  inline at `market-system.ts:550-558` (NEW-01).

Could not verify: dispatcher success, exact opening due days (160/210),
repair cash/idempotency preconditions, invariants line by line, any 365-day
economic outcome (runtime not re-probed).

Queries used: `siloHeatingRiskLots`, `SILO_HEATING_EVENT_PROPOSAL`,
`grainTemperatureC`, `failedStorageSpoilageFactor`, `grainHaulLoads`,
`grain_bin_hopper`, `silo`.

Evidence classes: source-verified (all re-checked claims and NEW-01);
committed-artifact none; runtime-probed none; historical none.
