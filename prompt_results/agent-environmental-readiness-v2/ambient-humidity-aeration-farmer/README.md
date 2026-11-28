# Audit: ambient-humidity aeration farmer (v2, re-run against current source)

**Verdict: works end-to-end; remaining gaps are anti-forgery depth, fuel accounting and evidence coverage.** Seeded daily humidity is real, the public aeration tool derives air from weather and ignores caller overrides, moving moisture and charging fan cost; dryer fuel and heat damage settle into lot value and grade; sale paths price the result.

**Lens:** weather-driven aeration moisture; moving grain toward equilibrium with ambient air, burning dryer fuel only when needed, avoiding heat-damage dockage. Out of scope: livestock and energy except where a drying decision changes them.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence: **[source-verified]**, **[runtime-probed]** (Node 26 `--experimental-strip-types`), **[committed-artifact]**. No live provider, no full CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Weather humidity](stage-2-weather-humidity.md)
3. [Equilibrium](stage-3-equilibrium.md)
4. [Drying](stage-4-drying.md)
5. [Heat damage](stage-5-heat-damage.md)
6. [Settlement](stage-6-settlement.md)
7. [Profit](stage-7-profit.md)
8. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/crops.md` — yield, harvest moisture and drying; `lat.md/weather.md#Daily weather` — seeded temperature/humidity.
- `lat.md/season-workflows.md` — harvest and post-harvest aeration; `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`.

## Key source symbols (current line numbers)

`weather.ts#relativeHumidityForDay` (413), `#dailyWeather` (389); `drying.ts#estimateDrying` (132), `#wetBinSpoilageBu` (202), `#aerationEquilibriumMoisturePct` (642), `#aeratedMoisturePct` (660), `#mycotoxinRiskIndex` (751), `#effectiveGradeForLot` (803), `#heatDamageShare` (1053), `#aerateGrainLot` (1228), `#AERATION_MAX_AIRFLOW_HOURS_PER_CALL` (270); `storage-logistics.ts#storageAirForDay` (213); `tools/registry/storage.ts#dryBatch` (~790-935), `#aerateStorage` (977); `tools/registry/observability.ts:239`; `providers/prompt.ts:453`; `runner/lifecycle-drivers-environmental.ts:1026`.

## Bottom line

- **Works:** seeded humidity, weather-derived equilibrium, state-mutating aeration with fan cost, fuel/capacity gates and heat docking; single grade/discount authority.
- **Broken/missing for an agent:** engine helper still accepts raw caller air; no full-season aeration profit evidence; a no-dryer farm dries at zero fuel cost; a 24 h cap needs multi-call planning.
- **Resolved since prior run:** the evening prompt cheat-sheet now carries a moisture/equilibrium hint (`providers/prompt.ts:453`), so that finding no longer reproduces.
