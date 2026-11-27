# Stage 3 — Gate checks — label-compliant applicator

## Stage verdict

Partially functional.

## Scope

Trace `spray_field` through `createSprayWorkOrder`, `checkApplicationLabel`, `applicationViolationReasons` and `applySprayLabelChecks`; distinguish the pure checker's first refusal from public booking policy.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `spray_field` in `fieldWorkToolEntries` `registry/field-work.ts:121`, phase M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | ticket keys (`mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack`) in fallback key sets; `field_id`, `product_id` aliases | Admits handler keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `normalizeToolArgKeys` | Enforced | source-verified |
| Handler | `registry/field-work.ts:127` calls `sprayThresholdBlock`, then `createSprayWorkOrder`, then `withRecordedSprayMode` | Real handler | source-verified |
| Engine mutation | `createSprayWorkOrder` `registry-work-orders.ts:888` builds order; `applySprayLabelChecks` `:1125` returns `LABEL_VIOLATION` or `BOOK`/`QUEUED` | Mutates | source-verified |
| Scheduler / Night caller | `activateOperationWorkOrder` `registry-work-order-activation.ts:60` re-checks `checkStandardSprayBlocks` at `:402` | Runs | source-verified |
| Persisted state / invariants | work order status, `assertWorkOrders` | Guarded | source-verified |
| Observation | proposed order surfaces as work-order alert naming `activate_work_order` | Observable | source-verified |
| Ledger / NAV / scoring | inventory drawn and cost posted at completion (`crop-operations.ts`) | Settled | source-verified |

## Positive path

`checkApplicationLabel` (`application-constraints.ts:340`) returns the first refusal; `applicationViolationReasons` (`:1097`) returns the full scan. `applySprayLabelChecks` (`work-order-label-checks.ts:85`) calls both (`:166-167`) and `createSprayWorkOrder` refuses on the four blocking reasons (`:1103`). `plantBackKnown` is derived from `legal?.plantBackElapsedDays` (`:330`) so a first spray is not falsely blocked.

## Negative / guard path

A fresh `treat:false` scout returns `BELOW_ACTION_THRESHOLD` with `enablingTool: 'scout_field'` before any work order exists. A rejected label check leaves state unchanged and returns `LABEL_VIOLATION` with the reason list. Per v4, the four-reason block set is unchanged; stage, pollinator, wind, rate and annual-rate cuts remain priced-only.

## Exact citations

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`:121`)
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (`:888`)
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (`:85`)
- `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (`:340`)
- `src/farmbench/engine/application-constraints.ts#applicationViolationReasons` (`:1097`)
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (`:60`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| L-01 | High | Only `PHI`, `REI`, `PLANT_BACK`, `BUFFER` block a spray; other label cuts are advisory/priced. |
| L-04 | Medium | `sprayThresholdBlock` is mode-blind despite `resistanceFactorAfterSpray` being wired to agronomy. |
