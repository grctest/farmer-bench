# Stage 1 — Orientation

**Question:** can a root-crop agent see fields, crop guidance, soil/pH and profit levers before acting, using only public tools?

## Design intent

`lat.md/tools.md#Observations` says a compact observation exposes truth, alerts and a bounded `opportunities` list from the same catalog as `get_profit_levers`. `lat.md/tool-catalog.md#Observation and memory` lists the observability and profit-lever groups. `lat.md/crops.md#Soil` and `lat.md/enterprise-economics.md#Varieties and soil grading` describe the soil/pH and class view. `lat.md/tool-catalog.md#Markets and logistics` advertises `store_root_crop`, which the current lever catalog now surfaces.

## What works now (verified, seed 1)

- `get_field_status` is registered and returns real field state (fieldId, acres, trafficable, soilWaterMm, soilTempC, gddAccrued, crop, zones, prescriptions). Probe: `OK` (`src/farmbench/tools/registry/observability.ts`).
- `get_crop_guide` accepts `potato`/`sugar_beet` and returns a GDD/stage bulletin (1350 / 1550 °C-days). Probe: `OK`.
- `get_soil_report` is the real soil/pH tool; it returns soil class, class yield multiplier, lime status and analytes. Probe: `OK`.
- `get_profit_levers` is callable and **now includes a root-specific lever**: `{id:'storage', label:'Store and grade root crops', tool:'store_root_crop', requires:'a harvested lot'}` (`src/farmbench/engine/profit-opportunities.ts:58-63`). This closes v1 RC3's "no root lever" half.
- **RC7 schema half fixed:** the exported `get_profit_levers` schema now includes `focus` (merged from `COMMON_TOOL_ARG_KEYS`, `src/farmbench/tools/input-schema-fallbacks.ts:84,145-152`). Probe confirmed `focus` is present; v1 saw only `['action','dry_run']`.

## What is still broken or missing

1. **Root-critical state is invisible (RC5).** The probe's `get_field_status` payload contains no `field.cropQuality.blightPressure`, no `fieldHistory` and no `plowRequiredNext`. Those are exactly the state variables that drive potato cure grade (`src/farmbench/engine/crop-quality.ts:330-350`) and the post-root plough penalty (`src/farmbench/engine/crop-completion.ts:969-1008`). The agent cannot see the state it is supposed to manage.
2. **Two divergent disease signals (NEW-4).** `scout_field` exposes noisy generic weeds/insects/disease plus a `potato_late_blight` epidemiology (`src/farmbench/tools/registry/field-work.ts:440-516`), but the cure-driving pressure is a separate weather/wetness computation written to `field.cropQuality` only at night (`src/farmbench/engine/agronomy.ts:697-723`). The observable number is not the one that prices the lot.
3. **No `get_soil_status` alias (RC7).** The prompt's natural tool name does not exist repo-wide; only `get_soil_report` does. Probe: `SCHEMA get_soil_status MISSING`.
4. **Round-budget reality.** Morning allows five rounds (`src/farmbench/engine/clock.ts`); four orientation reads consume most of them. Observation carries up to four opportunities (`lat.md/tools.md#Observations`), which mitigates but does not remove the batching constraint.

## Exact fixes

- Extend `get_field_status` data (`observability.ts`) with `blightPressure` (from `field.cropQuality`), the last four `fieldHistory` entries, and `plowRequiredNext` / `plowRequiredSinceDay`.
- Make `scout_field` return the same cure-driving pressure as a labelled, noisy `blightPressure` field, sourced from `field.cropQuality.blightPressure` rather than only `pestPressureComponents` (`field-work.ts:440-516`). This unifies NEW-4.
- Register a `get_soil_status` alias for `get_soil_report`, or add it to the prompt's tool hint list.
- Add "build root storage" / "cure" guidance to `get_crop_guide` for root crops; the current bulletin is crop-agnostic.

## Verdict

**Mostly works.** The four orientation actions return real data, the root profit lever and `focus` schema are genuine fixes, but the enterprise's defining facts (blight, rotation, plough state) remain hidden and the natural soil-tool name is still wrong.
