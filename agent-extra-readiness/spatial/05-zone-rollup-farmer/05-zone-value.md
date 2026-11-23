# Stage 5 — Zone value

## Question

Trace `zoneCropValues`: is zone crop value consumed by scoring to produce NAV, or left as an unused reader?

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` says `zoneCropValues` "values zone crops". `src/farmbench/engine/realism/zone-nav.ts` header says zone stands are "the finer truth when present — summed per zone with no double count against the field stand" and that `scoring.ts cropAssetValues` delegates to it first. `lat.md/scoring.md#NAV and outcomes` says NAV is assembled from domain pricers.

## What works

- There is a genuine live caller chain: `src/farmbench/engine/scoring.ts#defaultPricers:84-91` binds `cropValues: (state) => cropAssetValues(state)`; `#cropAssetValues:713-742` calls `zoneCropValues(state, field)` at line 719 and, when non-null, adds its `growing`/`perennial` to the NAV crop total; `#computeNav:477` consumes `pricers.cropValues` at line 355; `#scoreFarmRun:596` calls `computeNav` for opening (610) and terminal (614) NAV. NAV also reaches the lender Night pass (`finance/lending-night.ts:120,136`) and the facade (`facade.ts:305`). This is a real scoring path, not a test-only helper.
- `zoneCropValues` (`zone-nav.ts:19-58`) correctly avoids double counting: it either values the zone stands or returns `null` so the field stand is used.

## What is broken or missing for an AI agent

- **The reader is effectively null on every tool-planted zone.** It filters zone stands with `zone.cropStand.valuation !== undefined` (lines 32-37). `src/farmbench/engine/crop-zones.ts#plantZone:394-445` builds stands with `createCropStand(...)` and never supplies `valuation`; `src/farmbench/engine/crop-zone-commit.ts` only *reads* `zone.cropStand?.valuation?.referencePriceCentsPerUnit` at line 233. `src/farmbench/engine/zone-observability.ts:151-152` even documents "Stands without valuation terms (never produced by the planting tools)".
- `--seed 1` probe: after planting 4 ac + 36 ac zones and running 1460 ticks, both zone stands reached `stage: "mature"` but `zoneCropValues → null`, `get_nav_breakdown.growingCrops → 0`, `zones → []`. Injecting a valid `valuation` into the same stands produced `{growing: 3693175, perennial: 0}` and raised NAV by exactly 3,693,175c (10,680,767 → 14,373,942). The live branch is one missing field away from working.
- The same filter empties `zoneGrowingLines` (`zone-observability.ts#zoneGrowingLines:135-177`), so the agent's `get_nav_breakdown zones` section cannot corroborate zonal value.

## Fix

1. In `src/farmbench/engine/crop-zone-commit.ts` (plant branch, ~lines 180-215), build the `valuation` record the same way `src/farmbench/engine/crop-completion.ts:664-674` does (kind `annual`/`perennial`, reference price from the catalog crop, `PROVISIONAL_HARVEST_COST_RATE`, cuts/life/establishment terms) and pass it through `ZonePlantInput` into `crop-zones.ts#plantZone`, which should spread it into `createCropStand`.
2. Validate with a seed-1 dispatcher probe that `zoneCropValues` is non-null after `plant_field`, that `get_nav_breakdown.zonesTotal > 0`, and that `computeNav` growing bucket matches the sum of per-zone lines.
3. Keep the `null` fallback for genuinely valueless stands (e.g. legacy fixtures), but make tool-planted zones always carry valuation.

## Evidence citations

`src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:19-58` (filter 32-37); `src/farmbench/engine/scoring.ts#defaultPricers:84-91`, `#cropAssetValues:713-742`, `#computeNav:355,477`, `#scoreFarmRun:596-614`; `src/farmbench/engine/crop-zones.ts#plantZone:394-445`; `src/farmbench/engine/crop-zone-commit.ts:233`; `src/farmbench/engine/zone-observability.ts#zoneGrowingLines:135-177`; `src/farmbench/engine/crop-completion.ts:664-674`; `--seed 1` probes `AFTER PLANT zoneCropValues null`, `FINAL zoneCropValues null`, `BEFORE/AFTER valuation nav`.
