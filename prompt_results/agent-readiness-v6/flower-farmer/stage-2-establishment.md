# Stage 2 — Establishment (flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `order_input` for seed/plugs, `raise_transplants`/`plant_transplants` where a compatible crop exists, and `plant_field`; catalog crop compatibility, seed units, next-morning delivery, work-order binding or queueing, and stand creation into `createCropStand`.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries:136` (`order_input`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`raise_transplants`, `plant_transplants`); `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108` (`plant_field`) | source-verified | All registered once; standard crop domains. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:881` | source-verified | `crop`/`product_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Crop id validated against catalog. |
| Handler | `src/farmbench/engine/input-market.ts#placeInputOrder:532`, `#seedOrderDepositCents:296`, `#supplierOrderFill:127` | source-verified | Real deposit/short-fill/next-morning ETA path. |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`, `#applyPlantCompletion:686`; `src/farmbench/engine/phenology.ts#createCropStand:293` | source-verified | Plant order settles into a graded stand. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:494` | source-verified | Work orders bind/queue with state-derived capacity. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Seed inventory gate at `input-market.ts#requireSeedInventoryForPlantOrder:1297`. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | `pendingInputs` / ETA notices published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Seed cost posts cash; growing crop valued by `growingCropValueCents`. |

## Positive path

The generic establishment loop is real: `order_input` charges a deposit (`seedOrderDepositCents:296`), schedules a next-morning fill with short-fill handling (`supplierOrderFill:127`), `createPlantingWorkOrder` binds a machine/operator or queues (`registry-work-order-planting.ts:494`), `runScheduler` activates it, and `applyPlantCompletion` calls `createCropStand` (`phenology.ts:293`) to open a stand. `seedRateSeedsPerAcre` derives seeding rate (`seed-populations.ts#seedRateSeedsPerAcre:193`) and `requireSeedInventoryForPlantOrder` gates seed availability (`input-market.ts:1297`).

## Negative / guard path

The flower path fails at the first required choice: `CROP_IDS` has no flower (`schemas.ts:43-59`), so `order_input` cannot order "flower seed", `plant_field` cannot target a flower crop, and `varietiesForCrop('flower')` returns no rows (`varieties.ts#varietiesForCrop:189`). Plugs/transplants are unavailable: `TRANSPLANT_CROPS` contains only pumpkin, dry_bean, potato and sugar_beet (`transplants.ts#TRANSPLANT_CROPS:15-45`), so `raiseTransplants` (`transplants.ts:105`) and `useTransplantBatch` (`transplants.ts:190`) cannot raise a flower plug. `requireSeedInventoryForPlantOrder` would gate a non-existent seed lot; there is no flower seed product id to buy. The catalog-validated stand can be created only for a grain/produce crop, never a flower.

## Findings

- **FF-01 (Critical):** add a flower crop id to the closed union at `src/farmbench/catalog/schemas.ts#CROP_IDS:43` plus a matching `catalog/data/crops/` row and variety rows; exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
- **FF-06 (Critical):** no flower transplant entry in `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS:15` for the plug path.
