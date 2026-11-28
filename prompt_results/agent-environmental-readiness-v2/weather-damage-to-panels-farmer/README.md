# Weather-damage-to-panels farmer — agentic readiness audit (v2, re-run)

## Verdict

**Largely functional with two concrete wiring gaps; the profit lens remains a 1-day proxy.** Calibrated extremes (derecho/hail/blizzard) occur and `createEventSystem` routes storm-damage ids through `applyStructureWeatherDamage`, cutting structure condition and resale value and writing a NAV haircut; energy settlement derates by that condition. Still broken: (1) the fire branch writes `condition` directly, bypassing the canonical resale-basis write; (2) hail swath geometry is crop-local only — panels take event-wide severity; (3) the committed profit lens is a 1-day power proxy, not a structure-damage season.

Evidence labels: **source-verified** (direct reads this pass), **runtime-probed** (read-only Node TS-strip calls), **committed-artifact** (committed catalog/config values). No live provider; nothing outside this folder modified.

## Lens

Extreme weather damaging structures only: do hail, derecho and blizzard reach panel/building condition and NAV, or are they advisory? Out of scope: crop yield depth, livestock, energy pricing except where structure condition changes them.

## Key design docs (read first)

`lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `calibrated-weather.ts#CALIBRATED_EXTREMES` (`:283`), `#extremeEnabled` (`:375`), `#DEFAULT_ENABLED_EXTREME_PACK` (`:371`).
- `weather.ts#hailSwathIntensity` (`:1273`), `#hailDamageForField` (`:1318`).
- `events.ts#createEventSystem` (`:290`), storm ids (`:66-76`), fire branch (`:472-531`), storm damage call (`:609-623`).
- `infrastructure-assets.ts#applyStructureWeatherDamage` (`:751`), `#MAX_STORM_STRUCTURE_DAMAGE_PCT` (`:101`), `#applyMachineStormDamage` (`:874`).
- `machinery.ts#applyStructureConditionWrite` (`:433`).
- `diversified-enterprises.ts#convertFieldToEnergy` (`:559`), `#energyCapacityFactor` (`:120`), settlement derate (`:796`).
- `scoring.ts#structureWriteDownCents` (`:285`), `#environmentalQualityBreakdown` (`:339`).
- `observe.ts#buildObservation` structure view (`:1955-1963`).
- `runner/lifecycle-drivers-environmental.ts#powerLens` (`:522`), lens id (`:926-932`); `scenario-library.ts:791` (`days = 1`).

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Extreme signal](stage-2-extreme-signal.md) · 3. [Hail swath](stage-3-hail-swath.md) · 4. [Event registration](stage-4-event-registration.md) · 5. [Structure entry](stage-5-structure-entry.md) · 6. [NAV haircut](stage-6-nav-haircut.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified)

- Extremes are catalog-backed and default-enabled; storm ids damage structures and machines with real condition/resale writes and notices.
- Damaged energy structures derate settled kWh (`diversified-enterprises.ts:796`); status publishes condition and `conditionFactor`.
- `buildObservation` publishes `structures[].condition`, `stormDamagePct`, `cause`, NAV write-down and an enabling tool.

## What is broken / missing for an AI agent

1. **High** — profit lens is a 1-day power proxy (`lifecycle-drivers-environmental.ts:926-932`; `scenario-library.ts:791`).
2. **Medium-High** — hail swath reaches crops but not panels/structures (`events.ts:609-623`).
3. **Medium** — fire damage bypasses the canonical valuation write (`events.ts:523-531`).
4. **Medium** — no calibrated structure-damage severity band (private `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` plus a separate fire literal 25).
5. **Low** — no effective-capacity readout for damaged energy sites.

## Previously-reported items that no longer reproduce

None: every prior finding still reproduces against current source.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
