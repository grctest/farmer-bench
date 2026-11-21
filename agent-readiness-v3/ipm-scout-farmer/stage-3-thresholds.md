# Stage 3 — Thresholds

Do degree-day pressure, disease-infection pressure and economic thresholds actually drive a treat/wait decision the agent can act on?

## Intended behavior

`lat.md/precision-agronomy.md#Pest pressure` says `pestDegreeDayPressure` and `economicThresholdPressure` set the intervention threshold, `diseaseInfectionPressure` and `pestTreatmentDecision` drive treatment, and `projectResistanceTrajectory` compounds same-mode resistance. `lat.md/weather.md#Daily weather` supplies the temperature/precipitation drivers. `lat.md/crops.md#Yield and harvest` says pest pressure feeds quality.

## What works now

- `scout_field` computes and publishes a real threshold decision via `pestEpidemiologyAdvice` (`src/farmbench/tools/registry/field-work.ts#pestEpidemiologyAdvice`, `:1382-1443`). It calls `pestDegreeDaysForDay` and `leafWetnessHours` (`:1412-1422`) and then `pestTreatmentDecision` (`:1427`), returning `accumulatedDegreeDays`, `todayDegreeDays`, `leafWetnessHours`, `actionThreshold`, `economicThreshold` and the full `treatment` object.
- The decision math is genuine: `treat = pressure >= economicThreshold && preventableLossCentsPerAcre > cost` (`src/farmbench/engine/pests.ts#pestTreatmentDecision`, `:375-383`). Probe with waterhemp on `corn_early`: preventable loss 3,470–7,772¢/ac vs 1,800¢/ac cost, `economicThreshold 0.079`, `treat true` while pressure climbed 0.152 → 0.340 from emergence through flowering.
- Stage susceptibility is respected: at grain_fill the waterhemp profile is not susceptible, `fullLoss = 0`, so `economicThreshold = 1` and `treat = false` (probe days 145–161). The decision is therefore not a pure "always spray" constant — it can say wait.
- The decision is persisted with the scout record and consumed by the spray gate (stage 4), so it is not merely printed advice (IPM-7, FIXED).

## What is broken or missing now

- **The named richer models are dead (IPM-5, Medium).** `pestDegreeDayPressure`, `economicThresholdPressure`, `pestDailyGrowth`, `pestLossBand` and `projectResistanceTrajectory` have no production callers (verified by grep over `src/`); `diseaseInfectionPressure` is called only inside `pestDegreeDayPressure` (`src/farmbench/engine/pests.ts:259-319`). The advice computes degree days and leaf wetness directly and never forms `diseaseInfectionPressure`, so a wet, low-thermal day can never raise an infection decision through the documented model.
- **Only one pest guild is evaluated per scout (IPM-14, Medium).** `pestProfileForCrop` picks the single profile whose *kind* has the highest current proxy pressure (`src/farmbench/tools/registry/field-work.ts#pestProfileForCrop`, `:1357-1380`). Probe: corn always returned `waterhemp` (weed) even though `gray_leaf_spot` (disease) and `corn_rootworm` (insect) are also labelled for corn. Disease-infection pressure therefore never reaches a decision for a crop where weeds are numerically higher, and the agent sees no multi-pest treatment plan.
- **The decision is computed from engine truth, not the scouted observation (IPM-4, Medium).** `pressure = 1 - input.quality` where `quality` comes from `fieldPestQuality` (`:1423`), while the published `weeds/insects/disease` are noised. A sensor/subscription upgrade tightens the printed numbers but cannot flip `treat` near the threshold.
- **The advice string contradicts the decision at grain_fill (IPM-3, Medium).** Probe day 149: `treat=false`, `economicThreshold=1`, but `data.advice = 'above threshold: spray or mechanical weeding pays'` — because `advice` is built from `expectedLoss >= 15` off the observed quality (`:652-660`), not from `treatment.treat`. Following the text leads to a `BELOW_ACTION_THRESHOLD` refusal.

## Exact fixes

1. **IPM-5:** call `pestDegreeDayPressure`/`pestDailyGrowth` when advancing the season's pressure (stage 2 fix) and have `pestEpidemiologyAdvice` use `diseaseInfectionPressure` for disease profiles; use `economicThresholdPressure` or `pestLossBand` to populate the published threshold band. Delete or wire `projectResistanceTrajectory` (stage 6).
2. **IPM-14:** evaluate every profile for the crop and return a ranked decision list (one entry per kind), surfacing the disease and insect thresholds alongside the dominant weed; do not collapse to one profile by `pressureFor(kind)`.
3. **IPM-4:** compute `pressure` from `observedQuality` (with `errorBand`) so fidelity changes can move the decision; keep the engine-truth value as a clearly labelled `modelPressure` field only.
4. **IPM-3:** derive `advice` from `treatment.treat`; when `!treat` and the stage is not susceptible, say "crop stage not susceptible — hold" and name `scout_field` for the next read.
