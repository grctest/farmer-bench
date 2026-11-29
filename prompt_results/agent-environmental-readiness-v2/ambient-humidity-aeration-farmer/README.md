# Ambient-humidity aeration farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**Seeded humidity, weather-derived equilibrium, weather-truthful aeration tool, fan-cost posting, metered fuel/capacity gates, heat damage with grade dock and single discount authority are live; four gaps remain (2 Medium, 2 Low).** The core nuance holds: the *engine* helper `aerateGrainLot` still accepts caller-supplied air, and only the registry layer (`aerateStorage`) enforces weather truth with `ignoredArgs`. The prior "moisture missing from prompt cheat-sheet" item remains resolved (`providers/prompt.ts:456`).

Evidence labels: **source-verified** (current `src/` / `lat.md` reads), **committed-artifact** (lens registration / reference JSON). No live provider; no files outside the assigned folder modified.

## Lens

Weather-driven aeration moisture only: does ambient humidity move grain moisture and do fuel/dockage settle, or are they advisory? Out of scope: field agronomy, livestock and energy except where an aeration/drying decision changes them.

## Design docs read first

`lat.md/crops.md`, `lat.md/weather.md`, `lat.md/season-workflows.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `drying.ts#aerationEquilibriumMoisturePct` (`:642`), `#aeratedMoisturePct` (`:660`), `#estimateDrying` (`:132`), `#dryerBatchFuelGallons` (`:538`), `#heatDamageShare` (`:1053`), `#aerateGrainLot` (`:1228-1280`, caller air at `:1221`/`:1225`), `#AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (`:270`).
- `weather.ts#relativeHumidityForDay` (`:416`), `#dailyWeather` (`:322`).
- `tools/registry/storage.ts#aerateStorage` (`:988-995` weather-air derivation, `:1015-1023` `ignoredArgs`), `#dryBatch` (`:611-825`, zero fuel when no persisted dryer at `:760-761`), `storage-logistics.ts#storageAirForDay`.
- `providers/prompt.ts:456` publishes the moisture/equilibrium hint (resolved item).
- `runner/lifecycle-drivers-environmental.ts:1028-1034` registers a `lotLens('ambient-humidity-aeration-farmer', 'grain lot storage value', …)`.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Weather humidity](stage-2-weather-humidity.md) · 3. [Equilibrium](stage-3-equilibrium.md) · 4. [Drying](stage-4-drying.md) · 5. [Heat damage](stage-5-heat-damage.md) · 6. [Settlement](stage-6-settlement.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 4 (2 Medium, 2 Low); 1 prior item remains resolved

1. **Medium** — engine helper still accepts caller-supplied air (`:1221-1280`).
2. **Medium** — no full-season aeration profitability evidence (`:1028-1034`; all seeds unprofitable in baseline JSON).
3. **Low** — free drying when no persisted dryer (`storage.ts:760-761`).
4. **Low** — 24 h per-call cap needs multi-call planning with no estimate (`drying.ts:270`).
- **Resolved:** moisture hint in the evening prompt cheat-sheet (`providers/prompt.ts:456`).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
