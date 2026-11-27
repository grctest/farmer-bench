# Stage 4 — Manure and buffers

## Question

Driving `applyManureToZones`: does `bufferMaskBlocked` keep setbacks from being spread even when the pass is partial?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health:43-47` says `applyFertilizerToZones` and `applyManureToZones` spread nutrients into zones and that `bufferMaskBlocked` enforces setbacks. `lat.md/environmental-systems.md#Manure application:13-17` says application converts manure into nutrients subject to setback and winter-ban rules, with `manureSetbackCheck` enforcing distances (`manure-application.ts#manureSetbackCheck`). `lat.md/tool-catalog.md#Field and animals:13-17` lists `apply_manure`/`manage_manure`. `lat.md/compliance-trade.md#Application label checks` says BUFFER is a blocking label reason for sprays.

## What works

- `applyManureToZones` is a correct kernel when called directly. With two 20-acre plots and `targetZoneIds ['Z-WORK']`, only the worked plot gained N (95 → 95.464) and organic matter (4.2 → 4.22); the clean plot stayed at baseline; a single log entry named `Z-WORK` (`p03` `E_zoneManure`).
- Setback arithmetic is live in the field-level tool: `apply_manure` calls `manureSetbackCheck`, reduces `efficacyFactor`, records a `manure_runoff` violation, and warns (`registry/manure.ts:465-491`). Winter, frozen-ground, rain, and incorporation gates are similarly priced (`:399-455`).
- `bufferMaskBlocked` works as a pure predicate: distance 5 m vs buffer 15 m → `true`; 50 m → `false`; undefined distance → `false` (`p03` `D_buffersDriftWeather`).

## What is broken or missing for an AI agent

- **`applyManureToZones` has no live caller.** The caller scan found zero non-definition call sites (`p06`). `grazing.ts#penManureZoneSpread:551` builds an input "built exactly to the frozen signature" (`:522,546-547`) but itself has no caller, and `grazing.ts:690` only uses `penManureKgPerDay`. The per-zone manure seam is a published, uncalled island.
- **`bufferMaskBlocked` also has zero live callers** (`p06`). Setbacks on the live spray create path come from the label engine's BUFFER cut (`work-order-label-checks.ts#BLOCKING_LABEL_REASONS:226-232`), not from this buffer mask; on the live manure path the setback reduces efficacy but **still applies** the manure ("free will with fines", `registry/manure.ts:456-491`) and no per-cell mask is used.
- **The live `apply_manure` tool never touches zone truth.** It writes `field.soil` only (`registry/manure.ts:570-578`, `applyNutrients(field.soil, scaled.soilApplication)` and `withOrganicMatter(...)`); `field.zoneSoils` and `field.zones` are untouched. Under `realism_v1` the zone crop reads a different soil pool, so a manure application has no local partial effect and no clean half.
- **No setback geometry to respect at seed 1.** The opening field has no `distanceToWaterM`/`distanceToWellM`/`distanceToHouseM` values (`p03` `F_tools`), so the agent cannot even formulate a setback-respecting partial pass through the public reads.
- The dead helper applies manure even when breached: with `distanceToWaterM:2`, `distanceToWellM:5`, `distanceToHouseM:5`, `setbackBreach:true` and `efficacyFactor 0.5`, the worked zone still gained N (`p03` `E_zoneManure`) — there is no "blocked cell" path.

## Fix

1. Wire `penManureZoneSpread` (or a new `apply_manure` zone branch) into a live tool/dispatcher path and call `applyManureToZones` with the resolved `targetZoneIds`, writing results to `field.zoneSoils`/`zoneApplicationLogs`.
2. Call `bufferMaskBlocked(distance, bufferM)` per target zone/cell before depositing; on a blocked cell, skip the application and emit a `SETBACK_BLOCKED` result instead of only discounting efficacy. Keep the violation/fine path for deliberate breaches.
3. Populate field setback distances in the realism opening (or a read tool) so the agent can see them, and add a `get_zone_detail` setback field.

## Evidence citations

`p03.out` `E_zoneManure`, `D_buffersDriftWeather`, `F_tools`; `p06.out` `applyManureToZones count 0`, `bufferMaskBlocked count 0`; `src/farmbench/tools/registry/manure.ts:162-211,465-491,570-613`; `src/farmbench/engine/grazing.ts:502-589`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:940-1062`; `lat.md/spatial-internals.md#Cell nutrient and spray health:43-47`, `lat.md/environmental-systems.md#Manure application:13-17`.
