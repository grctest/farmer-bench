# Stage 3 - Transplants

**Configuration:** seed `gh-persona-7`, `realism_v1`, `standard` opening (`F-001`, 40 acres, 10,000,000 cents cash), 365 days.
**Evidence:** `source-verified`; no runtime probe.
**Stage verdict: Not functional.** Raising is reachable and priced, but the hand-off cannot succeed on any field this persona can use: the 20% population floor requires more cells than the hard 20,000-cell batch cap.

## Evidence matrix

| Gate | Public surface (tool/action + schema) | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `raise_transplants` `{fieldId|field_id, cropId|crop_id, cells}` closed schema, cells 1-20,000 | `crop-animal-expansion.ts`, order 153, `field_work`, `M/A/E`, no `available` predicate | handler → `raiseTransplants` | none | appends `extendedSystems.transplants.batches[]` and `sequence`; invariant caps 12 batches, cells ≥1, ready day 1-365, health 0-100 | `manage_greenhouse status` lists batches; `transplantAlerts` names readiness/expiry/health | `seed` debit / `cash` credit for `cells × costPerCellCents` | `src/farmbench/engine/transplants.ts#raiseTransplants` | source-verified |
| Executed | Nursery health Night pass | no tool: `runNightDomainPasses` | `advanceTransplantNight` reads each batch field's climate; disease pressure above 1 loses 1.5 health per pressure point, otherwise +0.25/night | `labor` Night, owner-only included | writes bounded `healthPct` | health alerts below 90% | none | `src/farmbench/engine/transplants.ts#advanceTransplantNight` | source-verified |
| Exposed | `plant_transplants` `{fieldId|field_id, batchId|batch_id, frostOverride|frost_override}`, `batchId` required | order 154, `field_work`, `M/A/E`; hand-written closed schema with no zone scope | handler: batch lookup → `createPlantingWorkOrder(...,{transplantBatch, transplantCells, transplantBatchSnapshot})` → on bound order `useTransplantBatch` → for zoned fields move markers into the order and clear the field | planting work order is completed by the scheduler | `useTransplantBatch` writes `field.transplantBonusPct`/`transplantHealthPct` and removes the batch; `applyPlantCompletion` consumes the markers into `establishmentBonusPct` and resets it to 0 | `manage_greenhouse status` alerts; field observation `populationBonusSplit` | no seed charge for a transplant order (`seedCostCents: 0`); the bonus enters `yieldPotential` | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/engine/transplants.ts#useTransplantBatch`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Effective | Establishment bonus | `establishmentBonusPct` | `plant_transplants` stores `profile.establishmentBonusPct × health factor` on the field; planting settlement folds it into yield potential and caps the total at `MAX_ESTABLISHMENT_BONUS` 0.05 | scheduler completion | `transplantBonusPct` invariant 0-0.05 | field observation | no posting | `src/farmbench/engine/yield.ts#establishmentBonusPct` | source-verified |
| Recoverable | Batch restore on abandoned planting | scheduler/cancel paths | `restoreTransplantBatchAfterAbandonedPlanting` restores the snapshot only when no crop or zone stand was planted and the id is absent, then clears field markers | `scheduler/index.ts`, `scheduler/carry-over.ts`, `tools/registry/scheduler.ts` | bounded snapshot on the order effect data | none | none | `src/farmbench/engine/transplants.ts#restoreTransplantBatchAfterAbandonedPlanting` | source-verified |
| Exposed | Batch dating/expiry | fields on the batch | `raiseTransplants` sets `readyYearIndex/readyDay/readyThroughYearIndex/readyThroughDay`; `useTransplantBatch` refuses before ready and after the window; raising prunes expired batches and keeps `sequence` | none | invariant checks `readyDay` 1-365 but not `readyThroughDay` | alerts distinguish ready, expiring and expired | none | `src/farmbench/engine/transplants.ts#raiseTransplants`; `#useTransplantBatch` | source-verified |

## The population impossibility (GHV6-02)

`seedPopulationOutcome` in `src/farmbench/tools/registry-work-order-planting.ts` refuses a transplant batch whose cells are below **20% of target population**:

```
popFactor = min(1, transplantCells / (targetPlantsPerAcre × bookedAcres))
refuse if popFactor < 0.2
```

`targetPlantsPerAcre` is `seedRateSeedsPerAcre(cropId, effectivePlantingSeedRate(crop))`, and `MAX_TRANSPLANT_CELLS` is 20,000 (`src/farmbench/engine/transplants.ts`). On the 40-acre opening field:

| Crop | Seeds/acre from the catalog rate | Minimum cells at 20% × 40 ac | Maximum cells | Result |
| --- | --- | --- | --- | --- |
| pumpkin | 5,250 | 42,000 | 20,000 | refused |
| dry_bean | 105,000 | 840,000 | 20,000 | refused |
| potato | 17,600 | 140,800 | 20,000 | refused |
| sugar_beet | 55,000 | 440,000 | 20,000 | refused |
| cut_flowers | 45,000 | 360,000 | 20,000 | refused |
| sunflower_flowers | 18,000 | 144,000 | 20,000 | refused |

Even the two 20-acre opening zones do not help: pumpkin needs 21,000 cells on 20 acres, and the other five are far above. `plant_transplants` also has a closed hand-written schema with no `zoneId`/`zones`, so a zone-scoped workaround is not expressible through the tool at all. Dry bean is impossible on any field of one acre or more (21,000 cells needed for one acre), because the batch cap is a single batch.

The only way to reach the floor is a destination field under ~19 acres (pumpkin), ~5 acres (potato/sunflower flowers), ~2 acres (cut flowers), ~1 acre (sugar beet) or under 1 acre (dry bean). The canonical opening has no such field, and `plant_transplants` cannot split a batch across fields.

## Other transplant defects

- **Queued orders are discarded (GHV6-22).** `plant_transplants` returns the original `state` when `createPlantingWorkOrder` returns `QUEUED`, so the proposed order it just built is not persisted even though the response reports `workOrderStatus: 'queued'`.
- **Wrong enabling tool on the nursery prerequisite (GHV6-21).** `raiseTransplants` returns `TRANSPLANT_REQUIRES_NURSERY` with `enablingTool: 'manage_greenhouse action=enable'`, but `enable` itself requires an existing protected structure. The real next tool is `build_protected_structure` with kind `nursery` or `greenhouse`.
- **Expired batches persist until another is raised.** `raiseTransplants` prunes expired batches only as part of a new raise; otherwise they stay in state (invariant-valid) and are only cleared by a failed `useTransplantBatch` (`TRANSPLANT_EXPIRED`) or the alert. This is bounded (12) and low impact.
- **`readyThroughDay` is not invariant-checked.** `assertCropAnimalCareState` bounds `readyDay` to 1-365 but not `readyThroughDay`, so a window can cross the year boundary (handled by absolute-day arithmetic) or be malformed without failing a tick.

## What works

- Cost is charged per cell from the published profile and posts a balanced `seed`/`cash` entry; an over-cap, over-cash or invalid cell count is refused before state changes.
- Batch ids are monotonic through `nextSequenceAfter` with a persisted high-water `sequence`, so pruning cannot recycle an id.
- The batch is consumed only after a planting order binds (`maybeActivateCropWorkOrder` with `requireRunnable: true`), and the snapshot is restored on an abandoned order through three call sites.
- The establishment bonus is capped at 5% and consumed exactly once at plant completion; a second crop cannot claim it.
