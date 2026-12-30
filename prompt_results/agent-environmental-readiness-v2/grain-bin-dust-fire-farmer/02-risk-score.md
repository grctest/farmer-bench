# 02 — Risk score

## Scope

`binDustFireRisk`; does hot humid grain raise a real, actionable score?

## Mechanics (source-verified)

- `src/farmbench/engine/bin-entry.ts#binDustFireRisk` (line 158) reuses the shared mycotoxin
  curve (`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`) over the lot's moisture,
  grain temperature and `wetHoldingHours`, then multiplies by a humidity factor (1.15 at
  RH ≥ 70%, 0.9 below 40%, 1 otherwise), capped at 100.
- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` computes
  `(moisture - 14) * (temperature - 10) * storageHours * profileCoefficient`.
  Consequence: the score is **0 until the wet-holding clock is positive**, because
  `storageHours` multiplies the whole expression.
- Actionable thresholds: advisory `> 40` (unexported
  `BIN_DUST_FIRE_ADVISORY_THRESHOLD` and the observation's literal 40) and loss
  `> 60` (`src/farmbench/engine/bin-entry.ts#BIN_DUST_FIRE_LOSS_THRESHOLD`, line 144).
  `binSafetyStatus` publishes both `advisory` and `lossRisk`.
- The grain temperature is whatever row is persisted; `store_grain` does not set it and no
  Night pass warms it. It is written only by `performBinEntry` from the day's air temperature
  when the lot has no reading. So a real hot bin is scored at the air temperature recorded at
  entry (or the provisional 25 °C in `get_storage_status`) rather than a self-heating grain
  temperature.

## Runtime probe

`probes/probe-orientation-risk.seed1.ts` (day 250, seed 1) — output
`probes/probe-orientation-risk.seed1.out`.

| Lot | Moisture / ~temp | Wet hours | `binDustFireRisk` | advisory | lossRisk |
|---|---|---|---|---|---|
| `LOT-SAFE` | 14% / 20 °C | none | 0 | false | false |
| `LOT-HOTDRY` | 14.5% / 38 °C | none | 0 | false | false |
| `LOT-WET0` | 22% / 30 °C | 0 | 0 | false | false |
| `LOT-WET12` | 22% / 30 °C | 12 | 44.16 | true | false |
| `LOT-WET48` | 22% / 35 °C | 48 | 100 | true | true |

Additional probe evidence:

- Humidity factor: the same `LOT-WET48` scores 100 at 84.8% RH (day 276) and 90 at 36.8% RH
  (day 143) — a real, bounded humidity effect.
- The observation surfaced a different number for the same lots (6.84 and 27.38; see
  [01-orientation.md](01-orientation.md)).
- `get_storage_status` returns the bare `mycotoxinRiskIndex` (38.4 for `LOT-WET12`), which is
  the pre-humidity-multiplier value; the dust-fire score is only in `get_bin_safety_status`
  and the observation.

## Gaps for an AI agent

1. **Hot dry grain scores 0.** A 38 °C, 14.5% lot is invisible to the dust-fire score, and a
   22% freshly harvested lot with `wetHoldingHours: 0` scores 0 until a Night advances the
   clock (9 h per Night in the probe). The score is therefore only predictive once the wet
   clock exists. This is defensible as a latent-risk formula, but it means the first
   observation of a newly binned wet lot shows no risk.
2. **No warming model.** `grainTemperatureC` is only ever written at bin entry (or by test
   state). A bin that sits in summer heat does not acquire a hot grain temperature, so the
   prompt's "hot humid bin" cannot arise from a stored lot unless a prior entry recorded the
   hot air temperature. Fix: update the grain temperature from night/ambient heat (or expose
   an explicit `measure_bin_atmosphere` writer).
3. **Two readouts disagree.** `binDustFireRisk` in the observation is scored on the day's air
   temperature rather than the lot's persisted grain temperature; an agent cannot trust the
   number it sees first. See finding F-05 in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict for this stage

**Live but partial.** The risk curve is real and sharp (0 → 44.16 → 100 with wet hours and
humidity), and the thresholds are wired to the loss path. It depends on wet-holding hours and
on a recorded grain temperature; a hot dry bin or a freshly binned wet lot scores 0, and the
observation's temperature basis differs from the entry tool's.

