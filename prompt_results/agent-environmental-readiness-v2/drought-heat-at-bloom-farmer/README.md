# Drought-heat-at-bloom farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Partially ready.** Drought desiccation and calibrated bloom-heat yield loss are live and reach honey/contract cash, but the 5-consecutive-hot-day anthesis *kill* gate is unreachable on the audit seed, no fixed-seed profitable drought/heat hedge is published, and desiccation floors at ~0.44 of clean forage rather than near zero.

**Lens/persona.** Dry/hot regimes desiccate nectar; extreme heat at anthesis blasts pollination. Honey-only apiary, `--seed 1`, public tool surface, no live model provider. Crop flowering is in scope only as bee nectar/pollination substrate.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/` (CLI `node_modules/.bin/lat` for lookups).
- **[R] runtime-probed** — Node v26 `--experimental-strip-types` import of current pure engine functions; seed `1`, `yearIndex 1`.
- **[C] committed-artifact** — `docs/reference/scripted-year-baseline.json` as committed.

## What works ([S] unless noted)
- Year climate regime is real: `weather.ts#climateRegimeForYear:837`, `#advanceClimateState`, work windows auto-enabled at `weather.ts:1081` (previously reported as resolved — confirmed still live). `applyClimateRegime:1104` and `#applyClimateRegimeState:1522` mutate tMin/tMax/precip/et0/solar/wind and recompute humidity via `#relativeHumidityForDay:413`.
- Drought severity from `bees.ts#createApiarySystem:908-918` is passed to `apiary-quality.ts#forageIndex:358` both in the tick (`bees.ts:1090-1098`) and settlement (`bees.ts:1510-1518`). [R] clean=1.0, severity 0.8→0.44, 1.0→0.30.
- Calibrated heat curve live: `timing-curves.ts#floweringHeatYieldFactor:656` called at `agronomy.ts:1319`, folded into thermal quality at `:1511-1515`. [R] corn `VT_R1` 37 °C ×3 → 0.775; 34 °C → 1. `CALIBRATED_EXTREMES#heat_dome` (`calibrated-weather.ts:283`) feeds `events.ts#heatDomeArmedForYear:196`.
- Bloom-overlap settlement with `stageForGdd` and drought-scaled forage is live (`bees.ts:1455-1570`).

## What is broken or missing
1. **High** — Anthesis heat *kill* unreachable on seed 1: [R] max ≥35 °C streak = 2 under neutral, drought and heat regimes; kill needs `HEAT_DOME_REQUIRED_HOT_DAYS=5` (`agronomy.ts:1404-1415`, `events.ts:170`).
2. **High** — No fixed-seed profitable hedge published: [C] baseline seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has no drought/heat apiary lens.
3. **Medium** — No-catalog regime fallback disagrees with catalog order, seed-1 draw 0.0715 → `drought` via fallback (`weather.ts:856`) vs `neutral` with shipped `regimes.json` (neutral 0.50 first).
4. **Medium** — `droughtDesiccationFactor` floor 0.3 (`apiary-quality.ts:102-105`) caps honey at 44–58 % of clean, not near zero.
5. **Medium** — Advisory `manage_bees action:forage` omits `droughtSeverity` (`registry-livestock-bees-actions.ts:1513`) while settlement passes it (`bees.ts:1516`).
6. **Medium** — `get_apiary_quality` row omits drought severity/siting/smoke/varroa-season signals (`foundation.ts:609-663`) that `ApiaryObservation` carries (`observe.ts:948`).
7. **Low** — Stale honey fields in food-safety observation: `observe.ts:543-557` reads `moisturePct`/`floralPurityPct`, state stores `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`).
8. **Low** — Dead `timing-curves.ts#floweringHeatFactor:269` (no production callers) and stale `agronomy.ts.new` duplicate mislead audits.

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Regime application](stage-2-regime-application.md) · [3 Nectar desiccation](stage-3-nectar-desiccation.md) · [4 Anthesis heat](stage-4-anthesis-heat.md) · [5 Pollination contracts](stage-5-pollination-contracts.md) · [6 Harvest and grade](stage-6-harvest-and-grade.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/weather.md#Climate regimes`, `lat.md/events-markets.md#Events`, `lat.md/crops.md#Planting timing and weather losses`, `lat.md/livestock.md#Apiary`; `weather.ts#applyClimateRegime`, `agronomy.ts#createAgronomySystem`, `timing-curves.ts#floweringHeatYieldFactor`, `calibrated-weather.ts#CALIBRATED_EXTREMES`, `bees.ts#createApiarySystem`, `observe.ts#buildObservation`.

## Method / constraints
Design docs read first; every mechanic re-verified against current source (previous audit folder was stale — numeric streak corrected from 3 to 2). No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.
