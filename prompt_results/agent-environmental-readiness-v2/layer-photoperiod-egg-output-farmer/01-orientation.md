# Stage 1 — Orientation

**Question:** does the flock readout expose light hours, lay multiplier and molt state *before* production is counted?

**Answer:** Yes for light hours and molt state, and yes for a correctly clocked lay multiplier — but only through `get_observation`. `manage_poultry action=status` publishes a *different*, clockless multiplier, and `poultryFlockObservation` itself publishes no multiplier at all.

## What works (source-verified)

- `src/farmbench/engine/poultry.ts#poultryFlockObservation` (`:1003`) projects `registered`, `photoperiodHours` (default 12), `daysToMolt`, `moltRecoveryRemaining` (45-day recovery), and an `enablingAction` that points at `manage_poultry action=light` whenever light is below `STIMULATORY_LIGHT_HOURS`.
- `src/farmbench/engine/observe-alerts.ts#herdDetailView input` (`:4240–4262`) calls `layerProductionFactor(herd, clock)` and merges two blocks into each layer/broiler herd observation:
  - `eggLay`: `uncollectedEggs`, `layingHead`, `layMultiplier` (clocked, therefore age-aware), `enablingTool: 'perform_species_chore action=collect_eggs'`;
  - `flock`: `registered`, `photoperiodHours`, `daysToMolt`, `moltRecoveryRemaining`, `enablingTool`.
- `src/farmbench/engine/observe.ts#HerdObservation` (`:1572–1590`) declares both fields; `src/farmbench/engine/observe-views.ts#herdDetailView` (`:4070–4071`) copies them, so they survive observability filtering. `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`:316`, `:338`) publishes the observation through `get_observation` in every phase, with no tool call cost.
- `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` `status` case (`:244–271`) reports per-batch `photoperiodHours`, `shellQualityPct`, `layMultiplier` and herd `moltCount`.
- `src/farmbench/engine/poultry.ts#poultryNextActions` (`:1060`) emits a `manage_poultry action=light` hint for any laying batch below 14 h and a `manage_livestock action=collect` hint once ≥12 eggs have accrued; `src/farmbench/tools/registry/foundation.ts` (`:1335`) appends these to every foundation read.
- The target is published, not hidden: `LAY_LIGHT_HOURS_MIN = 8`, `LAY_LIGHT_HOURS_MAX = 18`, `STIMULATORY_LIGHT_HOURS = 14` (`poultry.ts:40–42`). `lat.md/livestock.md#Poultry lifecycle and hatchery` publishes the same 8 h minimum / 14 h stimulatory point.
- Registration backdates the seeded laying batch by the 126-day rearing window with `ageOffsetDays` (`poultry.ts#registerPoultryCycle`, `:170–201`), so a point-of-lay flock is not silently suppressed for a season.

## Gaps

- **Divergent multiplier (`manage_poultry status`).** That handler calls `layerLayMultiplier(batch)` with **no clock** (`src/farmbench/tools/registry/poultry.ts:265`). With `clock === undefined`, `poultry.ts#layerAgeFactor` (`:673–679`) returns `1`, so an ageing or post-peak flock is shown at a multiplier above the value actually used by production (`get_observation`'s `eggLay.layMultiplier`, which is clocked). An agent reading only `manage_poultry status` overestimates its daily eggs.
- No readout breaks the multiplier into `lightFactor × shellFactor × ageFactor`, so a low number cannot be attributed without reading source. `poultryFlockObservation` carries no multiplier at all.
- Molt state is exposed as a recovery countdown and a `moltCount`, but not as the production factor currently applied (see stage 3).
- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts#herdStatus`, `:304`) does **not** carry `eggLay`/`flock`; it only appends `poultryNextActions`. The correct readouts require `get_observation`.

## Fix

- `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` `status` case: pass `state.clock` to `layerLayMultiplier(batch, state.clock)` so both readouts agree.
- `src/farmbench/engine/poultry.ts#poultryFlockObservation`: add `layMultiplier` and `{lightFactor, shellFactor, ageFactor}` to its return shape, and add `moltFactor`; publish them via `observe-alerts.ts` (`:4253–4259`).
- Cross-link `lat.md/tools.md#Observations` to the fact that only `get_observation` carries `eggLay`/`flock`; optionally mirror them into `foundation.ts#herdStatus` so the animals desk and the general briefing cannot disagree.

## Evidence

source-verified; no runtime probe (per instruction).
