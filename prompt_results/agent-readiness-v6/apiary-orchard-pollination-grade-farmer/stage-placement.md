# Stage 2 — Placement

Rented colonies are supposed to be attributed to the orchard block by `rentedHivesForField`, with a caller-supplied hive count unable to inflate the effect.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `rentedHivesForField` is an engine helper consumed by harvest and observability; no public tool takes a hive count for it. | source-verified |
| Reachable | A colony must be in an accepted contract for the year/day (`activePollinationContractColonyIds`, `bees.ts:811-815`) and seamed to the field (`fieldByColony`, `bees.ts:817-819`). | source-verified |
| Executed | Live colonies with population > 0 and matching `fieldId` contribute `(healthPct/100) * placementFactor` (`bees.ts:820-830`). | source-verified |
| Effective | Harvest sums `effectiveHives(state.apiary, harvestForagingIds) + rentedHivesForField(...)` (`src/farmbench/engine/crop-completion-harvest.ts:1193-1213`). | source-verified |
| Anti-forgery | There is no caller hive-count argument in the path; coverage at settlement uses `fulfilledColonies / contract.requiredHives` (`bees.ts:1598,1637-1640`). | source-verified |
| Persisted | `apiarySeams` map colony → field; removed colonies are pruned from seams (`bees.ts:1832-1838`). | source-verified |

## Trace

- Tool/action: contract acceptance (stage 1) plus field seam records in `state.apiarySeams`.
- Handler/engine: `rentedHivesForField` (`bees.ts:805-831`).
- Scheduler/Night: flowering-tick caller at `src/farmbench/engine/agronomy.ts:1339`; harvest caller `crop-completion-harvest.ts:1202`.
- Observation: `src/farmbench/engine/observe-alerts.ts:2942` and `src/farmbench/engine/observe-views.ts:743` read the same helper.
- Ledger/NAV: no direct ledger entry; affects graded lot yield.
- Source symbol: `src/farmbench/engine/bees.ts#rentedHivesForField`.
- Evidence class: source-verified.
