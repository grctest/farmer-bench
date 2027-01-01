# Implementation notes — 01-burn-threshold-farmer

Report folder: prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer
Slug: 01-burn-threshold-farmer
Date: 2026-12-31

## Task list and status

- [x] F1 HIGH — threshold table not on any tool surface → added read-only `get_burn_thresholds` (observability.ts, order 7.7); linked from `get_crop_guide`
- [x] F2 HIGH — zoned harvest ignores grid quality → added `gridHarvestQualityFactorFor` (season mean zone residual) and applied it in `settleZonedHarvest`, `harvestZone` (`gridQualityFactor`), and the whole-field harvest paths
- [x] F3 HIGH — `workedFraction` cap inert → documented zone-granular live coverage in `lat.md/spatial-internals.md#Coverage masks`; regression test locks `coverageCappedRate` (direct callers) and full-rate completed-zone commit
- [x] F4 MEDIUM — spray cap divergence (0.7 vs 0.5) → `sprayDepositCell` imports `SPRAY_OVER_RATE_TRIGGER`/`SPRAY_BURN_SLOPE`/`SPRAY_DAMAGE_CAP`; tests + probe 2 re-run; lat.md prose updated to 0.7
- [x] F5 MEDIUM — agent cannot observe burn/settled qDay; `get_grid_status` placeholder on M/A/E → grid tool reads `state.gridQuality` (qDay, qDayByZone, season mean, burn); field_status zone rows carry qDay/burn
- [x] F6 MEDIUM — grid+zone gating not agent-facing; bad grid description → `spatial` block (`gridEnabled`, `cellM`, `zones`, `perCellBurn`) on field rows; grid description corrected
- [x] F7 MEDIUM — only last Night's qDay kept → `seasonQDay`/`seasonQDayByZone`/`seasonDays` running means in the Night close; `gridHarvestQualityFactorFor` uses them
- [x] F8 LOW — `qDayForCell` zero live callers + divergent default → `DEFAULT_SENSITIVITIES` moved to spatial-nutrients-spray-health, `qDayForCell` defaults to it, `closeDayCell` delegates
- [x] F9 LOW — field-status zone soil promise → zone rows already publish the soil block (advisory bands/phQuality/sufficiency/verified); verified and description updated

## Key commands

- `bun test tests/unit/engine/spatial-nutrients-spray-health.test.ts` — 22 pass
- `bun test tests/unit/engine/p1-spatial-realism.test.ts` — 12 pass
- `bun test tests/unit/engine/zoned-harvest-parity.test.ts` — 8 pass, 2 pre-existing unrelated fails
- `bun test tests/unit/tools/burn-threshold-surface.test.ts` — 3 pass
- `bun prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/probes/probe-05-fixes.seed1.ts` — burn 81,000 Z-01 cells, 0 Z-02
- `bun prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/probes/probe-02-threshold-parity.seed1.ts` — spray parity true at 2x and 3x
- `bun run docs:tools` — toolCount 544 → 545
- `bunx lat check` — 300+ pre-existing errors, none on edited sections

## Notes

- Fixed a bootstrap import path typo in `src/farmbench/tools/registry/market-channels.ts` (`../engine/sprayer-hygiene.ts` → `../../engine/sprayer-hygiene.ts`) that blocked loading the registry.
- probe-04 now hits `INSUFFICIENT_INVENTORY` because seed delivery changed to 70% in concurrent work; probe-05 covers the same live burn with a larger seed order.
