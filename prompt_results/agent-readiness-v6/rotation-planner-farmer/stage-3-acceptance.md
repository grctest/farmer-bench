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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) R-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
