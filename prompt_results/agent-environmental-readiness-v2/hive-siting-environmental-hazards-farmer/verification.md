# Verification

What this audit checked, with which evidence class, and what it deliberately did not run.

## Method

- Read-only source inspection under `/workspace/farmer-bench` (grep/read of `src/`, `lat.md/`, `docs/reference/`, `tests/`).
- No application run, no dispatcher probe, no test suite, no `lat check` chain and no model provider were used (batch rules). All behavioral statements are source- or artifact-derived.
- Fixed-seed runtime setup that would be used for a live pass: seed 1, current single ruleset, standard opening, 365 days, public tool surface (`--seed 1`, four-phase clock, 1,460 ticks). Not executed - marked **not re-probed**.

## Evidence classes per finding

| Id | Class | Re-checked in current source |
|---|---|---|
| HS-01 | source-verified | yes - `registry-livestock-bees-actions.ts:205-224` vs `bees.ts:1195-1202` |
| HS-02 | source-verified absence + committed artifact | yes - `lifecycle-drivers-environmental.ts:974-981`, `scenario-library.ts:119-126`, `docs/reference/scripted-year-baseline.json` |
| HS-03 | source-verified | yes - `quotes.ts:1176`, `apiary-quality.ts:792-801`, COMMON vocabulary `'site'` |
| HS-04 | source-verified | yes - `registry-apiary-upkeep.ts:33-93,398`, `community.ts:742-772`, sole caller `registry/community.ts:1912` |
| HS-05 | source-verified | yes - `apiary-quality.ts:787,814-821`, `bees.ts:204-262,1210-1246,1528-1529` |
| HS-06 | source-verified | yes - `apiary-quality.ts:756-801`, `bees.ts:1355-1369,1950-1966` |
| HS-07 | source-verified | yes - `apiary-quality.ts:754-755,804-812`, `quotes.ts:1181` |
| HS-08 | source-verified + committed artifact | yes - `apiary-quality.ts:750-802`, `catalog/data/apiary/apiary.json` provenance |
| HS-09 | source-verified | yes - `foundation.ts:866`, `observe-views.ts:3757-3759` |
| HS-10 | source-verified | yes - `registry-livestock-bees-actions.ts:1235-1262`, `foundation-seams.ts:116-124` |
| HS-11 | source-verified | yes - `bees.ts:1371-1384,1975` |
| HS-12 | source-verified | yes - `bees.ts:1930-1945`, `community.ts:945-963` |
| HS-13 | source-verified | yes - `registry-livestock-bees-actions.ts:140-145`, `bees.ts:582-605` |

## Checks that do pass

- `assessHiveSiting` returns distinct codes and non-zero hazard factors for stock, water and sprayer kinds (`src/farmbench/engine/apiary-quality.ts:756-791`).
- The hazard factor is consumed by nectar flow, forage weather and hive value, and the health cost is deducted each tick (`src/farmbench/engine/bees.ts:1257-1328,1355-1369,1543-1547`).
- `reposition` writes the requested site as the seam kind and clears a previous hazard (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1257-1262,1340-1347`).
- `water_point` is a scored site kind (`src/farmbench/engine/apiary-quality.ts:768-779`).
- Drift deposition is a real wind/direction/distance geometry (`src/farmbench/engine/weather.ts:1624-1672`).
- `nearestSensitiveNeighbour` is state-derived and bounded to drift distances (`src/farmbench/engine/community.ts:945-963`).
- The seam invariant bounds kinds to the five published values (`src/farmbench/engine/state/invariants-foundation.ts:543-580`).

## Not verified

- Actual over-season effect of a hazardous site on honey, health and NAV (would need a fixed-seed 365-day run; none exists for siting - see HS-02).
- The 10% drift draw, its health loss and the beekeeper fallout at runtime.
- Whether the provider-facing schema for `assess_hive_siting` currently exposes `siteKind` at dispatch (the handler reads it; the committed reference dump `docs/reference/tools/apiary-2.json` shows it, but that artifact is broad enough that it was not treated as proof of the live provider schema). The `site`-vs-`siteKind` mismatch in the handler is source-verified regardless.
- UI/dashboard rendering of apiary hazards.

## How to re-verify after fixes

1. `bun run farmbench --help` then a dispatcher session on seed 1; call `manage_bees action=place site=spray_adjacent`, tick one phase, `get_apiary_quality` - expect non-zero `sitingHazardFactor` and a hazard notice (HS-01).
2. `assess_hive_siting` with `site` and with `siteKind` - expect identical results or a validation error (HS-03).
3. Run the 365-day siting driver once it exists and compare NAV for hazard vs yard arms on the same seed (HS-02).
