# Stage 1 — Orientation

Question: does the apiary readout expose colony water reserve, dearth floor and the next
enabling water action?

**Answer: mostly yes for the reserve and the action; the capacity/days-of-water and the numeric
dearth floor are not published, and the public tool descriptions omit water.**

Design intent (`lat.md`, source-verified): `lat.md/livestock.md#Apiary` describes colony health,
ration, siting, mite treatment and winter storage, and `lat.md/enterprise-economics.md#Apiary
quality` describes honey grade and forage; neither names a colony water resource. The live
water seam is documented only in source (`bees.ts#colonyWaterObservation`).

## What works

- **source-verified** `src/farmbench/engine/bees.ts#colonyWaterObservation` (lines 141–150)
  returns `waterL` and `waterStressed` (`reserve < COLONY_WATER_L_PER_TICK`, i.e. < 1 L), with
  `COLONY_WATER_DEFAULT_L = 4` for unrecorded colonies. A module augmentation at
  `bees.ts:152–157` adds both optional fields to `ApiaryObservation`.
- **source-verified** `get_apiary_quality` publishes them per colony:
  `tools/registry/foundation.ts:830,871–873` (`waterL`, `waterStressed`, `forageIndex`,
  `forageDearthTicks`). Tool registration is at `foundation.ts:187–194` (order 133).
- **source-verified** the state-derived apiary view publishes `waterL`, `waterStressed` and, when
  stressed, the enabling action: `engine/observe-views.ts:4357,4443–4447`
  (`enablingTool: 'manage_bees action=water'`); a farm-level `waterStressed` any() is at
  `observe-views.ts:1079–1080`.
- **source-verified** `engine/apiary-quality.ts#apiaryObservationProjection` publishes
  `waterL`/`waterStressed` (1272–1274, 1305–1306) plus `forageIndex`, `forageDearthTicks` and
  `forageDearth` (1276, 1307–1308). The projection thresholds
  `APIARY_PROJECTION_WATER_STRESS_L = 1` and
  `APIARY_PROJECTION_DEARTH_GRACE_TICKS = FORAGE_DEARTH_GRACE_TICKS` (1080–1082) match the tick,
  so the readout agrees with settlement.
- **source-verified** the agent-facing alert names the action:
  `bees.ts#apiaryAlerts:863–871` emits `apiary:water:<colonyId>` with
  `requires: 'manage_bees action:water with quantityL'` and
  `enablingTool: 'manage_bees action=water'`.
- **source-verified** the web client parses and shows the fields:
  `_astro/src/game/apiary-plan.ts:273–276` (`waterL`, `waterStressed`), `apiary-plan.ts:381`
  ("Water stressed" need), `_astro/src/components/game/apiary-desk.tsx:145,763`.
- **source-verified** drought/dearth is readable: `forageIndex` uses `FORAGE_DEARTH_FLOOR = 0.3`
  (`apiary-quality.ts:40,484`) and the tick's drought severity feeds it
  (`bees.ts:1111–1121,1281–1289`); the tool surfaces `forageIndex` and `forageDearthTicks`.

## Gaps

- **source-verified** no tank capacity or fill planning: `colonyWaterObservation` exposes only
  `waterL` and `waterStressed`. `maxWaterL = 300` lives in the refill handler
  (`registry-livestock-bees-actions.ts:445`), so the agent cannot tell how many litres to order
  (feeds finding F2/F6 in `findings-and-fixes.md`). No `daysOfWater` projection either.
- **source-verified** `waterStressed` is a single-tick boolean (reserve < 1 L), not a forecast;
  a colony with 1 L reads "fine" even though it runs dry after one tick.
- **source-verified** the numeric dearth floor (`FORAGE_DEARTH_FLOOR = 0.3`) is not a readout
  field; the agent sees only the resulting `forageIndex` and a dearth boolean/tick count. The
  dearth alert at `bees.ts:944–952` points to `manage_bees action=feed`, not water, so the
  joint water+dearth remedy is not suggested.
- **source-verified + committed-artifact** discovery gap: `manage_bees`'s public description
  (`tools/livestock/apiary.ts:51`) omits `water`, and `get_apiary_quality`'s description
  (`tools/registry/foundation.ts:193`) omits water and forage, while `lat.md` never documents
  the resource (finding F4).

## Fix

- `src/farmbench/engine/bees.ts#colonyWaterObservation`: add `maxWaterL`, `litresToFull`,
  `daysOfWater` and `requiredLPerTick`; mirror them in the three publication paths
  (`foundation.ts`, `observe-views.ts`, `apiary-quality.ts#apiaryObservationProjection`) and add
  `forageDearthFloor` beside `forageIndex`.
- `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (line 51) and
  `src/farmbench/tools/registry/foundation.ts:193`: name the `water` action and the
  water/dearth readout; add a "Water and dearth" subsection to `lat.md/livestock.md#Apiary`.

## Resolved since prior audit

Confirmed live here: `colonyWaterObservation` exists and is published on `get_apiary_quality`,
the state observation and the web desk; the water notice and observation both carry
`manage_bees action=water`; `forageIndex` and `forageDearthTicks` are readable. The earlier
"reserve displayed but not consumed" seam is gone (see `02-draw.md`).

Evidence: all items **source-verified**; no runtime dispatcher probe was run.
