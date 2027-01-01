# 04 — Planting settlement

Stage goal: activate with `machine_id`/`machineId` and `operator`/`operatorId`/`operator_id`
(or verify auto-bind/queue), charge seed only on a bound order, and trace settlement into
the stand, inventory and work-order status.

## Stage verdict

**Functional on the live zoned path, with defects** (source-verified). Ticket → binding →
seed consumption → per-zone commit → zone stand is a real, idempotent loop with ledger
posts. Defects: the documented `operator` alias is rejected by the closed schema; a zoned
ticket over an all-occupied field charges seed and commits nothing; the zoned signed-programme
gate trusts a caller `seedSkuId`; and a late replant can throw out of the scheduler.

## Evidence matrix

| Gate | Public surface (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Ticket creation | `plant_field` (required `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits`) | `field-work.ts:255`, phase `*` | `createPlantingWorkOrder` → `createZonedPlantingWorkOrder` | `createOperationWorkOrder` appends order | — | order `status: proposed` | `workOrderId` | — | `registry-work-order-planting.ts:668`, `:1861`; `registry-work-orders.ts:833` | source-verified |
| Activation / binding | `plant_field`, `activate_work_order` (`machine_id`/`machineId`, `operatorId`/`operator_id`) | `maybeActivateCropWorkOrder` | `activateCropWorkOrderCore` → `activateOperationWorkOrder` | binds machine+operator; `reserved`/`active` or queued | scheduler picks active orders | `workOrder.machineId/operatorId/status` | `workOrderStatus`, `queuedReason`, `enablingTool` | — | `registry-work-orders.ts:2987`, `:2829`; `registry-work-order-activation.ts:143` | source-verified |
| Auto-bind | `plant_field` (omit both ids) | `requireRunnable: true` | `bindRunnableCropWorkOrder` | selects free serviceable machine + operator | — | `workOrderStatus` on response | — | — | `registry-work-order-zones.ts:274` | source-verified |
| Banded resource refusals | — | same | `activateOperationWorkOrder` | `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT`/`CROP_SCOPE_MISMATCH` refuse; capacity queues | — | refused order kept (except CROP_SCOPE removed) | `enablingTool: configure_machine` | none (no seed charged) | `registry-work-orders.ts:2918-2955` | source-verified |
| Seed charge once | internal | bound orders only (`isBoundWorkOrder`) | `consumeSeedInventoryForPlantOrder`, `applyEffects` | inventory debit; `seed` debit / `inventory` credit | before binding check | `inputMarketSeedConsumption.workOrderIds` | — | one post per workOrderId | `input-market.ts:1490`; `registry-work-order-planting.ts:2255` | source-verified |
| Settlement into stand | scheduler | `ZONE_COMPLETE` per zone | `applyZoneDECommit` `case 'plant'` → `plantZone` / `replantZone` | writes zone `cropStand`; `applySpilloverProducer` | `scheduler/index.ts:1182` (advance loop), `:2678` (fan-out) | `zone.cropStand`, `zone.standStatus` | `ZONE_COMPLETE` event | stand valued by `zoneCropValues` | `crop-zone-commit.ts:1089`, `:1115`; `crop-zones.ts:503` | source-verified |
| Whole-field settlement | — | whole-field tickets only | `applyCropWorkOrderCompletion` → `applyPlantCompletion` | whole-field `cropStand` + establishment | `scheduler/index.ts:2706` for non-zoned D/E | `field.cropStand` | — | valued by `growingCropValueCents` | `crop-completion.ts:785`, `:1743` | source-verified |
| Settlement failure handling | — | — | `failCropSettlement` (try/catch) for whole-field and fan-out paths; **advance-loop zone commit is not wrapped** | — | — | — | — | — | `scheduler/index.ts:1182` vs `:2690-2705` | source-verified |
| Status lifecycle | `get_work_orders`/reads | scheduler | `maybeActivateCropWorkOrder`, scheduler progress | proposed → active/reserved → complete | `runScheduler` (order progress/commit) | `workOrder.status/progressPct` | `get_scheduler_status` | — | `scheduler/index.ts:662` | source-verified |
| Signed-programme seed identity | `plant_field` `seedSkuId` | — | zoned gate reads caller `input.seedSkuId`; whole-field derives from lot/product | persisted into `effectData.seedSkuId` | — | caller string trusted | — | — | `registry-work-order-planting.ts:2151-2160`, `:2207`; `specialty-contracts.ts:630` | source-verified |
| Occupied-field guard | `plant_field` | — | whole-field `FIELD_OCCUPIED`; zoned path has **no** occupancy gate and falls back `bookedIds = scope.zoneIds` when no zone is plantable | ticket still created | commit idempotently no-ops on active zones | seed charged, nothing planted | `zoneResults` shows skips | seed debit only | `registry-work-order-planting.ts:886`, `:2032-2036` | source-verified |

## Alias / schema parity (source-verified)

- `maybeActivateCropWorkOrder` reads `machineId`/`machine_id` and `operatorId`/`operator`/
  `operator_id` (`registry-work-orders.ts:2844-2849`).
- The provider-visible closed schema for `plant_field` (`schemaWithExtraArgs`, `additionalProperties: false`)
  declares `machineId`, `machine_id`, `operatorId`, `operator_id` but **not** bare `operator`
  (`src/farmbench/tools/input-schema-fallbacks.json`). `normalizeToolArgKeys` has no
  `operator → operatorId` alias. The `plant_field` description nevertheless says "Pass
  `machine_id` and `operator`". A model following the description hits an Ajv
  additional-properties rejection. (F-SP-10)

## Gate summary

| Gate | Result |
|---|---|
| Exposed | mostly — `operator` alias missing from schema |
| Reachable | yes — auto-bind works; explicit ids work (with `operatorId`) |
| Executed | yes — binding, idempotent seed charge, per-zone commit |
| Effective | partial — zoned stand receives no establishment terms (F-SP-04); caller `seedSkuId` trusted (F-SP-01) |
| Observable & recoverable | partial — `zoneResults`/notice publish skips, but all-occupied fallback burns seed (F-SP-08); late replant crash (F-SP-07) |
| Settled & durable | yes for inventory/cash/idempotency; stand persists on the zone |
| Repeatable & economical | partial — seed can be charged for a no-op booking |

## Findings touched

- F-SP-01 (High: caller `seedSkuId` trusted at programme gate)
- F-SP-07 (Critical: unguarded replant throw → tick crash)
- F-SP-08 (High: all-occupied zoned field charges seed, commits nothing)
- F-SP-10 (Low: `operator` alias absent from closed schema)

## Post-remediation status (2026-12-31)

**Functional.** F-SP-01: the zoned signed-programme gate and persisted `seedSkuId` use the
lot-derived SKU (a disagreeing caller value is echoed in `ignoredArgs`). F-SP-07: a zoned
replant is pre-checked with `canReplantZone` at ticket time (`VALIDATION_ERROR` /
`NO_REPLANT_WINDOW`) and the scheduler wraps `applyZoneDECommit` in a try/catch routed to
`failCropSettlement`. F-SP-08: an all-occupied zoned field returns `FIELD_OCCUPIED` with
the per-zone `zoneResults` and charges no seed. F-SP-10: the `plant_field` schema admits
the documented `operator` alias. Verified in
`tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts`.
