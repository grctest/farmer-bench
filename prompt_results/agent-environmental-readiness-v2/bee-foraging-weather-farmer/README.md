# Audit index — bee-foraging-weather farmer

Source-first audit of weather-gated bee foraging and nectar/honey gain (persona: fixed-seed, 365-day agent). **No runtime probe was run**; all claims source-verified from `src/` against non-test `lat.md/` docs.

**Overall verdict: PARTIALLY READY.** `forageIndex` is genuinely consulted by the daily honey-gain path and by observation, the temperature bands are live and ordered, placement factors are persisted, and pollination weather reaches settlement through `canonicalPollinationFactor`. The prompt's `pollinationForageWeather` is a **dead helper** (live code uses a duplicate), and the "zero on cold/hot/windy days" claim is false — floors are 0.2/0.3.

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_apiary_quality`, weather, forage index.
2. [Placement](stage-2-placement.md) — `manage_bees place`, siting, geography, bloom bonus.
3. [Flight gating](stage-3-flight-gating.md) — `forageIndex` bands, rain/wind.
4. [Nectar collection](stage-4-nectar-collection.md) — daily honey gain mutation.
5. [Pollination overlap](stage-5-pollination-overlap.md) — live pollination weather path.
6. [Harvest and grade](stage-6-harvest-and-grade.md) — `harvestCapacity`, `honeyGrade`, cash.
7. [Profit](stage-7-profit.md) — fixed-seed consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 `pollinationForageWeather` dead (MEDIUM), F2 stale 38 °C comment (LOW), F3 non-zero weather floors vs doc "zero" (LOW).

## Design intent sources

`lat.md/weather.md`, `lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary quality`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.
