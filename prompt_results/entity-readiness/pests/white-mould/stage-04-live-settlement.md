# Stage 4 - Live settlement path

Question: does `diseaseInfectionPressure` through `crop-zones.ts` actually change persisted crop quality or yield for white mould, not just an advisory figure?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | infection pressure computed in the tick | `src/farmbench/engine/crop-zones.ts:1926-1966` | source-verified | pass |
| Effective | persisted on the stand (last value) | `src/farmbench/engine/agronomy.ts:1934-1936,2035`; `crop-zones.ts:1797-1833` | source-verified | pass, but overwritten |
| Effective | raises the disease term in the quality call | `agronomy.ts:1635-1650,1694-1701,994-1081` | source-verified | pass |
| Settled | harvest reads persisted infection pressure only when > 0 | `src/farmbench/engine/crop-completion-harvest.ts:1004-1028` | source-verified | **partial** - last-value can be 0 at maturity |
| Settled | disease yield factor enters lot value | `crop-completion-harvest.ts:1024-1028,1251-1263`; `src/farmbench/engine/yield.ts:453-464` | source-verified | pass |
| Accurate | white mould prices its own pressure | `crop-completion-harvest.ts:1013-1028` | source-verified | **partial** - stage gate / persisted id can drop it (WLD-WM-M3) |

## Trace

`cropWeatherStress` selects the disease profile by the stand's current stage. At flowering/grain fill that is white mould, so infection pressure is computed and persisted; the agronomy quality call consumes it. Once the stand reaches `mature`, white mould is outside its susceptible stages and no other soybean disease profile matches, so the disease profile is undefined and the freshly persisted `infectionPressure` becomes 0. Harvest then sees 0 and books no disease factor or pest economics, even though the season quality history still carries the earlier daily losses. If a persisted id exists, `profileForCropState` keeps it at harvest, but the pressure argument can still be 0.

## Verdict

Live settlement: **partially functional**.
