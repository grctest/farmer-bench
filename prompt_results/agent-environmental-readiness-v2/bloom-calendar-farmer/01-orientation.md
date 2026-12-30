# Orientation

## Scope

`get_apiary_quality`, `get_field_status`, observation alerts; can the agent see the bloom calendar, crop bloom stage, and the current nectar window?

## What the loop needs

An apiary-first agent has to answer three questions before it can act: where is a hive now, which fields are in bloom today, and how long is the nectar window? `lat.md/livestock.md` (Apiary) documents `apiaryObservationProjection` as the agent-facing readout and `lat.md/crops.md` documents `stage`/`predictedFloweringDay` for crop bloom state.

## What works

- `get_apiary_quality` returns one row per colony with `inBloom`, `forageIndex`, `forageDearthTicks`, `honeyGrade`, `storedGrade`, `honeyKg`, `placement`, `splitReady/Blockers`, `winterRisk`, `miteDynamics`, and an `enablingTool` hint (`src/farmbench/tools/registry/foundation.ts#apiaryQuality`). `evidence: source-verified, runtime-probed` (P1).
- `get_observation` publishes an `apiary[]` block with `bloomCalendar`, `nectarWindow`, `driftGeometry`, `forageIndex`, `forageGates`, and a `fields[]` block whose every row carries `nectarWindow` (`src/farmbench/engine/observe-views.ts#projectApiaryBlocks`, `src/farmbench/engine/observe-views.ts#fieldNectarWindow`). `evidence: source-verified, runtime-probed` (P1).
- `get_field_status` returns `nectarWindow` per field with `bloomActive`, `cutBlackoutUntilDay`, `basis`, `enablingTool` (`src/farmbench/tools/registry/observability.ts#derivedForField`). `evidence: source-verified, runtime-probed` (P1).
- Crop bloom stage is visible on the field row (stand `stage`, GDD, `predictedFloweringDay` via `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`). `evidence: doc-verified (crops.md), source-verified`.
- `manage_bees action=inspect` includes `projection` from `forageReadoutFor` (bloom/blackout, water, grade). `evidence: source-verified, runtime-probed` (P11).
- The `apiary:bloom` alert fires when the hive is outside the calibrated wildflower calendar (`src/farmbench/engine/bees.ts#apiaryAlerts`). `evidence: source-verified, runtime-probed` (P9).

## What is broken or missing

1. **[Medium] Bloom state disagrees across readouts.** At day 85 with a flowering canola seam field: `get_apiary_quality.inBloom=true`, `manage_bees inspect projection.bloomActive=true`, `get_observation.apiary[0].inBloom=false` (it uses `apiaryBloomActive(clock.day)` only), `get_observation.apiary[0].forageGates.bloom=0.3`, `get_field_status.nectarWindow.bloomActive=false`, and `manage_bees action=forage_report` says `blooming=true`. The tick itself charges the full 1.25 bloom bonus on that day. `evidence: runtime-probed` (P11, P3). See `src/farmbench/engine/observe-views.ts` (`inBloom: apiaryBloomActive(clock.day)`, `blooming: apiaryBloomActive(clock.day)`), `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` (defaults `bloomActive` to `true`, ignores the caller's field), `src/farmbench/engine/observe-views.ts#fieldNectarWindow` (requires `blooming && apiaryBloomActive`), and `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` (`forage_report`).
2. **[Medium] The nectar season itself is not published.** `nectar_season_start_day`/`nectar_season_end_day`/`daily_nectar_flow_kg` are live in `src/farmbench/catalog/data/apiary/apiary.json` but no read tool returns them. An agent has to infer the 60→240 season from the bloom calendar and a low-severity alert. `evidence: source-verified, runtime-probed` (P1, P9).
3. **[Low] `bloomCalendar` rows are anonymous.** `projectApiaryBlocks` maps `APIARY_BLOOM_CALENDAR` to `{startDay, endDay, active}` and drops `forage` (`dandelion`, `white_alsike_clover`, `sweetclover_alfalfa`, `goldenrod_aster`). The agent cannot tell what is supposed to be blooming, nor which window starts next. `evidence: source-verified, runtime-probed` (P1).
4. **[Low] The apiary-level `nectarWindow` is sourced from an arbitrary field.** `projectApiaryBlocks` picks `cutFields[0] ?? state.fields[0]`, not the colony's seam field, so on a multi-field farm each colony's `nectarWindow` describes the wrong field. `evidence: source-verified` (`src/farmbench/engine/observe-views.ts`, `projectApiaryBlocks`).
5. **[Low] `apiaryObservationProjection` publishes `forageGates.bloom = 1` unconditionally.** `apiaryObservationProjection` calls `forageGateFactors({ ..., blooming: true })`, so the `manage_bees inspect` gate breakdown never shows a bloom/dearth penalty. `evidence: runtime-probed` (P11), `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`.
6. **[Low] Tool schemas omit arguments the handlers read.** `manage_bees` advertises `site_kind` but `manageBeesPlace`/`manageBeesReposition` read `site`; `get_apiary_quality` omits `colonyId`. A model following the schema gets a `VALIDATION_ERROR` listing `allowedSites` and must retry. `evidence: runtime-probed` (P10), `src/farmbench/tools/input-schema-fallbacks.json`.
7. **[Low] `apiary:bloom` alert has no enabling tool and no window endpoints**; it also ignores a seamed field's crop bloom, so it fires falsely when a hive is on a flowering crop outside the wildflower calendar. `evidence: source-verified, runtime-probed` (P9).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`.
- Outcome: **Works, but the read surface is internally inconsistent**; fixes in `findings-and-fixes.md` F3 and F4.
