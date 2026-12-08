# Verification — irrigation window, stage weights and energy

## Fixed evidence setup

- Seed 42 · current ruleset · "standard diversified farm" · 365 days.
- Runtime: **not re-probed** (no dispatcher probe, no `bun test`, no provider; lat CLI unavailable).

## Verified in source

- Catalog and selection: `src/farmbench/catalog/data/water/water.json`; `src/farmbench/catalog/water.ts:49`, `:63`, `:76-78`, `:82`, `:101`, `:118`.
- Volume/energy/weights/advice: `src/farmbench/engine/water-rights.ts:774`, `:785`, `:800`, `:819`, `:839`, `:863`, `:883`.
- Settlement and caller handling: `src/farmbench/engine/water-rights.ts:1452`, `:1549`, `:1594-1947`; order creation `src/farmbench/tools/registry-work-orders.ts:2242-2265`.
- Live water stress vs advisory: `src/farmbench/engine/soil.ts:667`, `src/farmbench/engine/agronomy.ts:1942`, `src/farmbench/engine/yield.ts:94`, `:180`.
- Drought mismatch: `src/farmbench/catalog/water.ts:76-78` vs `src/farmbench/engine/water-rights.ts:294`.
- Hazards/Night: `src/farmbench/engine/water-rights.ts:927`, `:991`, `:1093`; `src/farmbench/engine/agronomy-field-weather.ts:253`; `src/farmbench/engine/agronomy-charges.ts:11`; `src/farmbench/engine/labor-system.ts:512`.
- Drainage: `src/farmbench/engine/tile-drainage.ts:185`, `:206`, `:229`, `:293`.
- NAV: `src/farmbench/engine/scoring.ts:243`.

## Not verified

- The yield value of a stage-weighted mm (needs a run).
- One-seed profitability.
- Terminal-state completion of a 365-day run.
- Runtime drought severity for seed 42.

## Queries used (grep tool / grep; `rg` not installed)

- Export lists over `engine/water-rights.ts`.
- Caller searches for `waterStressFactor`, `waterStress`, `pivotUniformityPct`, `irrigationWindowAdvice`, `acquireWaterRight`, `selectWaterSource`, `frostGuardActiveOn`, `fieldWaterBudgetView`.
- `growthStage` in `tools/registry-work-orders.ts`.

## Evidence-class summary

- source-verified: WI-01..WI-11.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-verified every finding against current source (no runtime probe; harness/model/lat CLI not run).

- Confirmed: WI-01, WI-02, WI-03, WI-04, WI-06, WI-07, WI-08, WI-09, WI-10, WI-11.
- Corrected: WI-05 (scope - all failed feasibility codes lack `enablingTool`, not just two; `water-rights.ts:678-761`, burst at `:1093-1106`).
- Invalidated: none.
- New: NEW-01 (caller `uniformityPct` overrides persisted pivot uniformity, `registry-work-orders.ts:2225-2262`; `water-rights.ts:1728-1729`).
- Fix review: WI-01, WI-03, WI-04, WI-06, WI-07, WI-08, WI-09, WI-10, WI-11 fixes valid as written; WI-02 fix valid and shared with RS-02; WI-05 fix collides with RS-06 (one engine-side `enablingTool` map serves both); NEW-01 fix must not break `inspect_pivot`'s persisted reading.
- Could not re-verify: stage-01-identity-scheduling.md was unreadable in this environment (i/o error on open) and was left unedited; runtime drought severity for seed 42 and the yield value of a stage-weighted mm remain runtime quantities.

Queries used (read/grep/glob only): reads of `engine/water-rights.ts`, `catalog/water.ts`, `tools/registry/water.ts`, `tools/registry/field-work-irrigation-gates.ts`, `engine/scenario.ts`, `engine/scoring.ts`; grep for `fieldWaterBudgetView|frostGuardActiveOn`, `pivotUniformity`, `uniformityPct|growthStage`.

Evidence-class summary of the enhancement pass: all re-verified claims are **source-verified**; none are runtime-probed or committed-artifact.
