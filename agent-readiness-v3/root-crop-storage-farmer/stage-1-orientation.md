# Stage 1 — Orientation

## Intended behavior

The agent first reads its world before acting. `lat.md/tools#Observations` says `buildObservation` projects fields, soil, alerts and opportunities into one view, and `lat.md/tool-catalog#Info, compliance, and systems` lists `get_profit_levers` as a read-only catalogue of revenue/cost levers with prerequisite tools. `lat.md/crops#Soil` defines the soil model (water, temperature, nutrients, pH, compaction) that bounds root growth, and `lat.md/crop-operations#Quality grading` defines the potato blight/cure and sugar-beet quality records the agent must be able to see.

## What works now

Seed-1 probe (`get_field_status`, `get_crop_guide`, `get_profit_levers`, `get_soil_report`, `get_soil_status`):

- `get_field_status {fieldId:'F-001'}` returns `soilWaterMm`, `soilTempC`, `gddAccrued`, `trafficable`, plus the **root-specific** fields `blightPressure`, `cropQuality`, `fieldHistory` and `plowRequiredNext` (`src/farmbench/tools/registry/field-work.ts`). Once a potato stand is up, `cropQuality` reads `{cropId:'potato', blightPressure:…}`. This closes v2 RC5's "blight/rotation/plough state hidden" finding.
- `get_crop_guide {crop:'potato'|'sugar_beet'}` returns GDD target (`1350`/`1550`), stages, seed rates and a detailed bulletin covering zone planting, lots/markets, storage and sale.
- `get_soil_report {fieldId}` returns soil class (`B`, yield multiplier `0.85`), a low-confidence texture prior with pH/phosphorus/potassium/organic-matter analytes, and explicit limitations. `get_soil_status` now exists as an alias (v2 RC7 discovery gap closed).
- `get_profit_levers {focus:'storage'}` returns `{id:'storage', label:'Store and grade root crops', tool:'store_root_crop', requires:'a harvested lot'}` (`src/farmbench/engine/profit-opportunities.ts:58-62`). This is the advertised path into the root enterprise.

All reads are phase-independent (`*`), settle no state, and are the correct orientation surface.

## What is broken or missing now

No orientation blocker remains for this persona. Two notes:

- `soilTempC` is shown but there is no root-specific "germination forecast" in the orientation read; the zero-yield guard lives in the planting tool (stage 2), so an agent must call `plant_field` to discover a cold seedbed. This is acceptable but could be surfaced earlier.
- The `storage` profit lever requires "a harvested lot" but does not mention `build_root_storage` or the weight-unit constraint (stage 5). The lever is accurate but thin.

## Exact fixes

- Optional: add a `predictedGermination`/`minGerminationTempC` hint to `get_field_status` for planted-or-plantable root fields, reusing `germinationFactor` (`src/farmbench/engine/varieties.ts#germinationFactor`), so the cold-seedbed trap is visible before the planting call.
- Optional: extend the `storage` lever's `requires` text in `src/farmbench/engine/profit-opportunities.ts` to mention that `store_root_crop` auto-provisions capacity and that lot/structure weight units must match.
