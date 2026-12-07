# Stage 2 - Grade formation

How grade is written onto a harvested or stored lot, and whether the agent can
read it back.

## Trace

At harvest completion the lot grade is the **worst** of several sources
(`src/farmbench/engine/crop-completion-harvest.ts:1337-1355`):

- `crackedDowngrade` (combine cracked-grain)
- `maltingGrade` from `maltingBarleyQuality`
- `combinedGrade`
- `sproutGrade`
- `quality.grade` from `harvestQualityOverlay`
- `harvestGradeForCrop` (moisture + test weight bands)

A PHI breach forces `sample` first (`crop-completion-harvest.ts:1337`).
`harvestToInventory` mints the lot with `grade`, `moisturePct`, `testWeight`,
`harvestReport` and quality fields (`src/farmbench/engine/harvest.ts:811-968`).
`readGrainLotQuality` (`harvest.ts:986`) reads grade, moisture, protein, test
weight and PHI back out for downstream tools.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Grade mint | `worstGrade([...])` at harvest | crop-completion-harvest.ts:1339 | source-verified |
| PHI override | `phiViolated ? 'sample'` | crop-completion-harvest.ts:1337 | source-verified |
| Lot mint | `harvestToInventory` | harvest.ts:811 | source-verified |
| Read-back | `readGrainLotQuality` | harvest.ts:986 | source-verified |
| Observation | grade/test weight/moisture/protein | observe-views.ts:839-847 | source-verified |
| Persisted | lot.grade, lot.moisturePct, lot.testWeight, lot.harvestReport | harvest.ts:915-968 | source-verified |

## Assessment

Grade formation and read-back are implemented and observable. Note for the
quality-band lens: `harvestGrade` itself consumes only moisture and test weight
(`src/farmbench/engine/harvest.ts:275-297`); protein only enters grade through the
separate malting branch, not through `harvestGrade`.
