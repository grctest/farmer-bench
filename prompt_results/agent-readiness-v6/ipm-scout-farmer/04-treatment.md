# 4. Treatment

**Stage verdict: partially functional (source-verified).** `spray_field` → `createSprayWorkOrder` → `activate_work_order` → scheduler → `applySprayWorkOrder` is a complete, settled path with real inventory, certification, WPS, label, efficacy, residue and resistance effects. The blocking gap is that the economic-threshold decision is only evaluated at booking; activation/resume re-checks label legalities but not the threshold (IPM-01). Resistance is gated on field peak rather than product mode (IPM-04).

## Scope

`spray_field` followed by `activate_work_order`; product inventory/rate units, applicator and WPS gates, label constraints, setup/coverage efficacy, under-dose resistance, completion settlement, rejection recovery.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `spray_field` (`field-work.ts:348`, order 15, phase `M/A/E`) single registry entry; schema `schemaWithExtraArgs('spray_field','field_work', ZONE_SCOPE_PROPERTIES)` + fallback keys; `activate_work_order` (`scheduler.ts:393`, order 12, phase `M/A/E`). | source-verified |
| Reachable | Phase `M/A/E` (not Night/reflection); requires an existing field, crop stand; `productId` must be `crop_protection` priced per L in the catalog; inventory `L` must cover `rate×acres` (else `QUEUED` with `enablingTool: order_input`); `INSUFFICIENT_FUNDS` names `borrow_operating_line`; queue with `activate_work_order` when no machine/operator auto-binds. | source-verified |
| Executed | Dispatcher `invokeTool` → `validateToolArgs` → handler → `createSprayWorkOrder` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder(requireRunnable)` → `activateOperationWorkOrder` (cert/WPS/PPE/REI/label) → scheduler completes the order → `applyCropWorkOrderCompletion` → `applySprayWorkOrder`. | source-verified |
| Effective | Completion consumes inventory, applies `sprayCoverageEfficacy` (coverage/drift/washoff/scouting/sub-label), writes residue/REI/plant-back/carryover/seedbank, increments `sprayApplications`, and the tick rebuilds `fieldMoaResistance` from the completed order. | source-verified |
| Observable | Warnings (under_rate, streaky_coverage, pollinator adjacency), `RESISTANCE_LIMIT`, `BELOW_ACTION_THRESHOLD`, `ENABLING_TOOL_REQUIRED`+`SCOUT_REQUIRED`, `LABEL_VIOLATION` blocks, `TANK_MIX_INCOMPATIBLE`, `EXPIRED_STOCK`, `UNKNOWN_MACHINE`, `SPRAYER_SETUP_OUT_OF_BOUNDS` with enabling tools. | source-verified |
| Settled | Product consumption in `applySprayWorkOrder`; treatment charge via `weedCompletionCharges` → `settleAgronomyCharges` → `postLedgerEntry` (crop_protection/cash) in `createAgronomySystem`; late charge only when not already ledger-recorded (order-tag dedupe). | source-verified |

## Trace

- **Public tool / schema.** `spray_field` accepts `fieldId`/`field_id`, `productId`/`product_id`, `rateLPerAcre`/`rate_l_ac`/`rate`, optional `machineId`/`operatorId`, zone scope `zoneId`/`zones[]`, setup (`nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`), `tankMixIds` (≤4), `expiredStockOverride`, `uncleanOverride`, `strict`, ticket fields. `activate_work_order` accepts `workOrderId`/`work_order_id`/`id`/`orderId` plus optional `machineId`/`operatorId`.
- **Booking gates.** `workWindowBlock('spray')`; `sprayDriftDecision`; `sprayThresholdBlock` (fresh scouting ↔ guild, economic `treat`, resistance); `labelRateExceeded` (`LABEL_RATE_EXCEEDED`); `duplicateSprayForField` (`DUPLICATE_SPRAY`); in `createSprayWorkOrder`: catalog product with `category==='crop_protection'` and `unit==='L'`, positive rate, caller growth stage must equal stand stage, owned unit, `changeoverReason` (`UNCLEANED_CHANGEOVER` unless `uncleanOverride`), zone acres, tank mix, inventory (`QUEUED`), expired stock, `checkStandardSprayBlocks`/`checkZoneSprayBlocks` (legal mirror: PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED; strict adds rate/wind/etc.), `applySprayLabelChecks` (records violations + warnings), funds.
- **Activation gates.** `activateOperationWorkOrder`: operator `sprayer_applicator` + `wps_handler`, `spray_hand` specialty (unless both certs), PPE stock (`sprayPPEStocked`), REI re-entry `SAFETY_BLOCK` unless supervisor override, re-runs `checkStandardSprayBlocks`. **Does not call `sprayThresholdBlock`** — IPM-01.
- **Completion.** `crop-completion.ts:1772` → `crop-operations.ts#applySprayWorkOrder`: `sprayEfficacyMultiplier` (hygiene/stock) × bloom × tank mix antagonism → `sprayCoverageEfficacy(base, setup, drift, scouting, subLabel, washoff)`; under-dose from `subLabelRateOutcome`; under-rate/large-weed seedbank escapes; REI/plant-back/carryover writes; broad-spectrum insecticide wipes active beneficials (`crop-operations.ts:1156`).
- **Resistance.** `fieldMoaResistance(workOrders, fieldId)` rebuilds from completed orders; `sprayResistanceDecision` uses field peak (`RESISTANCE_SPRAY_GATE = 0.9`); `sprayThresholdBlock` rejects `RESISTANCE_LIMIT` on the peak, not the incoming product's mode (IPM-04). Under-dose +0.15, same-mode streak≥2 +0.1/step, tank-mix conflict +0.05 via `resistanceFactorAfterSpray`.
- **Scheduler / Night.** Completed work orders settle through `applyCropWorkOrderCompletion`; `createAgronomySystem` calls `settleAgronomyCharges` each tick; the same tick recomputes `fieldMoaResistance`.
- **Persistence / invariants.** `workOrders` unique ids, `workOrderIdSequence` monotonic, `assertFieldChemicalState` bounds seedbank/carryover/resistance 0..1; `field.sprayRateByProduct`/`sprayRateYearIndex` annual label counter.
- **Ledger / NAV.** `crop_protection` debit + `cash` credit at settlement; inventory lots are consumed and their value leaves inventory. `postLedgerEntry` in `engine/ledger.ts`.
- **Exact symbols.** `field-work.ts#fieldWorkToolEntries`, `registry-work-orders.ts#createSprayWorkOrder`, `work-order-label-checks.ts#applySprayLabelChecks`, `work-order-label-checks.ts#checkStandardSprayBlocks`, `registry-work-order-activation.ts#activateOperationWorkOrder`, `crop-operations.ts#applySprayWorkOrder`, `crop-interventions.ts#sprayCoverageEfficacy`, `agronomy.ts#fieldMoaResistance`, `application-constraints.ts#resistanceFactorAfterSpray`, `field-work-resistance.ts#sprayThresholdBlock`.

## Findings touched

- IPM-01, IPM-04, IPM-10 (see `findings-and-fixes.md`).
