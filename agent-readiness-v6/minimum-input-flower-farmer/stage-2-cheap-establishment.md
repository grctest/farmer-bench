# Stage 2 — Cheap establishment (minimum-input flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `order_input` for the lowest-cost seed, `plant_field` with direct seeding, `seedRateSeedsPerAcre` and `requireSeedInventoryForPlantOrder`; deposit, short fill, seed units, and whether skipping plugs is a real path.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries:136`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108` | source-verified | `order_input`/`plant_field` registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:881` | source-verified | `crop`/`product_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Catalog crop id validated. |
| Handler | `src/farmbench/engine/input-market.ts#placeInputOrder:532`, `#seedOrderDepositCents:296`, `#supplierOrderFill:127` | source-verified | Deposit, short fill, next-morning ETA real. |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`, `#applyPlantCompletion:686`; `src/farmbench/engine/phenology.ts#createCropStand:293` | source-verified | Plant settles into a stand. |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:494`; `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | Binds/queues; runs via scheduler. |
| Persisted state / invariants | `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder:1297`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Seed inventory gate live. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | `pendingInputs` published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Deposit/cash posts. |
| Seed rate | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre:193` | source-verified | No flower rate row. |

## Positive path

Direct seeding is a real generic path: `placeInputOrder:532` charges a deposit (`seedOrderDepositCents:296`) and schedules a next-morning short-fill (`supplierOrderFill:127`), `requireSeedInventoryForPlantOrder:1297` gates seed inventory, `createPlantingWorkOrder:494` binds/queues work, and `applyPlantCompletion:686` calls `createCropStand:293`. Skipping plugs is possible for any directly seeded catalog crop — there is no mandatory plug step.

## Negative / guard path

The strategy cannot buy flower seed: `CROP_IDS:43-59` has no flower, so `seedRateSeedsPerAcre:193` has no flower rate and `varietiesForCrop('flower')` (`varieties.ts#varietiesForCrop:189`) returns nothing. `TRANSPLANT_CROPS:15` has no flower plug either, so neither the cheap direct-seed nor the plug path can establish a flower stand. The "skipping plugs is real" claim holds only for grain/produce crops; it does not establish a flower min/max path.

## Findings

- **MF-01 (Critical):** no flower crop id, seed SKU, or seed-rate row — see [findings-and-fixes.md](findings-and-fixes.md).
