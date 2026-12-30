# 4. Quality

## Scope

Does `potatoBlightQuality` and the timing adjustment reach harvest grade and cure
outcome?

## Design intent (source-verified)

- `potatoCureOutcome` (`crop-quality.ts:161`) takes `soilTempC`, `daysDelayed`,
  `blightPressure`, `cumulativeQuality`, `daysBeforeMaturity` and
  `excessNitrogenFactor`, returning `grade` (`US No. 1` / `US No. 2` / `sample`),
  `curingDays`, `storability` and `storageLossPctPer30Days`.
  `blight >= 0.55` forces `sample`; `storability >= 0.82` is needed for `US No. 1`.
- `harvestQualityOverlay` (`crop-quality.ts:1010-1045`) reads
  `field.cropQuality?.blightPressure` (fallback `1 - cumulativeQuality`), calls
  `potatoCureOutcome`, and returns `valueFactor = clamp(0.75 + 0.25 * storability, 0.8, 1)`
  plus the cure `grade` (capped by bruise).
- `harvestGradeForCrop` (`crop-quality.ts:2922`) applies the moisture/test-weight
  grade band; the lot grade is `worstGrade([...quality.grade, combine, moisture,
  sprout, ...])` at `crop-completion-harvest.ts:1533-1553`.
- `lat.md/crops.md#Crop quality and rotation memory` and `#Yield and harvest`
  describe this chain.

## Runtime verification (seed 1)

`probes/probe-intervention.seed1.ts` and `probes/probe-quality-profit.seed1.ts`:

| Arm (same seed, same cumulativeQuality 0.6, soil 12 °C, 3 d delay) | Cure grade | Storability | Overlay grade | Overlay valueFactor | Lot value per cwt |
|---|---|---|---|---|---|
| blight 0.1 | `US No. 1` | — | `US No. 1` | 0.9582 | 811 c (low_blight arm) |
| blight 0.8, no spray | `sample` | 0.63 | `sample` | 0.9057 | 460 c (unprotected arm) |
| blight 0.8, in-window spray (whole-field) | `sample` | 0.63 | `sample` | 0.9057 × timing 0.92 | 705 c (protected arm) |

- `potatoBlightQuality(0.75)` = 0.55 at the seed-1 peak, so a blight day really
  multiplies the stand's daily quality (and thus `cumulativeQuality`) even before
  the cure ladder.
- Harvest `harvestReport` carries `sprayedProtectant` and `diseasePressure`; the
  protected arm reported `sprayedProtectant: true`, the unprotected arm `false`.
- `qty` is unchanged by the timing factor (10,560 cwt in all three arms); blight
  affects value/grade, not lot quantity.

## What works

- `potatoBlightQuality` reaches `cumulativeQuality` and therefore biological yield
  (`yield.ts#biologicalYield`) and the cure overlay.
- `potatoCureOutcome` reaches harvest grade and lot value on the whole-field path:
  a 0.8 blight lot settles `sample` at 460 c/cwt versus 811 c/cwt at 0.1 blight.
- `potatoBlightTimingAdjustment` reaches the lot value (460 → 705 c/cwt with an
  in-window spray) but not the cure grade, because the 0.8 blight cure cap
  (`sample`) is worse than the timing grade (`US No. 2`).

## What is broken (for an AI agent)

1. **On the default zoned field the blight pressure input is lost.** The zoned
   harvest calls `harvestQualityOverlay` with `field.cropQuality` undefined
   (`crop-zone-commit.ts:524`), so it uses `1 - cumulativeQuality` instead of the
   weather-driven pressure. Combined with the missing timing branch (stage 3), the
   zoned quality outcome is indifferent to a protectant spray.
2. **The cure grade masks the timing grade at high pressure.** Both `sample` and
   `US No. 2` settle worse than `US No. 1`; at `blight >= 0.55`, `potatoCureOutcome`
   forces `sample`, so the protectant's `US No. 2` timing grade is unreachable and
   only its value factor survives. This may be intentional, but it means the
   prompt's "timing adjustment reaches harvest grade" is only true below 0.55.
3. `fallback blightPressure = 1 - cumulativeQuality` conflates blight with water,
   nutrient, heat, frost and pest quality losses, so any non-blight stress reads as
   blight pressure when the authored value is absent.

## Fix

- Pass the zoned stand's authored blight pressure (or the persisted field value
  from finding 1) into `harvestQualityOverlay` at `crop-zone-commit.ts:524`.
- Expose the cure outcome's inputs in the harvest report (blight pressure, soil
  temp, days delayed) so an agent can see why a lot settled `sample`.
- If timing grade is meant to lift a high-pressure lot, cap the cure grade rather
  than hard-forcing `sample` when a protectant was applied in window; otherwise
  document that at `blight >= 0.55` only value is protected.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **quality chain works on whole-field; zoned path drops the blight input**
