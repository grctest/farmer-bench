# Stage 4 - Live settlement path

Question: does `diseaseInfectionPressure` through `crop-zones.ts` actually change persisted crop quality or yield for gray leaf spot, not just an advisory figure?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | infection pressure computed in the tick | `src/farmbench/engine/crop-zones.ts:1926-1966` | source-verified | pass |
| Effective | persisted on the stand | `src/farmbench/engine/agronomy.ts:1934-1936,2035`; `crop-zones.ts:1797-1833` | source-verified | pass |
| Effective | raises the disease term in the quality call | `agronomy.ts:1635-1650,1694-1701,994-1081` | source-verified | pass |
| Settled | harvest reads persisted infection pressure | `src/farmbench/engine/crop-completion-harvest.ts:1004-1028` | source-verified | pass |
| Settled | disease yield factor enters lot value | `crop-completion-harvest.ts:1024-1028,1251-1263`; `src/farmbench/engine/yield.ts:453-464` (`diseaseSeverityYieldFactor`) | source-verified | pass |
| Accurate | the disease profile prices the disease pressure | `crop-completion-harvest.ts:1013-1028` | source-verified | **partial** - a persisted insect id can drop the disease profile (WLD-GLS-M1) |

## Trace

`cropWeatherStress` computes infection pressure and `withStandTelemetry` persists it. The agronomy quality call uses it both as a `diseaseFactor` multiplier (`1 + 0.5 x infectionPressure`) and in the settled-profile choice (`max(pressureComponents.disease, infectionPressure)`), so it changes the persisted `cumulativeQuality`. At harvest for corn, `diseasePressure = stand.infectionPressure` and `diseaseSeverityYieldFactor(diseasePressure, profile?.maxYieldLossPct)` is applied. If `settledPestProfileId` names an insect profile, `profileForCropState` returns that insect immediately and the harvest code sets `profile = undefined`, so the default 0.25 max loss is used instead of gray leaf spot's 0.18 - the loss is over-priced by 39%. That is WLD-GLS-M1.

## Verdict

Live settlement: **partially functional**.
