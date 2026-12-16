# Stage 2 - Apiary siting and housing: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_bees place`, `plan_move`, `stand_upkeep`; `get_apiary_quality` | source-verified | pass |
| Reachable | `assessHiveSiting` / `geographyForageFactor` / `driftExposureForPlacement` | source-verified | pass |
| Executed | `hiveMoveStress` prices an unplanned move; `consumeColonyWater` gates water | source-verified | pass |
| Effective | Drift exposure is reached live from `observe-views.ts` and the apiary foundation tool | source-verified | pass |
| Observable | Siting, forage, bloom, mite and winter-risk evidence in `apiaryObservationProjection` | source-verified | pass |
| Settled | Move stress persists on the colony | source-verified | pass |

**Verdict.** Partial: siting consequences are live at source; the exact drift/health magnitudes were not re-probed.
