# 1. Orientation

**Lens question:** Can the agent see temperature, rain, wind, the forage index
and the treatment guard before honey is lost?

**Verdict:** Mostly works — `get_observation` exposes the weather drivers and
the per-hive gate breakdown; the dedicated `get_apiary_quality` read publishes
the index without its drivers. `get_bee_treatment_guard` works but returns
`NOT_FOUND` in one common case.

## Design intent (docs)

- `lat.md/weather.md#Daily weather` — seeded daily temperature, precipitation,
  humidity and wind are the exogenous truth; `weatherForStateRead` is the single
  regime-aware resolver for read paths.
- `lat.md/livestock.md#Apiary` — colonies forage under weather and placement
  constraints; `apiaryObservationProjection` derives siting, forage, bloom,
  mite and winter risk for observation and `get_apiary_quality`.
- `lat.md/livestock.md#Winter ration and honey storage` — honey storage and
  winter deficit settle from ambient temperature/humidity.

## Current implementation (source)

- `src/farmbench/engine/observe.ts#buildObservation` publishes a top-level
  `weather` object (`tMinC`, `tMaxC`, `precipMm`, `windMs`,
  `relativeHumidityPct`, work windows, forecast outlook) and, per colony, an
  `apiary` row with `forageIndex`, `forageGates` (temperature/wind/rain/frost/
  bloom/smoke/drought/grounded), `honeyKg`, `waterL`, `waterStressed`,
  `inBloom`, `splitReady`, `winterRisk`, `miteDynamics`.
- `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` populates the
  per-hive `forageIndex` and `forageGates` from `settlementForageIndex` and
  `forageGateFactors` using the resolved `weatherView`.
- `src/farmbench/tools/registry/foundation.ts#apiaryQuality` (tool
  `get_apiary_quality`) calls `forageReadoutFor`, which resolves the same
  state-read weather and returns `forageIndex`, `inBloom`, `waterL`,
  `waterStressed`, `droughtSeverity`, `smokeTaintPct`, `sitingHazardFactor`,
  `driftExposureFactor`, `winterRisk`, `honeyGrade` and `splitBlockers`.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesForageReport`
  (`manage_bees action=forage_report`) returns `weather` (`tMaxC`, `tMinC`,
  `windMs`, `precipMm`), `blooming`, `bloomFieldIds`, `forageIndex` and
  `geographyFactor`.
- `src/farmbench/tools/livestock/bees.ts#beesToolEntries`
  (`get_bee_treatment_guard`) reports mite load, honey on hive, withdrawal and
  condemnation; without `colonyId` it picks the first honey-bearing colony.
- `src/farmbench/engine/observe-alerts.ts#apiaryStorageAlerts` raises only
  taint and hold alerts for the apiary; there is no flight/dearth alert.

## Evidence

- `source-verified`: `buildObservation` `weather` shape
  (`src/farmbench/engine/observe.ts:4440`) and `ApiaryObservation.forageGates`
  (`src/farmbench/engine/observe.ts:2461`).
- `runtime-probed` (seed `1`, `get_observation` at day 1):
  `weather = { tMaxC: 11.6, tMinC: -1.3, precipMm: 0.8, windMs: 11.1 }`,
  per-colony `forageGates = { temperature: 0.2, wind: 0.2, rain: 0.84, frost: 0.7, bloom: 0.3, smoke: 1, drought: 1, grounded: false }`,
  `forageIndex = 0.024`.
- `runtime-probed` (seed `1`, `get_apiary_quality` on an established colony):
  returns `forageIndex`, `inBloom`, `waterL`, `waterStressed`,
  `droughtSeverity`, `honeyGrade`, `winterRisk` — but no weather values, no
  `flyable`, no `groundedReason`, no `forageGates`.
- `runtime-probed` (seed `1`): `manage_bees action=forage_report` returns
  `forageIndex`, `geographyFactor`, `weather`, `blooming`.
- `runtime-probed` (seed `1`): `get_bee_treatment_guard {}` returned
  `NOT_FOUND` with `{ colonyId: "", condemns: false }` after a colony with
  zero honey was established; `{ colonyId: "B-001" }` returned `OK`.

## What works

- Weather truth is visible through `get_observation` (top-level `weather`) and
  the per-hive `forageGates` breakdown shows which gate suppresses flight.
- `forage_report` gives a quick weather + forage + geography read.
- `get_apiary_quality` reports the same `forageIndex` value the tick settles
  (`forageReadoutFor` shares `settlementForageIndex`).
- `get_bee_treatment_guard` works when given a colony id.

## Gaps

1. **Dedicated apiary read omits the drivers.** `get_apiary_quality` returns a
   single `forageIndex` with no `tMaxC`/`precipMm`/`windMs`, no `flyable` /
   `groundedReason` and no `forageGates`. An agent reading only the apiary tool
   cannot tell whether the index is low because of rain, wind or cold.
2. **Treatment guard defaults to the wrong colony.** With no `colonyId` it
   looks for the first honey-bearing colony; if every colony has zero honey it
   returns `NOT_FOUND` even though live colonies exist.
3. **No proactive forage/grounding alert.** `observe-alerts.ts` only surfaces
   taint/hold; a driving-rain day or accumulating forage-dearth ticks produce
   no alert, so an agent must poll `get_observation`.

## Fixes

- `src/farmbench/tools/registry/foundation.ts#apiaryQuality`: add
  `forageGates: projection.forageGates`, `flyable: projection.flyable`,
  `groundedReason: projection.groundedReason`, and the resolved
  `weather: { tMaxC, tMinC, windMs, precipMm }` to each row.
- `src/farmbench/tools/livestock/bees.ts#beesToolEntries`: when no
  honey-bearing colony exists, fall back to the first live colony and set
  `noHoneyByHive: true` instead of returning `NOT_FOUND`.
- `src/farmbench/engine/observe-alerts.ts#apiaryStorageAlerts` (or a new
  `apiaryForageAlerts`): emit an alert when `forageGates.grounded` is true or
  `forageDearthTicks` exceeds the dearth grace, with enabling tool
  `get_apiary_quality` / `manage_bees`.
