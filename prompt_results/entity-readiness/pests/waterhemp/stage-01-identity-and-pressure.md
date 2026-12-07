# Stage 1-2: identity/profile and pressure model

## Stage 1 - Identity and profile

**Verdict: pass.**

| Gate | Verdict | Evidence |
|---|---|---|
| Profile loads | pass | `waterhemp` at `src/farmbench/engine/pests.ts:473-486`: `kind: 'weed'`, `cropIds: ['corn','corn_early','soybean']`, 10/35 °C, 250 DD, no `leafWetnessThresholdHours`, 1,800¢, efficacy 0.85, max loss 0.3, stages emergence/vegetative/flowering. Not provisional. **source-verified** |
| Deterministic first match | pass | `profileForCropState` iterates insertion order (`pests.ts:537-558`); `potato_late_blight` precedes the provisional potato entries as claimed. For corn, `corn_rootworm` precedes `waterhemp`, so equal pressure favours corn_rootworm. **source-verified** |
| Scouting exposes state-derived numbers | pass | `scout_field` builds components from `pestPressureComponents` and names the profile through `pestProfileForCrop` (`field-work.ts:730-788`), returning observed weeds/insects/disease, quality, resistance and the weed ladder (`:940-1002`). **source-verified** |

## Stage 2 - Pressure and infection model

**Verdict: partial; the disease-infection helper is inapplicable to a weed.**

| Gate | Verdict | Evidence |
|---|---|---|
| Degree-days | pass | `pestDegreeDaysForDay` (`pests.ts:749-771`) uses the 10/35 °C band and is deterministic. **source-verified** |
| Leaf wetness | n/a | `waterhemp` has no wetness threshold; `pestWeatherGrowthFactor` returns the thermal factor only for non-disease kinds (`pests.ts:832-863`). **source-verified** |
| `diseaseInfectionPressure` | inapplicable | It throws `TypeError` for any profile whose `kind !== 'disease'` (`pests.ts:876-879`), so it cannot produce waterhemp pressure. Weed pressure uses `advancePestPressure`/`pestPressureComponents` instead. The prompt's stage-2 premise is a category error for a weed. **source-verified** |
| Seeded and bounded | pass | `pestPressureComponents` seeds a deterministic hash from seed/field/crop and clamps growth (`agronomy.ts:897-954`); `advancePestPressure` clamps to 0..1 (`pests.ts:87-116`). **source-verified** |

Trace: `waterhemp` profile -> `pestPressureComponents` (weed guild) ->
`advancePestPressure` -> `fieldPestQuality` -> `pestQuality` -> crop quality
accumulator -> harvest `quality.valueFactor`.
