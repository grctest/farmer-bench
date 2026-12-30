# Stage 5 — Drydown (profile rate → moisture trajectory)

Does a field's `drydownRatePctPerDay` change how fast its grain moisture falls after rain?

## What the docs promise

- `lat.md/crops.md#Harvest grading and settlement` — `harvest.ts#drydownMoisture` estimates air-drying moisture; `harvestGrade` checks moisture first; `moistureDiscountCents` prices wet grain.
- `lat.md/crops.md` — the field observation's `explain` block folds "drydown overrides" so the observation cannot drift from the lot.

## What works (`source-verified` + `runtime-probed`)

- The profile rate is read at harvest completion: `crop-completion-harvest.ts:820-833` resolves
  `fieldWeatherProfileForField(field)` and passes `drydownRateOverridePctPerDay` into
  `estimateHarvestMoisture` (`crop-completion.ts:603-695`), which calls
  `estimateCalibratedHarvestMoisturePct` with `drydownRateOverridePctPerDay` and the
  `estimateFieldHarvestMoisturePct` trajectory (`harvest-moisture.ts:30-95`).
- Zoned harvest does the same (`crop-zone-commit.ts:414-430`).
- The observation's explain block applies the same override (`observe-views.ts:4292-4305`), and
  `get_field_harvest_outlook` (`quotes.ts:1133-1200`) supports it for a 7-day projection.
- Runtime probe (pure): `estimateFieldHarvestMoisturePct` with 20 days of `8/22 °C` weather and 4
  rain days returned `35.0` (rate 0), `34.2` (0.38), `33.7` (0.65), `33.6` (0.72), `32.6` (1.20).
  The profile rate is therefore a live, monotone driver of harvest moisture.
- `drying.ts#aerationEquilibriumMoisturePct` is a **storage-aeration** equilibrium
  (`4 + RH*0.18 + (20-T)*0.02`, clamped 4–35), not the field drydown path. It reads air
  temperature/RH, not the field profile; that is correct for aeration but means the prompt's cited
  symbol is not where field drydown lives.

## What is broken / missing

1. **The drydown weather series is regional, not field-resolved.** (`source-verified`)
   `estimateHarvestMoisture` builds `weatherDays` from `weatherForRunDay` (`crop-completion.ts:668-676`).
   So the rate override is per-field, but the rain-rewet and temperature factor that scale it use
   the farm's regional sky. A ridge field that saw less local rain does not dry down differently
   except through the constant rate.
2. **`drydownRatePctPerDay: 0` means "unset", not "no drydown".** (`source-verified`)
   Both `crop-completion-harvest.ts:826-832` and `observe-views.ts:4292-4303` fall back to the
   catalog/default rate when the profile value is 0. The catalog's `benchmark-loam` profile is
   exactly 0, so the "neutral" field still dries at a default rate, while a negative rate is
   rejected only by clamping (`set_field_microclimate` clamps 0..10). This is an undocumented
   sentinel.
3. **`get_field_harvest_outlook` hard-codes 0.6 for the zero-rate fallback** (`quotes.ts:1165`)
   instead of using the crop catalog rate, so its estimate can drift from settlement.
4. **A fallow field still gets a moisture number.** (`runtime-probed`) The outlook returned
   `cropId: null` but `predictedMoisturePct: 34.1`; an agent reading only the number could think a
   stand exists.
5. **The drydown path uses the `weatherDays` humidity only for calibrated rates**; when
   `relativeHumidityPct` is undefined it uses the neutral-VPD factor, and the field's local
   humidity is never consulted.

## Fixes

- `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` — accept the field (or a
  `profile` + `fieldId`) and build `weatherDays` with `weatherForField` so the local rain and
  temperature trajectory drives rewet/drydown; thread that through
  `crop-completion-harvest.ts#applyHarvestCompletion` and `crop-zone-commit.ts#settleZonedHarvest`.
- Choose one meaning for `drydownRatePctPerDay: 0`: either forbid 0 in
  `set_field_microclimate` (range `[0.01, 10]`) or document/expose the "unset" sentinel and make
  the catalog `benchmark-loam` entry `undefined` instead of `0` so it cannot collide.
- `src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook` — use the crop's catalog
  `field_drydown_rate_pct_per_day` midpoint as the fallback, and return `predictedMoisturePct:
  null` when `cropId === null`.
- Delete the dead `harvest.ts#drydownMoisture`/`projectedMoisturePct` helper or route it through
  `estimateFieldHarvestMoisturePct` so there is one drydown authority.

## Evidence

- `runtime-probed`: `/tmp/mc-probes/probe-drydown-hail.ts`, `probe-surface.ts` (outlook 34.1 → 34.5 after setting elevation −12/pocket −3/drydown 1.2), `/tmp/mc-probes/probe-observation.ts`.
- `source-verified`: `src/farmbench/engine/harvest-moisture.ts:22-95`; `src/farmbench/engine/crop-completion.ts:603-695`; `src/farmbench/engine/crop-completion-harvest.ts:820-845`; `src/farmbench/engine/crop-zone-commit.ts:414-435`; `src/farmbench/engine/observe-views.ts:4285-4320`; `src/farmbench/engine/drying.ts:1278-1300`; `src/farmbench/tools/registry/quotes.ts:1133-1200`.

