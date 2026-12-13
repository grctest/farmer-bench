# Stage 4 - Live settlement path

Question: does live aphid pressure change persisted crop/zone quality or yield?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | agronomy tick calls the pressure model | `src/farmbench/engine/agronomy.ts:1622-1634,1663-1706` | source-verified | pass |
| Effective | profile-aware quality with max-loss floor | `agronomy.ts:994-1081`; `src/farmbench/engine/pests.ts:287-293` | source-verified | pass |
| Effective | stage gate zeroes pressure | `agronomy.ts:948-951` | source-verified | pass |
| Settled | quality persists on the stand | `src/farmbench/engine/phenology.ts:701-736,943-976` | source-verified | pass |
| Settled | harvest yield uses cumulative quality | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Settled | harvest pest economics uses persisted profile | `crop-completion-harvest.ts:1232-1250,1277-1286` | source-verified | **partial** - priced against disease pressure (WLD-SBA-M1) |
| Settled | `pestEconomics` is report metadata | `crop-completion-harvest.ts:1468` | source-verified | note |

## Trace

The Night agronomy tick computes the soybean aphid pressure through `pestPressureComponents`, selects `settledProfile`, and folds the quality into `cumulativeQuality`; harvest yield uses that. `pestQualityFloor(soybean_aphid)` is 0.8, so the profile's 20% max loss sets the ceiling once pressure is high enough, rather than the degree-day band. If the persisted profile is the aphid and `stand.infectionPressure > 0`, harvest applies aphid economics to disease pressure, on top of the disease factor already booked - the same defect as corn rootworm, fixed once in `crop-completion-harvest.ts`.

## Verdict

Live settlement: **partially functional**.
