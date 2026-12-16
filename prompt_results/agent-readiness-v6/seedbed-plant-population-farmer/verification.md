# Verification - seedbed-plant-population-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| Zoned planting uses caller `seedSkuId` for the programme gate and persists it | source-verified |
| Target population is persisted only when the caller supplies it | source-verified |
| Published `REPLANT_TRIGGERS` targets have no planting-path caller | source-verified |
| Plate/meter/cleanout issues are warnings only | source-verified |
| Crusting loss uses actual texture through the live function | source-verified |
| Growing-crop NAV excludes proposed or queued orders | source-verified |

## Not proved

- Dispatcher success of `plant_field` variants (runtime).
- Emergence differences from downforce settings in a live run.
- Profitability of any population choice.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: plant without `targetPopulationPerAcre`, thin the stand, and request replant advice - current advice falls back to `populationFactor` instead of a catalog target. Then plant a zoned order with a `seedSkuId` different from the consumed lot and confirm it is accepted.
