# Stage 4 — Vernalization

Do winter/requirement crops accumulate vernalization days and gate stem
extension until satisfied?

## What is supposed to happen

`lat.md/crops.md` → "Crop development": winter crops accumulate chilling hours
and remain vegetative until the requirement is met; a warm autumn should be
diagnosable rather than a silent stall.

## What the code does

- `src/farmbench/engine/phenology.ts#vernalizationProgress(chillingHours, required)`
  returns `clamp(chillingHours/required, 0, 1)`.
- `src/farmbench/engine/phenology.ts#vernalizationSatisfied` gates on `>= 1`.
- `src/farmbench/engine/phenology.ts#stageForStandGdd` (lines 588-613) returns
  `'vegetative'` when a vernalizing stand is not satisfied and the GDD ladder
  would otherwise report flowering/grain_fill/mature.
- Chilling hours accumulate on the night tick in
  `src/farmbench/engine/agronomy.ts#createAgronomySystem` (vernalizationHoursDelta
  at ~1996-2003), full rate below `CHILLING_SOIL_TEMP_C = 7`, else 0.15.
- Required hours: `src/farmbench/engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS = 600`
  and `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`.

## What works

- The gate is real: a winter stand cannot report flowering/maturity until
  `vernalizationSatisfied`, and field status publishes the progress so a warm
  autumn is diagnosable (`lat.md/phenology` via `crops.md`).
- The persisted counter takes over from the elapsed-day proxy once night ticks
  have run.

## Gaps for an AI agent

- **Duplicate constant.** `600` is defined twice (`agronomy.ts:256`,
  `phenology.ts:134`). The Sync comment acknowledges it, but a change to one
  silently desynchronizes the gate from the accumulation (finding S-04).
- **No per-tick stage cap.** GDD keeps accruing while the stand is held at
  `vegetative`; once chilling is satisfied, `stageForStandGdd` returns the
  GDD-ladder stage directly, so a stand can skip from vegetative to grain_fill
  or mature in a single tick, bypassing stage-sensitive stresses (heat, pest,
  water Ky) that only apply in the intermediate stages (finding S-05).
- Vernalization only applies to the `long_day` response class
  (agronomy.ts:1143-1169), so a winter crop typed otherwise never accrues.

## Fix direction

- Import the single `VERNALIZATION_REQUIRED_CHILLING_HOURS` in agronomy instead
  of redefining `WINTER_WHEAT_CHILLING_HOURS`.
- Advance at most one stage per tick when the gate opens, or apply the missed
  stage-sensitive stresses retroactively.
