# Stage 3 - Development gate

Do `vernalizationProgress` and `vernalizationSatisfied` actually block jointing and heading
rather than only annotating the stand?

## Public surface

- `src/farmbench/engine/phenology.ts#vernalizationProgress`, `#vernalizationSatisfied`,
  `#effectiveGddForDay`, `#stageForStandGdd`, `#advanceCropStandTick`.
- `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`; `src/farmbench/engine/crop-zones.ts#advanceZoneTick`.
- Observation: `get_field_status` (`vernalizationProgress`, `vernalizationSatisfied`,
  `vernalizationDiagnosis`).

## What the design docs promise

`lat.md/crops.md#Crop development`: thermal advance is gated by vernalization and
photoperiod, and the stage ladder is GDD-driven. The prompt asks whether the requirement
gates stage advance and is observable.

## Source trace

- `vernalizationProgress = clamp(chillingHours / requiredChillingHours, 0, 1)`;
  `vernalizationSatisfied` is progress >= 1.
- `effectiveGddForDay(thermalGdd, vernalization, ...)` multiplies thermal GDD by the progress
  fraction, so an unsatisfied stand accrues GDD proportionally (0 at 0 hours, full at 600).
- `stageForStandGdd` computes the candidate stage from GDD and, when
  `vernalizationIncluded === true` and not satisfied, returns `vegetative` for any candidate
  of `flowering`, `grain_fill` or `mature` - so jointing/heading (`grain_fill` and beyond) is
  blocked, not merely annotated.
- Both are published in `get_field_status` with a diagnosis and enabling tool.
- The zoned path applies the same progress scaling to zone GDD.

## What works

- The gate is real in both GDD and stage: a warm-winter stand keeps accruing a little GDD but
  is pinned at `vegetative`, so it never reaches heading or maturity and cannot be harvested.
- The gate is observable with a reason and an enabling tool.
- Satisfied stands advance normally; non-vernalizing crops are untouched.

## What is broken or missing for an AI agent

1. **Inconsistent fallback between GDD and stage (Medium).** `quarterlyCropGdd` decides
   long-day via `photoperiodResponseClassForStand`, which falls back to
   `stand.cropId === 'winter_wheat'` when the catalog flag is absent, but `stageForStandGdd`
   blocks only when `stand.vernalizationIncluded === true`. A legacy winter-wheat stand
   without the flag would have its GDD scaled by vernalization while its stage could still
   advance to heading.
2. **No explicit jointing/heading stages.** The ladder is `vegetative` -> `flowering` ->
   `grain_fill` -> `mature`; the block covers `flowering` onward, so a stand is held at
   `vegetative` rather than at a named jointing stage. An agent cannot tell from the stage
   whether the block is vernalization or something else (the diagnosis string carries it in
   `get_field_status` but not in the observation readout).
3. **The observation readout has no satisfied boolean** (Low), so the two surfaces differ.

## How to fix

- Use one `isVernalizingStand(stand, catalogCrop)` predicate in both `quarterlyCropGdd` and
  `stageForStandGdd` (and in the zoned path) instead of two different fallbacks.
- Include the block reason and `satisfied` in the shared readout.
