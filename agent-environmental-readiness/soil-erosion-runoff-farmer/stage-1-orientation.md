# Stage 1 — Orientation

**Does the agent see each field's erosion and runoff exposure before damage accrues?**

## Intended design

[[lat.md/crops#Crops and soil#Soil]] promises that `[[src/farmbench/engine/soil.ts#erosionLossKgHaPerYear]]` and `[[src/farmbench/engine/soil.ts#phosphorusPotassiumRunoffKgHa]]` "price losses", and [[lat.md/land-water#Land, leases, and water#Drainage]] describes drainage and waterway sediment loss as a first-class consequence. [[lat.md/tools#Agent tools#Observations]] says compact views expose farm truth without leaking internals. An erosion-aware agent should therefore be able to read per-field slope, cover/residue, erosion rate, soil P/K against runoff thresholds, drainage/waterway state, and neighbour standing before choosing a tillage policy.

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:94-206`) is a real, paginated read (cursor/limit ≤25) that returns, per field: `texture`, `organicMatterPct`, `nitrogenKgHa`, **`phosphorusKgHa`, `potassiumKgHa`**, `ph`, `soilClass`, full `drainage` object, `tillageSystem`, `residueKgHa`, `cropQuality`, `fieldHistory`, and zones. This is the one surface where the agent can see the P/K values that drive the runoff thresholds and the soil class that drives slope.
- `broadcastObservation`/`get_field_status` also expose `soilWaterMm`, `soilTempC`, and `trafficable` (`observability.ts:160-166`; `FieldObservation` at `src/farmbench/engine/observe.ts:170-188`), matching [[lat.md/tools#Agent tools#Observations]].
- `get_community` (`src/farmbench/tools/registry/community.ts:109-118`) returns `communityReport(state)` — neighbours, standing bands, complaint counts — so the agent can see accumulated standing damage after a complaint fires.
- Schema surface is adequate: `get_field_status` accepts `field_id`/`field_ids` and `include_zones` (`src/farmbench/tools/input-schema-fallbacks.json`, key `get_field_status`), and `get_community` needs only `action`. No hand-written/closed-schema mismatch blocks these reads. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## What is broken or missing for an agent

- **No erosion view.** `FieldObservation` (`observe.ts:170-188`) stops at `tillageSystem`, `compaction`, `soilNitrateKgHa`, `residueKgHa`, `amendmentCount`, `intercropCompanion`. It has no `erosionLossKgHa`, no `slopePct`, no `coverPct`, no P/K, and no runoff field. `buildObservation`'s field mapping (`observe.ts:675-705`) mirrors exactly that omission. The agent cannot see the number the engine computes each tick, even though `field.erosionLossKgHa` exists in state (`src/farmbench/engine/state/field-state.ts:79`).
- **No runoff or water-quality view.** A repo-wide search of `observe.ts` for `erosion|runoff|complaint` returns zero matches. The alert assembly (`observe.ts:110-162` imports ~25 `…Alerts()` helpers) has no erosion, runoff, or complaint alert. There is no `get_erosion_status` / `get_runoff_status` / `get_water_quality_status` tool in `input-schema-fallbacks.json` or the registry.
- **Slope must be inferred indirectly.** `slopePct` is derived from `soilClass` (`agronomy.ts:565-569`: C→6%, B→3%, else 1%). `get_field_status` does return `soilClass`, so a careful agent *can* reconstruct it, but no tool or observation states the mapping or the exposure. [[lat.md/crops#Crops and soil#Soil]]
- **Bare fields are invisible to the seam.** Erosion/runoff only run when `managedField` is true (`agronomy.ts:562-563`: crop stand present or `residueKgHa` defined). Opening fields have no `residueKgHa` (`field-state.ts:54`, no setter in `scenario.ts`/`opening-scenarios.ts`), so an unplanted field — the most erosion-prone state — reports neither erosion nor runoff.
- **No enabling tool.** Nothing in `buildObservation` or the alert list tells the agent that `set_tillage_system` (stage 2) is the lever for erosion, nor that adding residue/cover changes the `coverPct` term. `get_profit_levers` may list generic levers but nothing erosion-specific is surfaced here.

## Verification notes

Sources opened: `src/farmbench/engine/observe.ts:170-188,675-705`, `src/farmbench/tools/registry/observability.ts:94-206`, `src/farmbench/tools/registry/community.ts:109-118`, `src/farmbench/tools/input-schema-fallbacks.ts:11-13,115-237`, `src/farmbench/engine/state/field-state.ts:54,79`, `src/farmbench/engine/agronomy.ts:562-569`. No runtime probe (EIO on `src/farmbench/cli.ts`).

## Fix pointer

See F-04 (expose erosion/runoff/complaint in `FieldObservation`, `get_field_status`, and `buildObservation` with `enablingTool: 'set_tillage_system'`) and F-05 (drop or widen the `managedField` gate) in [findings-and-fixes.md](findings-and-fixes.md).
