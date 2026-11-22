# Stage 4 — Infection pressure

The conversion from wetness hours to disease infection pressure is implemented correctly as a helper, but it never runs in a season. The pressure the agent actually sees and the pressure that settles yield come from a seed/field hash, not from weather.

## What works

- `diseaseInfectionPressure` (`src/farmbench/engine/pests.ts:259-295`) is well-formed: it rejects non-disease profiles (`:267-268`), validates degree-days and wetness hours (`:270-279`), computes `thermal = degreeDays/threshold`, `wetThreshold = profile.leafWetnessThresholdHours ?? 12`, `wetness = clamp((wetHours − 0.5*wetThreshold)/wetThreshold)`, `canopy` and `inoculum` factors, and returns `thermal * wetness * canopy * (0.6 + 0.4*inoculum)` clamped 0–1 (`:280-294`). Four disease profiles exist with real thresholds: `gray_leaf_spot` (12 h), `white_mould` (16 h), `fusarium_head_blight` (15 h), `potato_late_blight` (10 h) (`pests.ts:123-182`). [[lat.md/precision-agronomy#Precision agronomy#Pest pressure]]
- `pestDegreeDayPressure` (`pests.ts:298-319`) delegates to `diseaseInfectionPressure` for disease profiles (`:310-316`), passing `inoculum: rotationPressure`.
- `pestTreatmentDecision` (`pests.ts:338-384`) computes an economic threshold from crop value, max loss, cost, and efficacy; `scout_field` uses it for the `treatment.treat` flag that gates spraying (stage 5).
- Potato late blight provides a **real weather-driven disease pressure** through a different model: `potatoBlightPressure` (`crop-quality.ts:32-71`) uses tMin/tMax, precip, stage, and rotation; the agronomy tick recomputes it nightly and writes `field.cropQuality.blightPressure` (`agronomy.ts:838-850`, `:861-864`). It then multiplies quality via `potatoBlightQuality` (`agronomy.ts:959-961`, `crop-quality.ts:75-78`). This is the one implemented weather→disease→quality chain.

## What is broken or missing for an AI agent

- **`diseaseInfectionPressure` is dead in production.** Its only caller is `pestDegreeDayPressure` (`pests.ts:311`), which itself has no caller in `src/` or `tests/`. `diseaseInfectionPressure` is referenced only by `tests/property/engine/agronomy-environment-depth.test.ts:6,121-134`. [[lat.md/crops#Crops and soil#Yield and harvest]]
- **Live field disease pressure is a hash.** `pestPressureComponents` (`agronomy.ts:305-345`) builds `{weeds:0.1, insects:0.08, disease:0.05}` and advances it with `untreatedDiseaseGrowth = min(0.35, 0.01 + (day/365)*0.03 + daysPlanted*0.001)` (`:336-339`) and `fungicideEfficacy: 0` (`:342`). The only randomness is a name hash of `seed:fieldId:cropId` (`:316-321`). No temperature, RH, rain, or wetness input exists.
- **That hash pressure flows everywhere disease "matters."** `fieldPestQuality` (`agronomy.ts:348-415`) takes `pestQuality(pressure)` — the max of weeds/insects/disease (`:400-414`) — and its result becomes `pestQ` in the agronomy quality product (`:928-961`), which accumulates into `stand.cumulativeQuality` and therefore harvest yield. So crop-quality disease loss is real but weather-independent.
- **No infection-pressure state is stored or surfaced.** No field/stand field holds infection pressure; `scout_field` reports `pressure: max(weeds, insects, disease)` from the hash (`field-work.ts:603-610`), and `buildObservation` has no pressure view (stage 1). `diseaseSeverityYieldFactor` (`yield.ts:335-346`), which would turn a pressure into a yield factor, has **no caller anywhere**.
- **Blight pressure is not wetness-driven either.** `potatoBlightPressure` reads precip and temperature but not RH or leaf-wetness hours (`crop-quality.ts:32-71`), and `potatoBlightQuality` is hard-capped at a 0.6 loss (`:75-78`).

## How to fix

- Wire the helper into the night agronomy tick: for stands with a susceptible `cropId` and stage, call `diseaseInfectionPressure` with the profile from `pestProfileForCrop` (`field-work.ts:1368-1391`), degree-days from the stand, wetness from the new accumulator (stage 3), and rotation/inoculum from field history; persist `infectionPressure` on the stand.
- Replace `pestPressureComponents`' hash disease component with that value (keeping weeds/insects on their existing path) so `fieldPestQuality` and `cumulativeQuality` settle weather-driven disease loss.
- Route the stored pressure into harvest settlement through `diseaseSeverityYieldFactor` (`yield.ts:335`) or the existing timing adjustments (`crop-quality.ts:730-780`), and publish it in `FieldObservation` and `scout_field`.
- Add a fixed-seed counterfactual: all else equal, a humid/wet-year arm must produce lower cumulative quality and lower terminal NAV than a dry arm.

## Evidence

Source-verified: `pests.ts:123-182,259-295,298-319,338-384`; `agronomy.ts:305-345,348-415,838-864,928-961`; `crop-quality.ts:32-78`; `yield.ts:335-346`; `field-work.ts:603-610,1368-1391`; `tests/property/engine/agronomy-environment-depth.test.ts:6,121-134`. Runtime probe unavailable (environment EIO); see folder README.
