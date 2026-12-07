# Fusarium head blight — stages 1–2: identity/profile and pressure/infection model

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 1 — Identity and profile

**Verdict: fully functional (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exactly one registry entry | single key `fusarium_head_blight` | `src/farmbench/engine/pests.ts:407` | source-verified |
| Kind / hosts | `kind:'disease'`, `cropIds:['winter_wheat','barley']` | `pests.ts:410`, `pests.ts:411` | source-verified |
| Temperature band | `baseTempC:5`, `upperTempC:30` | `pests.ts:412-413` | source-verified |
| Degree-days | `degreeDayThreshold:400` | `pests.ts:414` | source-verified |
| Wetness | `leafWetnessThresholdHours:15` | `pests.ts:415` | source-verified |
| Economics | `treatmentCostCentsPerAcre:2400`, `treatmentEfficacy:0.6`, `maxYieldLossPct:0.3` | `pests.ts:417-419` | source-verified |
| Stage gate | `susceptibleStages:['flowering']` | `pests.ts:420` | source-verified |
| Not provisional | no `provisional` flag | `pests.ts:407-421` | source-verified |
| Scouting exposes profile | `pestProfileForCrop` → `profileForCropState`; `pestEpidemiologyAdvice` | `field-work-advisory.ts:97`, `pests.ts:514` | source-verified |

`fusarium_head_blight` is the only disease profile for wheat/barley, so it wins `profileForCropState` during flowering.

## Stage 2 — Pressure and infection model

**Verdict: fully functional (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Degree-day accrual | base/upper clamp, mean minus base | `pests.ts:749` | source-verified |
| Leaf wetness | rain `min(24, precip*2.5)`, dew `min(10, max(0,12-tMin)*hum*1.5)` | `pests.ts:797-801` | source-verified |
| Infection pressure | `thermal*wetness*canopy*(0.6+0.4*inoculum)`, wetness relative to 15 h | `pests.ts:869-902` | source-verified |
| Weather caller | `cropWeatherStress` passes `stand.gddAccrued`, wetness, inoculum from history | `crop-zones.ts:1617-1658` | source-verified |
| Bounded / deterministic | clamp 0..1; no RNG in helpers | `pests.ts:898-901` | source-verified |
| Harvest wetness share | `stand.leafWetnessHours / max(1,15)` | `crop-completion-harvest.ts:951-961` | source-verified |

The math matches the prompt's stated formula and is bounded. "Seeded" here means deterministic-from-state (weather + history), not RNG-drawn.
