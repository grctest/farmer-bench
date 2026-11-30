# Stage 1 — Orientation (drought-heat-at-bloom farmer)

**Purpose.** Can the agent see the climate regime, drought state and heat forecasts before committing hives?

## What works

`get_climate` reports a real seeded regime (`weather.ts#climateRegimeForYear`, `:851-875`; committed regime catalog `regimes.json`). `ApiaryObservation` (`observe.ts:1005-1046`) publishes `forageIndex` (computed with drought severity when active, `observe-views.ts:2017,2083`), `smokeTaintPct`, `varroaSeasonFactor`, `winterRisk` and storage fields; `workWindow` assessments with smoke/lightning codes are published (`observe-views.ts:1196-1260`). Field-level heat is alerted: `crop:flowering_heat` from `floweringHotDays` (`observe-alerts.ts:1049-1052`), and water/drought alerts from `droughtSeverityForState` (`:2014-2060`). `get_climate` also exposes `enabledExtremePack` (`observe.ts:2025`). `source-verified`; design intent in `lat.md/weather.md#Climate regimes` and `lat.md/events-markets.md#Events`.

## What is broken / missing

**OPEN F34-06 (MEDIUM) — `get_apiary_quality` omits drought/heat hive signals.** `tools/registry/foundation.ts:609-663` returns grade, moisture/purity, standing, extraction, health/population/honey/mite/queen, feed ETA, withdrawal, placement, split/winter risk, geography and dearth ticks — but no `droughtSeverity`, smoke taint, siting hazard or `varroaSeasonFactor`, all of which `ApiaryObservation` carries. An agent reading the primary quality tool cannot see the regime stress it is meant to hedge. `source-verified`.

**OPEN F34-07 (LOW) — stale honey-grade fields in food-safety observation.** `observe.ts:558-572` reads `view.moisturePct`/`view.floralPurityPct` (and `view.smokeTaintPct`) via an unsafe cast on `ApiaryState`; the persisted names are `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`), so the reported grade falls back to 18%/90% and can disagree with the graded lot. `source-verified`.

## How to fix

- Add `droughtSeverity`, `smokeTaintPct`, `sitingHazardFactor` and `varroaSeasonFactor` to the `apiaryQuality` row in `foundation.ts:634-662`, drawn from state and the same helpers used by `projectApiaryBlocks`.
- In `observe.ts:558-572`, read `colony.honeyMoisturePct`, `colony.honeyFloralPurityPct` and `colony.smokeTaintPct` directly instead of the cast aliases.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Regime/drought/heat risks surface in observation and alerts; quality tool omits them. Governing symbols re-verified in `src/`: `HEAT_DOME_REQUIRED_HOT_DAYS`, `DROUGHT_DEARTH_SEVERITY`, `WET_REGIME_PROBABILITY_MULTIPLIER`. Leading caveat: [High] the 35 C corn flowering-heat threshold is still above the audit seeds' peak tMax and drought desiccation floors at 0.30/0.44.
