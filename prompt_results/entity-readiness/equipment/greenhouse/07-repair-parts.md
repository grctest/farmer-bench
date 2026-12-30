# 7. Repair and parts

## Evidence matrix

| Mechanic | Source symbol | Evidence | Result |
|---|---|---|---|
| Registry alias | `repairStructureToolEntries` (`machinery-repair.ts:742`) filters `repairToolEntries` to one `repair_structure` | pass (committed test GH-07) |
| Description covers protected cultivation | `machinery-repair.ts:507` names greenhouse/high tunnel/nursery/cold frame | pass |
| Provider schema admits `structureId`, `conditionGain` | generated fallback schema incl. `structure_id` | pass |
| Repair target | handler `machinery-repair.ts:502` finds `state.structures` row by id | pass |
| Precondition chain | requires `constructReady === true`, a completed `construct_structure` order (`order.id === structure.lastConstructWorkOrderId`), a delivered/non-grounded/non-out-of-service, non-laid-up construct machine | pass |
| `constructReady` seed | `buildProtectedStructure` (`protected-cultivation.ts:267`) never sets it | **gap F-03** |
| Condition restore | `repairedCondition = min(100, condition + min(conditionGain, 25))` | pass |
| Cost basis | `assetFullConditionValueCents(structure) × gainApplied / 100`, cash-gated | pass |
| Storm damage cleared only at full condition | `repairedCondition >= 100 ? 0 : prorated` (`:601-613`) | pass |
| Posts once | one `repairs`/`cash` pair per call; `constructReady: false` after use prevents a second free claim | pass |
| Fault recovery path | `serviceGreenhouseClimate` is the separate climate-controller recovery (2,500 c) | pass |
| Recovery discoverability | failure notice (`greenhouse-climate.ts:446`) and alert (`:806`) name `repair_structure` with no construct/loader step | **F-03** |
| Condition restoration cadence | construct work order +10 pts, gated to once per calendar year (`applyStructureConstruction` `constructYearIndex` check, `infrastructure-assets.ts:1750`) | **F-13** |

## Trace

`start_work_order(operation=construct, structureId=PROTECTED-…)` →
`activate_work_order` → scheduler → `applyFieldOperationCompletion` →
`applyStructureConstruction` (condition +10, `constructReady` true,
`lastConstructWorkOrderId` set) → `repair_structure` (+≤25, clears
`constructReady`) → `syncProtectedStructureConditions` copies the new condition
onto the field at the next Night.

## Result

**Degraded** (source-verified): the mechanics are present and post once, but
the named recovery tool fails closed until a loader construct order completes,
and condition can only be rebuilt by 35 points per year.
