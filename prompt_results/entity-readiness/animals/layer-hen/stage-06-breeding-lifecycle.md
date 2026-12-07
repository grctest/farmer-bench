# Stage 6 - Breeding and lifecycle timing (too early, too late)

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Incubation | `src/farmbench/engine/poultry.ts#setIncubatorEggs` stamps a dated batch; `#advanceHatcheryNight` hatches only when `clock ordinal - setOrdinal >= INCUBATION_DAYS` (21) | source-verified |
| Night caller | `src/farmbench/engine/labor-system.ts` calls `advanceHatcheryNight` then `advanceLayerProgramNight` in one Night pass | source-verified |
| Placement | `#placeChicks` requires phase `rearing`, `hatched > 0`, `birdCount == 0`, and housing capacity | source-verified |
| Rearing -> laying | `#advanceLayerProgramNight` flips a layer batch to `laying` at `PULLET_REARING_DAYS` (126) | source-verified |
| Age curve | `#layerAgeFactor` returns 0 before 126 days from placement, ramps to 1 by ~300, declines to a 0.6 floor | source-verified |
| Growth curve | `SPECIES_GROWTH_CURVES.layer`: birth 0.04 kg, wean 0.5, market 2.0, mature 2.0, daysToMarket 126, FCR 2.2, lifespan 540 (`src/farmbench/engine/livestock-growth.ts`) | source-verified |
| Calibrated horizon | `SPECIES_LIFECYCLE_BASELINES.layer`: daysToMarket 540, mortality 0.0002, manure 0.025 (`src/farmbench/engine/calibrated-livestock.ts`) | source-verified |
| Advisory survivor helper | `#survivorsAfterDays` has no caller outside `calibrated-livestock.ts` (repo-wide grep) | source-verified |

## Findings

### LH-F01 - Registering a mature flock suppresses eggs for 126 days (High)

`#registerPoultryCycle` seeds a `laying` batch for an existing flock with `placementYearIndex/placementDay = today`. `#layerAgeFactor` then computes age 0 from that stamp and returns 0 until `PULLET_REARING_DAYS` (126), so `#layerProductionFactor` reports `multiplier: 0` and the flock lays nothing for 126 days even though it was bought at point of lay (purchase age 126). Registration is advertised as unlocking incubation/lighting/molt, so an agent that does the right thing loses ~4 months of eggs; an unregistered flock keeps the generic 0.85/head/day accrual.

- Fix: in `poultry.ts#registerPoultryCycle`, backdate the seed batch placement by `PULLET_REARING_DAYS` (or persist an explicit `ageDays` on `PoultryBatchState` and have `#layerAgeFactor` prefer it), and add a note to the register response.
- Positive regression: buy 60 layers (age 126), register, advance 7 days -> egg product units > 0 and `poultryFlockObservation.daysToMolt === 0`.
- Negative regression: hatch a fresh cohort -> 0 lay before day 126 from placement.

### LH-F03 - Layer placement does not reset the age clock (Medium)

`#placeChicks` resets `daysSinceBirth`/`avgWeightKg` for broilers only; the comment explains that age-keyed mechanics need day zero. For layers the same problem exists on the herd-level age used by `cullClassForHerd` (`age >= 400`): a young placed cohort inherits the older flock's `daysSinceBirth`, so a herd can be classified `spent_hen` while it still holds pullets.

- Fix: either reset/clamp herd age for layers on placement as well, or key `cullClassForHerd` for layers to the oldest and youngest batch ages (`poultryCycle.batches[*].placement*`), not just the herd clock.
- Positive regression: place a cohort into a 450-day herd -> cull class reflects the young cohort (e.g. `prime` while the oldest batch is below 400 with condition > 2).
- Negative regression: an aged flock with no placed cohort stays `spent_hen`.

### LH-F05 - Market-weight drift between prompt and source (Low)

The prompt cites a 1.8 kg layer market weight; current `SPECIES_GROWTH_CURVES.layer` has `marketWeightKg: 2` and `matureWeightKg: 2`. The 126-day and 540-day curves are correctly separate (growth curve vs calibrated baseline). Documentation/prompt drift only.

- Fix: update the prompt text to 2.0 kg, or restore a 1.8 kg market weight if that was intended; keep `matureWeightKg` distinct from market weight.
- Positive regression: `weightAtAgeKg('layer', 126)` equals the documented market weight.
- Negative regression: broiler weight untouched.

### LH-F06 - `survivorsAfterDays` is advisory (Low)

The prompt requires recording whether the re-export has a live caller; it does not. No defect in itself - it is a pure helper - but it must not be cited as evidence that mortality is wired. Live mortality comes from `settleMortality`.
