# Potato late blight — stages 1–2: identity/profile and pressure/infection model

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 1 — Identity and profile

**Verdict: fully functional (source-verified).** Profile values correct; the first-match potato path is deterministic and favours late blight over the provisional PVY/blackleg entries.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exactly one registry entry | single key `potato_late_blight` | `src/farmbench/engine/pests.ts:422` | source-verified |
| Kind / host | `kind:'disease'`, `cropIds:['potato']` | `pests.ts:425-426` | source-verified |
| Temperature band | `baseTempC:7.2`, `upperTempC:29` | `pests.ts:427-428` | source-verified |
| Degree-days | `degreeDayThreshold:320` | `pests.ts:429` | source-verified |
| Wetness | `leafWetnessThresholdHours:10` | `pests.ts:430` | source-verified |
| Economics | `treatmentCostCentsPerAcre:4200`, `treatmentEfficacy:0.7`, `maxYieldLossPct:0.5` | `pests.ts:432-434` | source-verified |
| Stage gate | `susceptibleStages:['vegetative','flowering','grain_fill']` | `pests.ts:435` | source-verified |
| Not provisional | no `provisional` flag; PVY/blackleg are provisional and appended after | `pests.ts:422-472` | source-verified |
| First-match determinism | `profileForCropState` iterates insertion order and replaces only on strictly greater pressure (`pressure > chosenPressure`), so ties keep the earlier (late blight) profile; provisional excluded unless requested | `pests.ts:537-560` | source-verified |
| Scouting exposes profile | `pestProfileForCrop` (includes provisional) → `profileForCropState` | `field-work-advisory.ts:97-113` | source-verified |

Note (finding PB-5): scouting passes `includeProvisional:true`, so at `emergence` (where late blight is not susceptible but PVY is) the scout can name `potato_pvy` while settlement uses late blight. Not a settlement defect, but a naming mismatch between surfaces.

## Stage 2 — Pressure and infection model

**Verdict: fully functional for the math (source-verified); but see PB-1 for which model settles.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Degree-day accrual | base/upper clamp, mean minus base | `pests.ts:749` | source-verified |
| Leaf wetness | rain `min(24, precip*2.5)`, dew `min(10, max(0,12-tMin)*hum*1.5)` | `pests.ts:797-801` | source-verified |
| Infection pressure | `thermal*wetness*canopy*(0.6+0.4*inoculum)`, wetness relative to 10 h | `pests.ts:869-902` | source-verified |
| Weather caller | `cropWeatherStress` | `crop-zones.ts:1617-1658` | source-verified |
| Bounded / deterministic | clamp 0..1; no RNG in helpers | `pests.ts:898-901` | source-verified |

**Second, parallel model.** Potato harvest does not use this infection pressure as its primary driver; it uses `potatoBlightPressure` (`src/farmbench/engine/crop-quality.ts:63`), which computes `(0.75*temperature*moisture + rotation)*canopy` from mean temperature (10–30 °C envelope), `precipMm/4` moisture, stage canopy and prior potato seasons. It does **not** read `PEST_PROFILES.potato_late_blight` (no 320 DD, no 10 h wetness threshold). This is the core structural finding (PB-1).
