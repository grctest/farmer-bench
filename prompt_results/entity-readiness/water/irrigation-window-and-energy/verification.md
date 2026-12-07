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
