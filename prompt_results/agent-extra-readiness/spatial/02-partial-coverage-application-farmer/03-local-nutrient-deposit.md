# Stage 3 — Local nutrient deposit

Question: drive `applyFertilizerToZones` on half the field at double rate — does only the worked zone gain N/P/K and burn locally?

## Source-verified call chain

`src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones:523-...` accepts `workedFraction?: number` (`:535`) and applies `coverageCappedRate` at `:546`. Live caller: `crop-zone-commit.ts#applyZoneDECommit:547-557` derives `workedFraction = zoneWorkedFraction(order, zoneId)` and calls the helper with the covered zone's `ZonePlot` list; `applyZoneDECommit ← scheduler/index.ts:1000 ← runScheduler ← createSchedulerSystem ← runTick`. `writeZonePlots` then persists the mutated soil into `field.zoneSoils[zoneId]`.

## Runtime probe [runtime-probed]

`pure.ts`: `coverageCappedRate(2, 0.5) = 1`, `coverageCappedRate(2, 1) = 2`. The helper deliberately caps a double-rate half pass to a full-rate equivalent on the covered half.

## What works / what is broken

**Works:** only target zones' `ZonePlot.soil` are mutated; half coverage is recognized through the `workedFraction` input.

**Broken for the lens:**
- **F2** — the doubled per-acre rate is neutralized by `coverageCappedRate`, so no over-rate burn is produced by the documented path. `lat.md/spatial-internals.md#Cell nutrient and spray health` says the cap "scales a partial pass rate by min(1, workedFraction) so a 2× rate over half a field cannot deposit double concentration on the covered half" — an agent expecting local burn must instead apply >2/0.5 = 4× nominal to see >1× concentration.
- **F1** — `field.zoneSoils` is not written into grid rasters: grep shows `layers.nitrogenKgHa[` written only at `layers.ts:109,150-152`. The burn kernel at `grid-tick.ts:599-613` reads those rasters, so the zone gain does not become a cell burn.

## Fix

Expose the rate-capping rule in `fertilise_field`'s tool description and status result (show applied vs nominal rate), and bridge `zoneSoils` into grid cells at zone completion (F1 fix). Add a seeded test asserting a half-field 2× pass deposits label-rate N on covered cells and no N on headland.
