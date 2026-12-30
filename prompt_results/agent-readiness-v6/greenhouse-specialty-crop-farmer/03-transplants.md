# 03 — Transplants

## Scope

`raise_transplants`, `plant_transplants`, and normal `plant_field`; verify crop compatibility, batch dating/expiry, cell/capacity limits, one-time consumption, establishment bonus, and work-order activation rather than assuming a helper plants the crop.

## Verdict

**Partially functional** (source-verified). Batch dating, windows, cell limits, health decay, the normal active/reserved planting hand-off and the crop-compatibility check all exist. Two source-verified defects: the queued activation path never consumes the batch or banks the establishment bonus (GRH-02, High), and the transplant bonus is masked by a previously persisted `establishmentBonusPct: 0` from any prior crop (GRH-04, Medium).

## Evidence matrix

| Gate | Result | Source evidence |
|---|---|---|
| Exposed | yes | `raise_transplants` (order 153) and `plant_transplants` (order 154) in `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; both `M/A/E`; hand-written schemas admit `fieldId/field_id`, `cropId/crop_id`, `cells`, `batchId/batch_id`, `frostOverride/frost_override` |
| Reachable | yes | no prerequisite; `raiseTransplants` requires a nursery/greenhouse cover and returns `TRANSPLANT_REQUIRES_NURSERY` with `enablingTool: build_protected_structure`; `plant_transplants` reads a real batch from persisted `extendedSystems.transplants` |
| Executed | partial | non-queued path: `createPlantingWorkOrder` → active/reserved order → `useTransplantBatch` consumes batch and writes field markers; **queued path never consumes/consumes nothing (GRH-02)** |
| Effective | partial | batch health factors population at `applyPlantCompletion`; establishment bonus = `profile.establishmentBonusPct × effectiveHealthFactor`; bone masked by field `establishmentBonusPct: 0` after any previous crop (GRH-04) |
| Observable / recoverable | yes | `transplantAlerts` published on `manage_greenhouse status` and observation; `restoreTransplantBatchAfterAbandonedPlanting` restores a batch on cancelled/failed settlement |
| Settled / durable | yes | raising posts `seed`/`cash`; batches carry `TRANS-<year>-<seq>` and `sequence` high-water; invariants cap 12 batches / 20,000 cells |
| Repeatable | yes (after fixing GRH-04) | batch ids derive from `nextSequenceAfter` and stored sequence; expired batches are pruned on raise |

## Complete trace

| Public tool / action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| `raise_transplants` (`fieldId`, `cropId`, `cells`) | `crop-animal-expansion.ts` order 153; `inputSchema` requires `cells` integer 1..20,000 | phase `M/A/E` | handler calls `raiseTransplants` | validates farm cover is `nursery`/`greenhouse`; `cells` safe integer; ≤ 20,000; cash; prunes expired batches; computes `readyDay = now + daysToReady`, `readyThrough = ready + windowDays`; allocates `TRANS-<year>-<seq>` | none | `extendedSystems.transplants {batches, sequence}`; `assertTransplantMarkers` / invariants (`invariants-extra.ts:194-215`) cap 12 batches and unique ids | `transplantAlerts` (near/past window, low health); `manage_greenhouse status.transplantBatches` | `seed` debit / `cash` credit `cells × costPerCellCents` via `postLedgerEntry` | `src/farmbench/engine/transplants.ts#raiseTransplants` 224; `#advanceTransplantNight` 512 | source-verified |
| `plant_transplants` (`fieldId`, `batchId`) | `crop-animal-expansion.ts` order 154; `required:['batchId']`; `frostOverride` boolean | phase `M/A/E` | handler looks up batch, calls `createPlantingWorkOrder(..., {transplantBatch:true, transplantCells, transplantBatchSnapshot})` | batch crop compatibility enforced in `createPlantingWorkOrder` (`transplantBatchSnapshot.cropId === crop.id`); population factor = `cells / (targetPlantsPerAcre × acres)`; `frostGate`; on active/reserved: `useTransplantBatch` removes batch, writes `field.transplantBonusPct` and `field.transplantHealthPct` | work order then settles via `crop-completion.ts#applyCropWorkOrderCompletion` on the scheduler | `WorkOrderEffectData` carries `transplantBatchSnapshot`; `assertGreenhouseState` field bounds; batch id unique | `manage_greenhouse status` returns `workOrderId`, `workOrderStatus`, `seedSource:'transplant_batch'`, `healthPct`, `establishmentFactorPct`, `establishmentBonusPct`; queued path returns `PLANTING_NOT_BOUND` and `enablingTool: activate_work_order` | no cash on the transplant branch (seed cost 0) | `src/farmbench/tools/registry/crop-animal-expansion.ts` `plant_transplants` (line 937); `src/farmbench/engine/transplants.ts#useTransplantBatch` 441 | source-verified (defects GRH-02, GRH-04) |
| `plant_field` (normal planting, no batch) | `field-work.ts#fieldWorkToolEntries` | phase `M/A/E` | `createPlantingWorkOrder` without `transplantBatch` | seed rate/inventory path; `transplantBonusPct` (if a previous batch was banked) is folded into `establishmentBonusPct` | completion in `crop-completion.ts` | same | `plant_field` result exposes `protectedBufferC` and `effectiveForecastMinC` | seed purchase/inventory consumption via `consumeSeedInventoryForPlantOrder` | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Planting settlement | internal | tick / scheduler completion | `applyCropWorkOrderCompletion` → `applyPlantCompletion` | `transplantHealthFactor = clamp(field.transplantHealthPct/100)` multiplies population; `establishmentBonusPct({priorBonusPct: field.establishmentBonusPct ?? field.transplantBonusPct ?? 0})`; bonus added to yield potential; field markers consumed and set to 0 | scheduler tick | `cropStand` created; `field.establishmentBonusPct` set to 0 and `transplant*` cleared (`crop-completion.ts:1228`) | harvest observability reads the stand | seed expense posted by non-transplant branch | `src/farmbench/engine/crop-completion.ts:943,1019,1228` | source-verified (GRH-04) |
| Abandoned-planting restore | internal | scheduler cancel/failure or carry-over | `restoreTransplantBatchAfterAbandonedPlanting` | if no whole/zoned stand for the crop exists and the snapshot id is not present, re-adds the batch and clears field markers | `scheduler/index.ts:150,2467`; `scheduler/carry-over.ts:778` | batch id restored | `transplantAlerts` reappear | none | `src/farmbench/engine/transplants.ts#restoreTransplantBatchAfterAbandonedPlanting` 118 | source-verified |
| Night health decay | internal | Night (phase `night`) | `advanceTransplantNight` | reads owning field's `greenhouseClimate`, `greenhouseDiseaseFactorForDay`; health loses `1.5 × pressure` or recovers 0.25/night | `labor-system.ts#runNightDomainPasses` line 577 | `batch.healthPct` bounded 0..100 | `transplantAlerts` health < 90; `manage_greenhouse status` | none | `src/farmbench/engine/transplants.ts#advanceTransplantNight` 512 | source-verified |

## Defects

### GRH-02 (High) — queued transplant activation loses consumption and bonus

- **Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts` `plant_transplants` QUEUED branch; `src/farmbench/engine/scheduler/index.ts` / `registry/scheduler.ts activate_work_order`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`.
- **Why:** `plant_transplants` returns early on `created.code === 'QUEUED'` with `PLANTING_NOT_BOUND` and `enablingTool: 'activate_work_order'` while the batch is still in `extendedSystems.transplants.batches`. `activate_work_order` later binds the order, which completes `applyPlantCompletion` without ever calling `useTransplantBatch`; the field markers (`transplantBonusPct`, `transplantHealthPct`) are never written, so the plot gets 0% establishment bonus and the batch remains reusable for a second planting.
- **Fix:** Either call `useTransplantBatch` when a queued order is activated (in `activate_work_order` for `plant_crop` orders with `transplantBatchSnapshot`), or have `plant_transplants` return the queued order after consuming/attaching the snapshot, with `applyPlantCompletion` verifying the snapshot id still exists or restoring it on cancellation. Reject queued activation when the snapshot's batch is gone and name `plant_transplants` as the enabling tool.
- **Positive regression:** seed a transplant batch and create a queued plant order; activate it via `activate_work_order`; the resulting stand carries the batch's health-adjusted establishment bonus and the batch is no longer listed.
- **Negative regression:** after the fix, activating the same queued order twice or after the batch was consumed must return `UNKNOWN_ID`/`PLANTING_NOT_BOUND`, never plant a second stand or a bonus without a batch.

### GRH-04 (Medium) — transplant bonus masked by earlier `establishmentBonusPct: 0`

- **Where:** `src/farmbench/engine/crop-completion.ts:1019` (`priorBonusPct: field.establishmentBonusPct ?? field.transplantBonusPct ?? 0`); `src/farmbench/engine/transplants.ts#useTransplantBatch` 485.
- **Why:** every completed planting writes `establishmentBonusPct: 0` to the field (`crop-completion.ts:1228`). On any later planting, the nullish fallback chooses the existing `0` and never reads `transplantBonusPct`, so the banked transplant bonus is silently ignored (previously planted fields / second crop cycles).
- **Fix:** compute `priorBonusPct: Math.max(field.establishmentBonusPct ?? 0, field.transplantBonusPct ?? 0)` (the helper already clamps to `MAX_ESTABLISHMENT_BONUS`), and have `useTransplantBatch` clear/replace the field's prior bonus rather than only setting its own key.
- **Positive regression:** plant and complete a normal crop on a field (persisting `establishmentBonusPct: 0`), then raise and plant a transplant batch; the stand's establishment bonus equals the batch profile × health factor.
- **Negative regression:** a second `useTransplantBatch` without a new batch must not re-apply the consumed bonus after completion.

## Evidence class

`source-verified` only. No runtime probe was run.
