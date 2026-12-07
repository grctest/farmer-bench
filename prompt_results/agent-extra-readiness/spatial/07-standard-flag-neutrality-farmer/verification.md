# Verification

## What was verified

- `SPATIAL_DEFAULTS` is the single spatial config and `resolveSpatialConfig` is idempotent for
  `{}`/`undefined`.
- `resolveRunConfig` always resolves `realism_v1`; no ruleset switch exists.
- `CANONICAL_SYSTEM_ORDER` is fixed and `runTick` throws on a divergent system set.
- `gridTickEnabled` gates raster allocation by data presence and returns state by reference
  when off.

## What was not verified

- No 365-day seeded run was executed: **runtime not re-probed**.
- Hash equality across "explicit" vs "implicit" flags could not be measured because no such
  flag exists.

## Queries used

- `rg "STANDARD_SPATIAL|REALISM_SPATIAL|parseRulesetId|standardSystemNames|rulesetId" src/farmbench`
- `rg "CANONICAL_SYSTEM_ORDER" src/farmbench`
- `rg "cellM|spatial:" src/farmbench`
- `rg "Rulesets and comparability|ruleset|realism_v1|standard" lat.md/architecture.md`

## Evidence summary

- source-verified: 2 findings
- committed-artifact: 0
- runtime-probed: 0
- historical: 1 (earlier different-hash-same-NAV observation, not reproducible here)

## Fixed setup

seed 42, ruleset `realism_v1`, "standard diversified farm", 365 days.
