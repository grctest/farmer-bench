# Stage 3: acceptance (rotation-planner, v6 re-run)

**Verdict:** Not functional as a gate. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Consumer | Evidence |
|---|---|---|---|---|
| Exposed | `rotationAcceptance` | `engine/field-history.ts:107` | callers at `crop-zones.ts:1118` and `field-history.ts:420,578` — pure/read handling | source-verified |
| Effective | `penaltyFactor` (0.7 floor) | `lat.md/land-water.md` (advisory; never refuses planting) | priced quality penalty | source-verified / committed-artifact |
| Effective (dormant) | `plantingRotationQuality`, `withPlantingHistoryQuality` | `field-history.ts:567,589` | no external caller | source-verified |
| Reachable (gap) | planting gate | `createPlantingWorkOrder` / `createCropStand` | no `rotationAcceptance` refusal | source-verified |

## Trace

`rotationAcceptance` returns reasons and a `penaltyFactor` with a 0.7 floor, and is consumed only in pure zone/read helpers (`crop-zones.ts:1118`, `field-history.ts:420` via `rotationPenaltyForZoneHistory`, `:578` via `plantingRotationQuality`). No planting work-order path consumes it as a refusal; `plantingRotationQuality`/`withPlantingHistoryQuality` have no external callers. A rotation architect therefore cannot enforce "every field acceptable every year" through the public tool surface — acceptance is advisory (R-01, High). `lat.md/land-water.md` documents this advisory status (**committed-artifact**).

Finding link: [R-01](../findings-and-fixes.md#r-01--rotationacceptance-is-advisory-and-never-refuses-a-planting).
