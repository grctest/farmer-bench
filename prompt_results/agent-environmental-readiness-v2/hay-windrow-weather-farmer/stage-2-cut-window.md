# Stage 2 - Cut window

Does the cut start derive moisture from seeded weather rather than a caller-declared quality
label?

## Public surface

- `manage_forage action=schedule operation=mow_forage` -> `createOperationWorkOrder` with
  `effectData.kind = 'forage_field'` (`src/farmbench/tools/registry-work-order-forage.ts`,
  `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`).
- Completion: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` ->
  `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` ->
  `src/farmbench/engine/forage.ts#beginForageCut`.
- Direct alternative: `manage_pasture action=cut` (`src/farmbench/tools/registry/field-work.ts`).

## What the design docs promise

`lat.md/crops.md#Forage enterprise`: `beginForageCut` accepts only a matching forage stand or
measured pasture biomass, carries mowed acreage and available yield into the windrow, and a
field can be cut once per crop-year. `lat.md/weather.md#Daily weather`: seeded weather drives
moisture. `lat.md/weather.md#Forecasts`: the cut window is a skill-limited forecast read.

## Source trace

- `beginForageCut` reads `const weather = dailyWeather(seed, clock.day)` and sets
  `moisturePct = round(clamp(68 + (weather.relativeHumidityPct - 70) * 0.25, 55, 88))`.
  Moisture is state/weather-derived; `manage_forage` accepts no moisture argument, and the
  bale path reads the persisted windrow value, not a caller label.
- Cut eligibility: `forageCutBlockReason` requires a field, a published forage crop id,
  positive acres, an existing stand or pasture biomass, a matching crop
  (`forageSourceMatches`), a positive stand yield fraction
  (`gddAccrued / gddTarget × plantingFitness`), no prior cut this crop-year
  (`field.lastForageCutYearIndex` or a seam record), no other active windrow on the field,
  and a free windrow record slot (`MAX_FORAGE_FIELDS`).
- The schedulable tool refuses a `mow_forage` when a non-terminal harvest or mow order already
  exists on the field, and refuses `harvest` after a forage cut this year
  (`createOperationWorkOrder`).
- `forageCutWindow` (`src/farmbench/engine/forage.ts#forageCutWindow`) is a 3-day rain check
  (`precipMm > 1`) surfaced by `status` and the observation.

## What works

- No caller-declared quality or moisture label can enter a cut: the windrow moisture and
  quality come from weather plus the stand's persisted `cumulativeQuality`.
- The double-count guard is real in both directions: normal harvest is refused after a
  forage cut, and pasture cut refuses a second cut in the same crop-year.
- Cut acres are bounded by the stand/pasture area, and mowed acres (not field acres) drive
  the bale quantity later (`baleForage` uses `windrow.cutAcres`).

## What is broken or missing for an AI agent

1. **Regime and microclimate bypass (High).** `beginForageCut` and `advanceCuring` call
   `dailyWeather(seed, day)` with the default `normal` regime, and the status/observation cut
   window does the same. Every other weather reader goes through
   `src/farmbench/engine/weather.ts#weatherForRunDay` / `#weatherForStateRead` /
   `#weatherForField`, which apply the persisted climate regime, storm gust, regime solar/wind
   multipliers and field microclimate. Under a drought regime the forage path still draws
   normal rain (which adds +9% moisture per rain hit), and a frost-pocket field cures like a
   neutral one. `state.runConfig.weatherSeed` is also ignored; the session seed is used.
2. **Cut window is rain-only (Low).** `forageCutWindow` counts wet days only. Drying in
   `advanceCuring` is `max(0, meanTemp - 8) × 0.45 + (100 - RH) × 0.12`, so humidity and heat
   - the lens's stated drivers - never inform the advice.
3. **Partial-pasture mow silently no-ops (Medium).** For a pasture field with
   `pastureAcres < field.acres`, the schedule action validates the cut with `acres =
   pastureAcres` but passes the caller's input (no acres) to `createOperationWorkOrder`,
   which sizes the order from `field.acres` (`acresForZoneCreate` fallback). At completion
   `beginForageCut` re-checks with `order.acres > sourceAcres` -> `CAPACITY_EXCEEDED`, and
   `applyForageWorkOrderCompletion` returns the state unchanged for a failed cut. The order
   completes (fuel, wear, hours) with no windrow and no notice.
4. **Parallel free path (Medium).** `manage_pasture action=cut` mints `hay`/`silage` inventory
   directly from standing pasture (`field-work.ts`) with no moisture, curing, storage-capacity
   or machine gate, sharing only the annual `lastForageCutYearIndex` guard. It is the only
   in-year hay source that needs no mower, which undercuts the enterprise economics.
5. **Horizon mismatch (Medium).** Both published forage crops are fall-planted: alfalfa
   10 Aug-10 Sep with harvest months May/Jun/Aug/Sep, cover mix 1 Sep-5 Oct with a spring
   harvest (`src/farmbench/catalog/data/crops/alfalfa.json`,
   `src/farmbench/catalog/data/crops/cover_mix.json`). From a day-1 opening with no stand, a
   365-day run can only cut pasture biomass or a late-season alfalfa cut; the catalog
   harvest windows mostly fall in year 1. The forage seam has no month gate of its own, so a
   cut is possible whenever the GDD fraction is positive, but the season plan promised by the
   docs is largely out of horizon.

## How to fix

- Thread regime-aware weather into the forage seam: replace `dailyWeather(seed, day)` with
  `weatherForRunDay({ seed: state.runConfig?.weatherSeed ?? seed, climate: state.climate, yearIndex: clock.yearIndex, day, climateCatalog })` in `beginForageCut`, `advanceCuring`, the status cut window and the observation slice; use `weatherForField` when a field id is known.
- Size the mow order from the same acres the block check used (`orderInput = { ...input, acres }` for pasture fields).
- Make `applyForageWorkOrderCompletion` surface a failed cut as a notice with the refusal code instead of silently returning.
- Add humidity/heat terms (or the `advanceCuring` drying formula itself) to `forageCutWindow`.
- Either price the pasture-cut path like the forage seam (moisture/curing/storage) or document it as a distinct low-fidelity path; do not share the annual guard silently.
- Publish a forage crop that can be cut inside year 0 (or seed an alfalfa stand in the opening) so the lens is reachable in a 365-day run.
