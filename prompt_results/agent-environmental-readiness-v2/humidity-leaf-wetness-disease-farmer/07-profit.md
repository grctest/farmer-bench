# Stage 7 - Profit

**Contract:** does a fixed-seed 365-day year reward wetness-aware disease control and punish neglect
through yield, or is the pressure cosmetic?

**Result:** at source level the pressure is not cosmetic - it moves harvested quantity, lot price
and grade - but the committed evidence does not measure a disease-management strategy. The only
humidity lens in the reference artifact is a synthetic yield patch (HL-01). A fixed-seed year is
supported and the seed-1..3 scripted reference is unprofitable; no runtime probe was run, so no
profit claim is made.

## Source chain

- A fixed-seed full year is a supported driver path: `farmbench run --driver scripted_farm_year
  --seed 1` (`README.md:61-63`), with the authoritative seed published by
  `src/farmbench/engine/run-config.ts#publishWeatherSeed` from `facade.ts#createRun`.
- Disease reduces **quantity**: daily `pestQuality` enters `dailyQualityProduct`
  (`src/farmbench/engine/phenology.ts:701-726`) and `cumulativeQuality` scales biological yield
  (`phenology.ts:722`), which feeds `harvestedYield` at
  `src/farmbench/engine/crop-completion-harvest.ts:604`.
- Disease reduces **price and grade**: `diseaseFactor` multiplies `settledValueFactor`
  (`crop-completion-harvest.ts:1251-1268`) and is applied at `crop-completion-harvest.ts:1355`;
  grades and DON risk follow (`crop-completion-harvest.ts:1028`, `1061`, `973-979`).
- Disease control **costs**: per-acre fungicide treatment from the profile
  (`src/farmbench/engine/pests.ts#PEST_PROFILES`, e.g. `gray_leaf_spot` 3,000 c/ac) plus application
  machinery/labour, and greenhouse energy 400/2,400/800 c/night
  (`src/farmbench/engine/greenhouse-climate.ts:20-24`).
- Committed year evidence: `docs/reference/scripted-year-baseline.json`; `README.md:3` records the
  scripted 365-day result as unprofitable on seeds 1-3 (-23,045,970 / -27,508,202 / -16,597,981
  cents) with profitability flags checked against recomputed profit.

## What works

- The incentive direction is correct in code: more disease lowers quantity and price, and treatment
  spends cash to restore both. A neglect strategy cannot be better in expectation unless the
  treatment cost exceeds the preventable loss, which is exactly what
  `pestTreatmentDecision`/`economicThresholdPressure` compare (`pests.ts:963-1059`).
- The threshold is published to the agent, so it can compute whether a pass pays before booking.
- Harvest window credit means a well-timed fungicide on wheat/barley/potato/bean restores part of
  the loss (`crop-completion-harvest.ts:936-1060`), so timing - the persona's edge - has value.

## What is broken or missing

1. **HL-01 - the humidity lens is a synthetic yield patch.** In
   `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropLens` (`lifecycle-drivers-environmental.ts:528-542`),
   the `humidity-leaf-wetness-disease-farmer` spec
   (`lifecycle-drivers-environmental.ts:865-871`) uses `cropTransform` (`:312-321`), which replaces
   the first field's stand with `pairedCropStand(yieldPerAcre)` (`:283-310`): 160 bu in the careful
   arm versus 65 bu in the control. No humidity, wetness, disease pressure or spray decision is
   varied, and the spec is not marked `proxy: true`. The committed artifact confirms it:
   `docs/reference/scripted-year-baseline.json` records `deltaCents: 1520000` and a `carefulHash`
   (`3e9509...`) identical to every other crop-yield lens.
2. **No neglect-vs-control evidence.** Nothing in the committed reference set pairs a
   wetness-aware strategy against neglect; the year baseline is a single scripted driver, and it is
   unprofitable on all three seeds for reasons far beyond disease.
3. **Calibration is provisional.** Loss bands, thresholds and efficacy are extension-service
   magnitudes (`pests.ts` profile comments), not calibrated to Iowa disease outcomes, so even a
   correct strategy comparison could not claim a calibrated profit.

## Fix

- Replace the `cropLens` humidity entry with a paired lens that runs the real agronomy tick with
  identical stand, seed and management, varying only humidity/wetness (for example a wet regime plus
  a humid microclimate versus a dry regime), with one arm spraying at threshold and one not; record
  harvested quantity, grade, NAV and the treatment cost delta. If that is too large for the lens
  harness, mark the current spec `proxy: true` and rename the seam to "growing crops yield" so the
  evidence is not mistaken for a disease result.
- Keep the fixed-seed reference year as the profit baseline and add a disease-management variant so
  the delta is attributable.

## Regression scenarios

- **Positive:** the disease-paired lens shows a non-zero NAV delta only when humidity/wetness differs
  between arms, and a threshold-spray arm beats a no-spray arm on a wet seed while losing on a dry
  seed.
- **Negative:** with identical weather both arms hash identically and the delta is 0; the neutral
  regime reproduces the current reference hashes.
