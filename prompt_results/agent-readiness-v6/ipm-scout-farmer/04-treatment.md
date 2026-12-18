# Stage 4 — Treatment

**Verdict: Partially functional.**

`spray_field` is a real, gated booking path: economic scouting, drift, label rate, duplicate-pass, inventory reservation, zone scope, changeover, ticket strictness, tank-mix compatibility and setup bounds are checked before a work order is created; label cuts are recorded as priced violations. `createSprayWorkOrder` and `activateOperationWorkOrder` bind/run the order, and `applySprayWorkOrder` consumes inventory, applies coverage/stock/scouting efficacy, stamps REI, plant-back, carryover, spray damage and resistance on completion. The core defect is that the economic threshold is checked only at booking: activation and resume re-check label blocks but never the treatment decision.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Spray tool is registered once, provider-visible | `spray_field` | `field-work.ts#fieldWorkToolEntries` order 15, domain `field_work`, phase `M/A/E` | source-verified | Pass |
| Schema admits product/rate/aliases/setup/ticket/zone args | `spray_field` | `input-schema-fallbacks.json#tools.spray_field` + `ZONE_SCOPE_PROPERTIES` | source-verified | Pass |
| Scouting + resistance gate at booking | `spray_field` | `sprayThresholdBlock` → `ENABLING_TOOL_REQUIRED`/`BELOW_ACTION_THRESHOLD`/`RESISTANCE_LIMIT` | source-verified | Pass (booking only) |
| Drift gate precedes booking | `spray_field` | `sprayDriftDecision` → `PRECONDITION_FAILED` with `enablingTool: get_drift_risk` | source-verified | Pass |
| Label rate ceiling and duplicate pass refused | `spray_field` | `labelRateExceeded` → `LABEL_RATE_EXCEEDED`; `duplicateSprayForField` → `DUPLICATE_SPRAY` | source-verified | Pass (booking only) |
| Product must be catalog crop-protection priced per L; rate positive | `spray_field` | `createSprayWorkOrder` | source-verified | Pass |
| Inventory reserved; shortfall queues with `order_input` hint | `spray_field` | `reservedInventoryQuantity` → `QUEUED` with `missingL`, `enablingTool: order_input` | source-verified | Pass |
| Applicator/WPS certification enforced at activation | `activate_work_order` | `activateOperationWorkOrder` + `checkStandardSprayBlocks` | source-verified | Pass |
| Label constraints are state-derived, not caller labels | `activate_work_order`, `spray_field` | `applySprayLabelChecks` → `checkApplicationLabel`; `sprayLegalContextWithBuffer` prefers persisted harvest/REI/plant-back/buffer | source-verified | Pass |
| Efficacy uses setup, scout recency, stock and under-dose | completion | `crop-operations.ts#applySprayWorkOrderCore` → `crop-interventions.ts#sprayCoverageEfficacy` | source-verified | Pass |
| REI / plant-back / carryover / resistance stamped once | completion | `applySprayWorkOrderCore`, `applySprayWorkOrder` (residue) | source-verified | Pass |
| Threshold re-checked at activation or resume | `activate_work_order`, `resume_work_order` | only `checkStandardSprayBlocks` is called; no `sprayThresholdBlock` caller outside `field-work.ts` | source-verified | **Fail** (IPM-01) |
| Rejection recovery is actionable | all rejections | specific codes with `enablingTool` (`scout_field`, `order_input`, `manage_sprayer`, `repair_machine`) | source-verified | Pass |
| Ledger/NAV settlement posts once per order | Night/completion | `postLedgerEntry` debits `crop_protection`, credits `inventory`/`cash`; `weedCompletionCharges` dedupes by order tag | source-verified | Pass |

## Full trace

### 1. Exposed / schema

`field-work.ts#fieldWorkToolEntries` order 15 (`spray_field`) and `scheduler.ts#schedulerToolEntries` orders 12/45/10 (`activate_work_order`, `resume_work_order`, `start_work_order`). The fallback schema for `spray_field` includes every read key in the handler (`productId`, `rateLPerAcre`, `rate_l_ac`, `rate`, `zoneId`, `tankMixIds`, `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `expiredStockOverride`, `uncleanOverride`, ticket keys, `strictLabelMode`). `activate_work_order` allows `workOrderId`/`work_order_id`/`id`/`orderId`. **source-verified.**

### 2. Reachable

Opening inventory has no crop-protection product, so the agent must first call `order_input`; undelivered inputs produce `NEEDS_INPUT_DELIVERY` rather than a silent no-op. Activation requires an owned capable machine and an available operator with `sprayer_applicator`, `wps_handler` and `spray_hand` specialty; otherwise the order is `QUEUED` with an activation hint. All prerequisites are disclosed in the tool description and observations. **source-verified.**

### 3. Executed / mutation

`field-work.ts` booking handler order: closed work window → drift → `sprayThresholdBlock` → `labelRateExceeded` → `duplicateSprayForField` → `createSprayWorkOrder`. `createSprayWorkOrder` validates catalog product/unit/rate, stage tag, changeover, zone acres, ticket strictness, setup bounds, tank mix, inventory reservation, expired stock, zone/standard label blocks, then `applySprayLabelChecks` (records priced violations) and `createOperationWorkOrder`, then `maybeActivateCropWorkOrder(requireRunnable: true)`. `activateOperationWorkOrder` re-derives capacity and runs `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks` + REI gate before binding. **source-verified.**

### 4. Effective

On completion, `applySprayWorkOrderCore` consumes the product lots by `rateLPerAcre × acres` (including stamped/calibration over-rate), posts a balanced inventory/crop-protection/cash entry, computes `efficacyFactor` from `sprayerCoverageEfficacy` (`setupFactor × scoutingFactor × subLabelFactor − drift × 0.15`) and `resistanceBump`, and stamps `sprayApplications`, `sprayRateByProduct`, REI, plant-back, herbicide carryover, spray damage and surviving beneficials. `applySprayWorkOrder` adds sprayer residue on the bound machine. **source-verified.**

### 5. Observable and recoverable

The order's `data` reports warnings, `standingMultiplier`, `pollinatorNoticeActive`, reserved inventory and activation hints. Observations publish resistance and last spray through `sprayResistance`, and alerts name enabling tools. Rejections are non-destructive; a failed activation leaves the proposal intact. **source-verified.**

### 6. Settled and durable

Ledger posting is keyed to the order and `applySprayWorkOrderCore` is idempotent by order id; `weedCompletionCharges` uses `weed-pass-order:<id>` tags to avoid double-charging. `assertStateInvariants` validates scouting/beneficial/units/etc. on each committed state; snapshots re-verify state hashes. **source-verified.**

### 7. Repeatable and economical

`DUPLICATE_SPRAY` refuses a second pass with the same product on the field after a completed pass; resistance stamps accrue only on genuinely repeated same-mode passes. Under-dose (`< 0.85 × max rate`) leaves escapes and stamps resistance. No 365-day replay was run, so terminal-state durability across a full season is **not runtime-probed**. **source-verified** for source-level idempotency.

## Issues

- IPM-01 (Medium): `sprayThresholdBlock` has exactly one caller (`field-work.ts#spray_field` booking); activation/resume never re-check the treatment decision, so a queued spray can be activated after scouting goes stale or flips to "wait".
- IPM-03 (High): the booking gate trusts the free-walk treatment that is systematically `treat: false` (see [03-thresholds.md](03-thresholds.md)).
- IPM-04 (Medium): a 15–44-day-old scout passes the 45-day booking gate but silently cuts efficacy to 0.7 (14-day `hasRecentScouting` window).
