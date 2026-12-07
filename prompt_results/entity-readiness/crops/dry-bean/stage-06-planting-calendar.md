# Stage 6 — Planting calendar: right, too early, too late

**Stage question:** Are the May 15–Jun 20 window, May 25–Jun 5 optimum, 170-day final planting day, early/late slopes, 10 °C soil gate, coverage void factor and replant path all live for dry bean?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `get_crop_guide`, `plant_field`, `get_replant_advice` |
| Reachable | PASS | source-verified | calendar is catalog state |
| Executed | PASS (source) | source-verified | planting completion applies timing/coverage |
| Effective | PASS | source-verified | slopes and void factor change potential/fitness |
| Observable & recoverable | PARTIAL | source-verified | window/final day published; replant advice has no dry-bean trigger |
| Settled & durable | PASS | source-verified | planting date/stand persist |
| Repeatable & economical | PARTIAL | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog window/optimum | `catalog/data/crops/dry_bean.json` (`planting`) | source-verified | PASS |
| Planting slopes (optimum 150, early 0.003, late 0.007) | `engine/timing-curves.ts:118-125` | source-verified | PASS |
| Soil gate 10 °C consumed | `engine/timing-curves.ts:212-223` | source-verified | PASS |
| Final planting day 170 | `engine/timing-curves.ts:966`; `finalPlantingDayForCrop` `:985-987` | source-verified | PASS |
| Void factor 0.7 | `engine/timing-curves.ts:1035` | source-verified | PASS |
| Coverage decision consumed | `engine/crop-completion.ts:828-838` | source-verified | PASS |
| Planting-date factor consumed | `engine/crop-completion.ts:831`; `crop-zones.ts:480` | source-verified | PASS |
| Replant trigger for dry bean | `engine/timing-curves.ts:522-580` | source-verified | **GAP** |
| Insurance uses the same calendar | `engine/insurance-engine.ts:118`, `:225` (`rmaFinalPlantingDay`) | source-verified | PASS |

## Trace

`plant_field` → `createPlantWorkOrder`/`applyCropWorkOrderCompletion` → `timingCurvesForCrop` → `plantingDateYieldFactor`/`calibratedPlantingYieldFactor` → stand potential → `finalPlantingCoverage` at 0.7 post-deadline → stand persisted → guide/replant observations → seed ledger → stand invariant.

## Source-verified specifics

- The late slope (0.007/day) is more than twice the early slope (0.003/day), matching the catalog's steeper late penalty.
- Post-deadline planting remains committable but uninsured.

## Gaps

- `get_replant_advice` has no dry-bean population trigger because `REPLANT_TRIGGERS.dry_bean` is absent (`timing-curves.ts:522-580`; `hasReplantTriggerForCrop` returns false). A crusted stand can therefore only be replanted by manually issuing another plant order, not through the triggered decision path (Medium, DB-04).
