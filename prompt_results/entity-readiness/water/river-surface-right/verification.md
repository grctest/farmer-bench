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

## Enhancement pass

Re-verified every finding against current source (read/grep only; no runtime probe).

- Confirmed: RS-01..RS-11 (all 11). RS-05's scope was narrowed precisely: the filter's daily-capacity term (`catalog/water.ts:141-143`) is drought-aware when `requiredDailyLpm` is supplied; the annual-volume term (`:139`) is not.
- Corrected: none. Invalidated: none. New: none - the surface-specific surface is covered.
- Fix review: all fixes valid as written. RS-01/02/03/04/06/07/08/09/10 share their fixes with WI-01/02/03/04/05/06/08/09/10 in `irrigation-window-and-energy`; apply each once. RS-05 (`selectWaterSource` deliverable-volume filter) also affects the recommendation in that report's stage 4.
- Could not re-verify: runtime drought severity for seed 42, one-seed profitability and terminal-state completion (no run).
- stage-05-volume-energy-stage-weights.md and stage-09-drainage-interaction.md could not be opened in this environment (i/o error) and were left unedited.

Queries used: reads of `catalog/water.ts`, `engine/water-rights.ts`, `tools/registry/water.ts`, `tools/registry/field-work-irrigation-gates.ts`, `engine/scenario.ts`, `engine/scoring.ts`; grep for `fieldWaterBudgetView|frostGuardActiveOn`, `pivotUniformity`.

Evidence-class summary of the enhancement pass: all re-verified claims are **source-verified**; none are runtime-probed.
