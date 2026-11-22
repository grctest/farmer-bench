# Stage 1 — Orientation

## Intended behavior

The agent must see, before planting, every field's bounded crop history, years-since each crop last appeared, and a rotation-diversity score, so it can plan a sequence that avoids tight rotations. Design intent: `lat.md/land-water#Crop history and rotation` states that bounded field and zone history drives rotation penalties and acceptance, with `rotationAcceptance` and `yearsSinceHistoryCrop` evaluating rotations and `rotationDiversityIndex` scoring diversity. `lat.md/tools#Observations` says `buildObservation` projects farm truth into an `Observation` without leaking hidden state. `lat.md/tool-catalog#Observation and memory` assigns reads to `observeToolEntries` / `observabilityToolEntries`.

## What works now

- `get_field_status` is registered (`src/farmbench/tools/registry/observability.ts:91`) and returns per-field `fieldHistory` as the last four `{cropId, yearIndex, yieldPerAcre}` entries (`observability.ts:171`), plus zone rows when `include_zones` is set. Seed-1 probe returned `fieldHistory: []` for the single opening field `F-001` (40 acres), which is correct for new ground.
- `get_fields`, `get_zone_detail`, `get_grid_status`, `get_crop_guide` and `get_observation` are all exposed on seed 1 (probe `availableTools` list).
- The canonical opening for seed 1 has **one** field (`F-001`); multi-field rotation requires land acquisition, which is outside this persona's scope.

## What is broken or missing now

- **No acceptance / diversity / years-since readout (F-03).** A tool-name sweep (`listTools()`, 401 tools) finds no crop-rotation tool: `check_rotation` is the livestock *pasture* rotation tool (`src/farmbench/tools/registry/housing.ts:590`), not crop rotation. Nothing calls `rotationAcceptance` (`src/farmbench/engine/field-history.ts:66`), `rotationDiversityIndex` (`field-history.ts:120`) or `yearsSinceHistoryCrop` (`field-history.ts:32`) from the tool or observation layer.
- `buildObservation`'s `FieldObservation` (`src/farmbench/engine/observe.ts:169`, built at `observe.ts:648`) carries soil, crop, tillage, compaction and amendments but **no** `fieldHistory`, diversity or acceptance. The provider-loop observation therefore cannot carry these readouts.
- `get_field_status` surfaces the raw sequence only; the agent must compute years-since and diversity itself from `yearIndex`/`cropId`, with no published interval reference (`ROTATION_INTERVAL_YEARS` is exported but not tool-exposed).
- Zone history is even less visible: `get_zone_detail` shows zone soil/stand/prescription, not `priorCropHistory` (`src/farmbench/engine/crop-zones.ts:71`) or `zoneHistories` (`src/farmbench/engine/state/field-state.ts:91`).

## Exact fixes

1. Add a read-only `get_field_rotation` tool in `src/farmbench/tools/registry/observability.ts` that, per field (and per zone when present), calls `rotationAcceptance`, `yearsSinceHistoryCrop`, `rotationDiversityIndex` and `rotationPenaltyForFieldZone`, returning `{field_id, crop_id, years_since, required_interval_years, consecutive_years, diversity_index, penalty_factor, reasons}`. Source helpers already exist at `field-history.ts:66/32/120/338`.
2. Extend `FieldObservation` (`observe.ts:169`) and the field projection at `observe.ts:648` with an optional `history: {sequence, yearsSince, diversity, accepted}` object so the provider loop sees it without an extra call; keep it bounded (last four seasons) to preserve compactness.
3. Expose `ROTATION_INTERVAL_YEARS` (`src/farmbench/engine/crop-quality.ts:466`) through `get_crop_guide` so the agent knows each crop's published interval when reading raw history.
4. Surface `zone.priorCropHistory` in `get_zone_detail` so realism runs can inspect per-zone sequences.
