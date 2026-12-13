# Stages 1-2 - Identity and pressure model (PVY / blackleg)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 1 - Identity and profile

| Gate | Evidence | Result |
|---|---|---|
| Two distinct keys | `PEST_PROFILES.potato_pvy` (`src/farmbench/engine/pests.ts:442`) and `.potato_blackleg` (`:457`) resolve separately | Pass |
| PVY values | 10/30 °C, 420 DD, no `leafWetnessThresholdHours`, 3,800¢, 0.55, 0.3, stages emergence/vegetative (`pests.ts:442-456`) | Pass |
| Blackleg values | 7.2/27 °C, 360 DD, 14 h, 3,200¢, 0.5, 0.28, stages emergence/vegetative (`pests.ts:457-472`) | Pass |
| Provisional tag | `provisional: true` on both (`pests.ts:455`, `:471`) | Pass |
| Honest scope comment | `pests.ts:437-441` states the profiles expose PVY/blackleg through the advisory surface and that grade effects need a dedicated persisted channel and are not claimed (the prompt cites the older line 184-188) | Pass (doc drift, PP-4) |
| First-match shadowing | `profileForCropState` picks strictly greater pressure and keeps insertion order on ties (`pests.ts:535-559`). At vegetative/flowering all three potato diseases match and late blight (`:422`) wins the tie; at **emergence** late blight is excluded by stage, so PVY (`:442`) is the first match, ahead of blackleg | PP-4: the "both shadowed by late blight" premise holds only in late blight's window |
| Scouting exposure | `scout_field` -> `pestProfileForCrop` with `includeProvisional: true` (`field-work-advisory.ts:97-113`) can name either profile | Pass |
| Forecast alert exposure | `pestForecastAlerts` iterates every profile for the crop without a provisional gate and attaches `pestProfileDisclosure` (`observe-alerts.ts:2059-2105`) | Pass, and labels provisional |

## Stage 2 - Pressure and infection model

| Check | Evidence | Result |
|---|---|---|
| Bounded degree days | `pestDegreeDaysForDay` (`pests.ts:749-771`) | Pass |
| Bounded wetness | `leafWetnessHours` (`pests.ts:777-802`) | Pass |
| Bounded pressure | `diseaseInfectionPressure` clamps to 0..1 (`pests.ts:869-902`); PVY falls back to the 12 h default threshold, blackleg uses 14 h | Pass |
| Seeded/deterministic | No RNG; seeded weather and persisted stand state | Pass (deterministic) |
| Reaches persisted potato state | `profileForCropState` excludes provisional profiles in `cropWeatherStress` (`crop-zones.ts:1931`) and the agronomy Night pass (`agronomy.ts:1638-1650`), so neither profile ever writes `stand.infectionPressure`, `field.cropQuality` or a lot. Only `scout_field` and `pestForecastAlerts` consume them | PP-1 |

Arithmetic illustration (source-derived): a 5 mm rain day at 20 °C gives wetness 1; the daily degree-day term is `20 - base` (10 for PVY, 12.8 for blackleg), so one day's thermal share is 10/420 ≈ 0.024 and 12.8/360 ≈ 0.036. Both are bounded and small until degree days accumulate.

## Verdict for stages 1-2

Identity and bounded pressure math are correct; the pressure never reaches persisted state (PP-1), and the first-match story differs at emergence (PP-4).
