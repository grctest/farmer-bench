# Drought-heat-at-bloom farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

## Scope and evidence basis

Renewed 2026-11-30 by current-source trace for prompt 34. Narrow lens and scope are unchanged from the prompt. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed against current modules (values in stage docs).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**Renewed 2026-11-30: `HEAT_DOME_REQUIRED_HOT_DAYS = 1` resolves the five-day streak; hedge lens, regime application, drought→honey path and calibrated extremes are live. 7 findings remain (1 High, 4 Medium, 2 Low): 35 C trigger above seed peak tMax, drought desiccation floors at 0.30/0.44, and five lesser gaps.**

**Current open finding count: 7** (1 HIGH, 4 MEDIUM, 2 LOW). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Regime/drought/heat risks surface in observation and alerts; quality tool omits them. |
| 2. Regime application | [stage-2-regime-application.md](stage-2-regime-application.md) | `applyClimateRegime` mutates weather/humidity; fallback order disagrees with catalog. |
| 3. Nectar desiccation | [stage-3-nectar-desiccation.md](stage-3-nectar-desiccation.md) | Drought reaches honey gain but floors at 0.30/0.44, not near zero. |
| 4. Anthesis heat | [stage-4-anthesis-heat.md](stage-4-anthesis-heat.md) | Heat yield/kill live; 5-day streak unreachable on seed 1. |
| 5. Pollination contracts | [stage-5-pollination-contracts.md](stage-5-pollination-contracts.md) | Heat-scaled forage docks settlement via `forageScale`. Works. |
| 6. Harvest and grade | [stage-6-harvest-and-grade.md](stage-6-harvest-and-grade.md) | Depressed nectar changes extractable honey and cash. Works; stale food-safety grade read. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed `irrigated` vs `bloom-drought` lens exists (priced proxy). |

## Previously reported, now resolved (no longer reproducing)

- **No profitable fixed-seed drought/heat hedge** — resolved: `cropLens('drought-heat-at-bloom-farmer', …, 'irrigated', 'bloom-drought')` at `lifecycle-drivers-environmental.ts:1040`. `committed-artifact`.
- **Regime application cosmetic** — resolved: `applyClimateRegime`/`applyClimateRegimeState` mutate weather and recompute humidity with seed (`weather.ts:1118-1199,1547-1603`). `source-verified`.
- **Drought dead-ended before honey** — resolved: `droughtSeverity` reaches `forageIndex` at tick and settlement (`bees.ts:913-923,1095-1103,1522-1530`) and advisories publish drought via observation (`:2017,2083`). `source-verified`.
- **Calibrated extremes unused** — resolved: `extremeAnnualProbability`/`extremeEnabled` gate heat domes (`events.ts:386-391,500-526`). `source-verified`.
