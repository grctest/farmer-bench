# Stage 4 - Live settlement path

Question: does the live rootworm pressure change persisted crop/zone quality or yield, not just an advisory figure?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | agronomy tick calls the pressure model | `src/farmbench/engine/agronomy.ts:1622-1634,1663-1706` | source-verified | pass |
| Effective | profile-aware quality with a max-loss floor | `agronomy.ts:994-1081` (`fieldPestQuality`), `src/farmbench/engine/pests.ts:287-293` (`pestQualityFloor`) | source-verified | pass |
| Effective | stage gate zeroes pressure outside susceptible stages | `agronomy.ts:948-951` | source-verified | pass |
| Settled | quality product persists on the stand | `src/farmbench/engine/phenology.ts:701-736,943-976` | source-verified | pass |
| Settled | harvest yield uses cumulative quality | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Settled | harvest pest economics uses the persisted profile | `crop-completion-harvest.ts:1232-1250,1277-1286` | source-verified | **partial** - priced against disease pressure (WLD-CRW-M1) |
| Settled | `pestEconomics` is report metadata only | `crop-completion-harvest.ts:1468` (attached to the lot), no cash use | source-verified | note |

## Trace

At Night the agronomy tick computes `pestPressureComponents` for the stand, chooses `settledProfile` via `profileForCropState`, and passes the resulting quality into `advanceFieldCrop`, which folds it into `cumulativeQuality`. For corn rootworm, max pressure is roughly 0.33, so `pestQuality` ~0.67 but `pestQualityFloor(corn_rootworm)` is 0.75; the floor wins, i.e. the profile's 25% maximum-loss constant, not the degree-day pressure, sets the ceiling. That is a real consequence every day the stand is in a susceptible stage. Harvest then reads `settledPestProfileId` from state. If it is the rootworm profile and `stand.infectionPressure > 0`, `pestSettledValueFactor` applies rootworm's max loss and efficacy to the *disease* pressure, on top of the disease factor already applied at `:1013-1028`. That is a double-sided attribution error: rootworm is priced on another pest's pressure, and the disease is priced twice.

## Verdict

Live settlement: **partially functional**. The season quality path is live; the harvest profile settlement mis-attributes pressure (WLD-CRW-M1).
