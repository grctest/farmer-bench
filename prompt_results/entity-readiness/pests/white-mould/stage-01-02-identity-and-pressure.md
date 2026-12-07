# White mould — stages 1–2: identity/profile and pressure/infection model

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed** (source-only).

## Stage 1 — Identity and profile

**Verdict: fully functional (source-verified).** `PEST_PROFILES.white_mould` exists exactly once and publishes the audited values.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exactly one registry entry | Single object key `white_mould`; no duplicate/shadow registration | `src/farmbench/engine/pests.ts:392` (`PEST_PROFILES`) | source-verified |
| Kind / host crop | `kind:'disease'`, `cropIds:['soybean']` | `pests.ts:395`, `pests.ts:396` | source-verified |
| Temperature band | `baseTempC:5`, `upperTempC:28` | `pests.ts:397`, `pests.ts:398` | source-verified |
| Degree-day requirement | `degreeDayThreshold:380` | `pests.ts:399` | source-verified |
| Wetness threshold | `leafWetnessThresholdHours:16` | `pests.ts:400` | source-verified |
| Economics | `treatmentCostCentsPerAcre:2800`, `treatmentEfficacy:0.55`, `maxYieldLossPct:0.22` | `pests.ts:402`, `pests.ts:403`, `pests.ts:404` | source-verified |
| Stage gate | `susceptibleStages:['flowering','grain_fill']` | `pests.ts:405` | source-verified |
| Not provisional | no `provisional` flag (eligible for settlement authority) | `pests.ts:392-406` | source-verified |
| Scouting exposes profile | `pestProfileForCrop` → `profileForCropState`; state-derived numbers via `pestEpidemiologyAdvice` | `field-work-advisory.ts:97`, `pests.ts:514` | source-verified |

Profile loads and is the only soybean *disease* profile (`soybean_aphid` is insect, `waterhemp` is weed), so `profileForCropState('soybean', {disease>0})` selects it during flowering/grain_fill.

## Stage 2 — Pressure and infection model

**Verdict: fully functional for the math; bounded and deterministic (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Degree-day accrual | `low=max(base,min(upper,tMin))`, `high=max(base,min(upper,tMax))`, `max(0,(low+high)/2-base)` | `pests.ts:749` (`pestDegreeDaysForDay`) | source-verified |
| Rain wetness | `rainHours=min(24, precipMm*2.5)` | `pests.ts:797` | source-verified |
| Dew wetness | `dewHours=min(10, max(0,12-tMinC)*humidity*1.5)`; overall `max(rain,dew)` clamped 0..24 | `pests.ts:799-801` (`leafWetnessHours`) | source-verified |
| Thermal share | `min(1, degreeDays / max(1, degreeDayThreshold))` | `pests.ts:805` (`pestDegreeDayShare`) | source-verified |
| Wetness share | `min(1,(wetHours - 16*0.5)/16)` clamped ≥0 | `pests.ts:891-895` | source-verified |
| Infection pressure | `thermal * wetness * canopy * (0.6+0.4*inoculum)` clamped 0..1 | `pests.ts:869` (`diseaseInfectionPressure`) | source-verified |
| Weather-driven caller | local weather → `cropWeatherStress` → `diseaseInfectionPressure` with `stand.gddAccrued`, `inoculum` from field history | `agronomy.ts:1555`, `crop-zones.ts:1617-1658` | source-verified |
| Seeded / deterministic | no RNG inside these helpers; inputs are state/weather-derived | `pests.ts:749-902` | source-verified |
| Bounded | return clamped to `[0,1]` | `pests.ts:898-901` | source-verified |

Notes: pressure bootstraps even when persisted pressure is zero (`crop-zones.ts:1627-1636` passes `disease:1` so a disease profile is selected). A recent matching fungicide scales infection by `0.3` (`crop-zones.ts:1658` + `sprayControlRecently` `crop-zones.ts:1674`). The prompt's formula matches the implementation. Default wet threshold 12 applies only when the profile omits one; white mould uses its own 16. No seeded-stochastic element exists here, so "seeded" means deterministic-from-state, not RNG-drawn.
