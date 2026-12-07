# Verification — river surface right

## Fixed evidence setup

- Seed 42 · current ruleset · "standard diversified farm" · 365 days.
- Runtime: **not re-probed** (no dispatcher probe, no `bun test`, no provider; lat CLI unavailable).

## Verified in source

- Catalog `river_surface_right`: `src/farmbench/catalog/data/water/water.json:16-23`; functions `src/farmbench/catalog/water.ts:49`, `:63`, `:76-78`, `:82`, `:101`, `:118`.
- Acquisition `src/farmbench/tools/registry/water.ts:246-443`; engine `src/farmbench/engine/water-rights.ts:222`.
- Drought mismatch: advertised `catalog/water.ts:76-78` vs settlement `engine/water-rights.ts:294`, `:746`, `:1671`.
- Feasibility codes `engine/water-rights.ts:640-771`; order gate `tools/registry/field-work-irrigation-gates.ts:32`.
- Settlement/energy/stage `engine/water-rights.ts:774`, `:785`, `:800`, `:819`, `:1594`.
- Hazards `engine/water-rights.ts:927`, `:959`, `:991`, `:1077`; Night `engine/agronomy-field-weather.ts:253`, `engine/agronomy.ts:2123`, `engine/agronomy-charges.ts:11`; frost `engine/labor-system.ts:512`.
- Drainage `engine/tile-drainage.ts:185`, `:229`, `:293`.
- NAV `engine/scoring.ts:243`.

## Not verified

- Real drought severity on seed 42 (event draw).
- Whether the surface right is profitable on one seed.
- Terminal-state completion of a 365-day run.

## Queries used (grep tool / grep; `rg` not installed)

- Export lists over `engine/water-rights.ts`, `engine/water-operations.ts`, `engine/tile-drainage.ts`.
- Caller searches for `burstPipeOutcome`, `applyBurstToField`, `winterisationStatus`, `frostGuardActiveOn`, `fieldWaterBudgetView`, `acquireWaterRight`, `selectWaterSource`, `drainageTrafficabilityGain`, `distanceToWellM`.

## Evidence-class summary

- source-verified: RS-01..RS-11.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.
