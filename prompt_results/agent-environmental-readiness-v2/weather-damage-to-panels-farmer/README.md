# Weather-damage-to-panels farmer — agentic readiness audit (v2)

## Verdict

**Largely functional, with two concrete wiring gaps.** Calibrated extremes (derecho/hail/blizzard) really occur and `createEventSystem` routes storm-damage event ids through `applyStructureWeatherDamage`, which cuts structure condition and resale value by up to 40% and writes a NAV haircut; energy settlement derates by that condition. The gaps: (1) the fire path in `createEventSystem` writes condition directly, bypassing the canonical resale-basis write; (2) the committed profit lens is a 1-day power/NAV proxy, not a structural-damage season. Hail swath geometry is crop-local only; panels take event-wide severity.

Method: docs first (root `README.md`, non-test `lat.md/`), then direct source reads. No runtime probe was run for this lens; all claims below are **source-verified**. No live provider was invoked and nothing outside this folder was modified.

## Lens

Extreme weather damaging structures only: do hail, derecho and blizzard reach panel/building condition and NAV, or are they advisory? Out of scope: crop yield depth, livestock, energy pricing except where structure condition changes them.

## Key design docs

- `lat.md/weather.md` — Field weather / Climate regimes / Seed and rate authority.
- `lat.md/enterprise-economics.md` — Diversified enterprises / Final energy settlement guards.
- `lat.md/events-markets.md` — Events / Event magnitude and breadth.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — structure/event tool groups and fallback schemas.

## Key source symbols (verified present)

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (`:283`), `#extremeEnabled` (`:375`), `#DEFAULT_ENABLED_EXTREME_PACK` (`:371`).
- `src/farmbench/engine/weather.ts#hailSwathIntensity` (`:1273`), `#hailDamageForField` (`:1318`).
- `src/farmbench/engine/events.ts#createEventSystem` (`:290`), `#STORM_DAMAGE_EVENT_IDS` (`:74`, private), `#STORM_OUTAGE_EVENT_IDS` (`:65`).
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (`:751`), `#MAX_STORM_STRUCTURE_DAMAGE_PCT` (`:101`, 40), `#applyMachineStormDamage` (`:874`).
- `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (`:433`).
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (`:559`), `#energyCapacityFactor` (`:120`), settlement derate (`:796`).
- `src/farmbench/engine/scoring.ts#structureWriteDownCents` (`:285`), `#environmentalQualityBreakdown` (`:339`).
- `src/farmbench/engine/observe.ts#buildObservation` (`:2280`), structure view (`:1955-1963`).
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens` (`:522`), lens entry (`:926-932`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Extreme signal](stage-2-extreme-signal.md)
3. [Hail swath](stage-3-hail-swath.md)
4. [Event registration](stage-4-event-registration.md)
5. [Structure entry](stage-5-structure-entry.md)
6. [NAV haircut](stage-6-nav-haircut.md)
7. [Profit](stage-7-profit.md)

## What works

- Extremes are catalog/backed and default-enabled; storm ids damage structures and machines with real condition/resale writes and notices.
- A damaged energy structure derates settled kWh at `diversified-enterprises.ts:796`; status publishes condition and `conditionFactor`.
- `buildObservation` exposes `structures[].condition`, `stormDamagePct`, `floodProtected`, `cause` and an enabling tool.
- Repair paths exist (`repair_structure`, `repair_infrastructure_asset`, incident responses).

## What is broken / missing

- **Medium:** fire path writes `condition` directly (`events.ts:511-519`) instead of using `applyStructureConditionWrite` (`machinery.ts:433`), so resale basis is not recomputed there.
- **Medium:** structure damage uses event-wide severity, not the field-local hail swath (`hailSwathIntensity`), so panels are not localized.
- **High:** profit lens is a 1-day power proxy (`lifecycle-drivers-environmental.ts:926-932`).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
