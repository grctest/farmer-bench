# Stage 5 - Decision

Can the agent act on pressure with a scouting or treatment work order that
mutates disease state?

## What works

- `scout_field` returns the epidemiology report with `economicThreshold`
  (`src/farmbench/tools/registry/field-work.ts:918`,
  `src/farmbench/tools/registry/field-work-advisory.ts:271`).
- `spray_field` records the current crop stage and the booking gate refuses
  label-rate breaches and duplicate same-product passes
  (`lat.md/precision-agronomy.md#Pest pressure`; code
  `src/farmbench/engine/application-constraints.ts`).
- A recent targeted fungicide is detected by `sprayControlRecently` and cuts
  `infectionPressure` to 30% (`src/farmbench/engine/crop-zones.ts:1639-1658`),
  so the treatment decision mutates the disease input.
- `pestObservationAlerts` raises a `spray_field` alert when an above-threshold
  scouting read exists (`src/farmbench/engine/pests.ts:634-699`).

## What is broken or missing

- The decision is only as good as the profile selection: `pestObservationAlerts`
  derives pressure generically from scouting history and the same scalar for
  weeds/insects/disease (`pests.ts:665-677`), so a disease alert can be raised
  from a record that was about weeds.
- `pestForecastAlerts` scans every `PEST_PROFILES` entry for the crop and keeps
  the maximum pressure (`src/farmbench/engine/observe-alerts.ts:1916-1942`),
  bypassing `profileForCropState`; it does filter the crop and susceptible
  stage inline (`:1917-1924`) but it can still alert on a provisional profile
  that settlement would never select.
- No tool exposes the leaf-wetness/infection inputs to a spray decision
  directly; the agent must chain scout -> spray.

## Fix

- Tag scouting records with the focus/guild and use it in
  `pestObservationAlerts`.
- Use `profileForCropState` in `pestForecastAlerts`.
- Include `leafWetnessHours` and `infectionPressure` in the spray tool's
  precondition payload.
