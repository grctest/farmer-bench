# Stage 5 — Drydown

Does drydown rate change how fast a field's grain moisture falls toward equilibrium after rain?

## What works

- Harvest completion reads the field profile and passes a drydown override into `estimateHarvestMoisture` (`src/farmbench/engine/crop-completion-harvest.ts:515-534`). The override is used only when positive, otherwise the calibrated crop base applies.
- `harvest-moisture.ts` implements humidity/VPD-driven drydown and rewet: `drydownPct = drydownRatePctPerDay * temperatureFactor * vpdFactor`, then `moisture = max(0, moisture - drydown + rewet)` (`src/farmbench/engine/harvest-moisture.ts:44-51`, `:164-171`). Rain pauses and rewets; the profile rate scales the loss.
- `lat.md/crops.md` documents drydown as harvest moisture; the profile field is documented at `lat.md/weather.md` Field weather.
- Storage aeration is separate and physical: `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts:809`) computes an equilibrium from air temperature and RH, and `aeratedMoisturePct` (`drying.ts:827`) approaches it exponentially. That path is driven by ambient air, not the field profile, which is correct scope separation.

## What is broken or missing

- **Zero drydown disables the calibrated base in the outlook tool.** `get_field_harvest_outlook` does `baseDrydownRatePctPerDay: profile.drydownRatePctPerDay ?? 0.6` and always spreads `drydownRateOverridePctPerDay` because `fieldWeatherProfileForField` never returns `undefined` (`quotes.ts:1110-1113`). When the profile rate is 0 (no explicit profile, or the `benchmark-loam` catalog entry whose rate is 0), the override is `0`, so the calibrated crop drydown is replaced by "no drydown". The harvest-completion path guards with `> 0` and does not have this bug (`crop-completion-harvest.ts:521-526`). The planning tool and the settlement path disagree.
- `fieldWeather` itself does not read `drydownRatePctPerDay` (`weather.ts:843-899`); drydown is only consumed at harvest completion and in the outlook tool. That is acceptable but means a field's profile cannot influence standing-crop moisture before the harvest call.
- The aeration equilibrium is "provisional" per its own doc comment (`drying.ts:808`), and it is not fed by field microclimate; an agent expecting microclimate-driven storage drying will not find it.

## Evidence

- `src/farmbench/engine/crop-completion-harvest.ts:515`
- `src/farmbench/engine/harvest-moisture.ts:44`, `:164`
- `src/farmbench/engine/drying.ts:809`, `:827`
- `src/farmbench/tools/registry/quotes.ts:1110`
- `src/farmbench/engine/weather.ts:909`
