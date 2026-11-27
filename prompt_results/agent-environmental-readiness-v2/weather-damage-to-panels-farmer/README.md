# Weather-damage-to-panels farmer — agentic readiness audit (v2, original re-analysis)

## Verdict

**Partially ready.** Damage is no longer cosmetic: `createEventSystem` now applies `applyStructureWeatherDamage` for hail/winter-storm/storm/derecho/blizzard/wind and fire, structure condition is priced into NAV (`environmentalQualityBreakdown`), and energy settlement derates kWh by structure condition (probe: 100→121,776 c, 50→60,888 c, 0→48,000 c for one solar acre). **Core remaining gap: the calibrated derecho/blizzard entries are only reachable through a compound-disaster campaign that no public tool or CLI flag can arm (catalog probability 0), and the hail swath geometry is neutralised by a regional floor that damages every field.** A seed-1 no-op year probe produced no storm event at all, so the persona's storm is scenario-dependent.

Method: design docs first, then current-source caller tracing plus read-only in-memory probes (seed-1 year tick, condition-derating settlement). No live provider; no source/lat changes.

## Lens

Extreme weather damaging structures/panels: do calibrated hail, derecho and blizzard reach structure condition, energy capacity and NAV haircuts, and is repair worthwhile? Out of scope: crop agronomy, livestock, energy pricing except where structure decisions change them.

## Key design docs

- `lat.md/weather.md` (Daily weather / Field weather / Climate regimes), `lat.md/events-markets.md#Events`,
- `lat.md/enterprise-economics.md#Diversified enterprises`, `lat.md/land-water.md#Farm utilities`,
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/state-model.md#NAV views`.

## Key source symbols

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (`:282`), `#extremeEnabled` (`:374`), `#DEFAULT_ENABLED_EXTREME_PACK` (`:369`).
- `src/farmbench/engine/events.ts#createEventSystem` (`:231`; storm damage `:531-539`, outage `:504-530`, fire `:401-413`, campaign `:315-346`), `#startDisasterCampaign` (`:201`), `#compoundEventFactor` (`:727`).
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (`:341`), cap `:33`.
- `src/farmbench/engine/weather.ts#hailSwathIntensity` (`:1152`), `#hailDamageForField` (`:1197`).
- `src/farmbench/engine/agronomy.ts:934-972` (hail floor).
- `src/farmbench/engine/diversified-enterprises.ts#energyCapacityFactor` (`:111`), `#settleEnergyContracts` (`:688`).
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (`:270`).
- `src/farmbench/tools/registry/machinery-repair.ts:297-364` (`repair_structure`).
- `src/farmbench/engine/observe.ts#buildObservation` (`:904-999`, `:1322-1325`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Extreme signal](stage-2-extreme-signal.md)
3. [Hail swath](stage-3-hail-swath.md)
4. [Event registration](stage-4-event-registration.md)
5. [Structure entry](stage-5-structure-entry.md)
6. [NAV haircut](stage-6-nav-haircut.md)
7. [Profit](stage-7-profit.md)

## What works

- All calibrated extremes are enabled by default (`run-config.ts:287-288`, `calibrated-weather.ts:369-371`), and `get_extreme_outlook` exposes enabled/armed state.
- Storm events damage structures (`events.ts:531-539` → `infrastructure-assets.ts:341-399`): condition and resale fall together; fire also damages one deterministic structure (`events.ts:401-413`).
- Storms and hail take the grid down (`events.ts:504-530` → `power-system.ts#reportStormGridOutage:248`); storms auto-open `power_outage` incidents (`:474-503`).
- Panel/structure condition cuts energy settlement (`diversified-enterprises.ts:728-733`) and NAV (`scoring.ts:270-282`); `repair_structure` restores both.

## What is broken / missing

- **High:** `derecho`/`blizzard`/`storm`/`wind` have `annual_probability: 0` in `events.json`; they only appear via a compound campaign armed by `startDisasterCampaign`, which no public tool or CLI flag exposes (harness/lifecycle-driver only).
- **High:** `agronomy.ts:954-963` takes `Math.max(hailDamageForField(...), hailActive ? hailRegionalIntensity : 0)`, so the swath band never localizes damage — every field receives the regional intensity during a hail event; no panel/structure uses `hailSwathIntensity` at all.
- **Medium:** structure condition loss is priced twice — `applyStructureWeatherDamage` writes down `resaleValueCents`, then `environmentalQualityBreakdown` subtracts `resale × (100-condition)/100` again.
- **Medium:** no panel-specific fixed-seed counterfactual; the `structure_condition` lens is generic and seed-1 probe had no storm event.

Full details: [findings-and-fixes.md](findings-and-fixes.md).
