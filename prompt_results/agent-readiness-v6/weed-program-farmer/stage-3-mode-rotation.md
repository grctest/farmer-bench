# Stage 3 — Mode rotation

**Verdict: Partially functional** (mode recording, streak/reset math, resistance
gate and completed-order sequencing are source-verified; runtime success and the
full 365-day resistance path were not probed).

`withRecordedSprayMode` stamps the label mode of action onto a successfully
booked spray effect. `fieldMoaResistance` rebuilds resistance from **completed**
orders in completion-tick order, resets the same-mode streak at year boundaries,
applies under-dose and tank-mix increments through `resistanceFactorAfterSpray`,
and lets completed mechanical weed passes relieve accumulated pressure.
`sprayThresholdBlock` refuses a booking at resistance ≥ 0.9 and feeds the same
number to scouting advice and observation. `DUPLICATE_SPRAY` and the label-rate
gate stop repeat same-product passes before booking.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `spray_field` (order 15, phase `M/A/E`) is the public booking and wraps `createSprayWorkOrder` with `withRecordedSprayMode` | `src/farmbench/tools/registry/field-work.ts` lines 367–464 | source-verified |
| Booking records mode from `productMode(productId)` on the effect, falling back to product id | `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`; `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` (broadleaf/grass vs insecticide/fungicide) | source-verified |
| `fieldMoaResistance` uses completed orders sorted by `lastProgressTick`, resets streaks by `clockAtTick(...).yearIndex`, tracks per-mode peaks and applies mechanical relief | `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (lines 623–732), `#MECHANICAL_RESISTANCE_RELIEF_PER_PASS` = 0.1, `#sprayModeOfAction` | source-verified |
| Under-dose (+0.15), streak ≥ 2 (+0.1 per extra pass) and tank-mix conflict (+0.05) increments are live | `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP`, `#RESISTANCE_UNDERDOSE_INCREMENT` | source-verified |
| Booking refuses resistance ≥ 0.9 with `RESISTANCE_LIMIT` and a registered enabling tool | `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision`, `#sprayThresholdBlock` (lines 256–268) | source-verified |
| A completed same-product pass on the field is refused `DUPLICATE_SPRAY`; a rate above label is refused `LABEL_RATE_EXCEEDED` | `src/farmbench/tools/registry/field-work.ts` lines 422–460 | source-verified |
| Same-mode accrual also stamps a separate mechanical weed-resistance record: caller labels echoed as `ignoredArgs`, cross-field uplift only via a shared uncleaned machine | `src/farmbench/engine/crop-operations.ts#weedResistanceForOrder` (lines 181–252), `WEED_RESISTANCE_CALLER_KEYS`; `src/farmbench/engine/application-constraints.ts#crossFieldResistanceUplift` | source-verified |
| The same resistance is consumed by `scout_field` advice, `get_field_status` `weedRisk` and `weedManagementAlerts`; all read the same helper | `src/farmbench/tools/registry/field-work.ts#scout_field` lines 777–789, 988–989; `src/farmbench/tools/registry/observability.ts#weedRiskView`; `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` | source-verified |
| Re-entry and sprayer-changeover gates are checked at booking/activation, not only in advice | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` lines 2021–2035; `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason`; stage 6 | source-verified |
| The resistance gate is **not** re-evaluated at `activate_work_order`; the only booking caller is `spray_field.invoke`, so a queued same-mode order can activate after resistance rises | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` callers; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (no resistance call) | source-verified (F41-03) |
| Invariants bound completed resistance and seedbank/carryover; no runtime replay was performed | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` | source-verified |

## Complete trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `spray_field` — `fieldId`, `productId`/`product_id`, `rateLPerAcre`/`rate_l_ac`, `machineId`, `operatorId`, `growthStageAtApplication`, `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`, `bufferM`, `stopRule`, `strict`/`strictLabelMode`, `uncleanOverride`, `zoneId`/`zones[]`; `activate_work_order` — `workOrderId`, operator/machine bindings, REI override keys. |
| Registration / availability predicate | `spray_field` order 15 and `activate_work_order` order 12 in `fieldWorkToolEntries`/`schedulerToolEntries`, phase `M/A/E`; no livestock prerequisite; `availableToolsForState` filters phase/domain only. |
| Handler | `fieldWorkToolEntries#spray_field.invoke` → `sprayThresholdBlock` → `createSprayWorkOrder` → `withRecordedSprayMode`; activation → `activateOperationWorkOrder`. |
| Engine mutation | Booking reserves product inventory, stamps `modeOfAction` on the work-order effect; completion mutates `sprayRateByProduct`, `sprayApplications`, carryover, seedbank and resistance records. |
| Scheduler / Night caller | `fieldMoaResistance` is recomputed from `workOrders` by reads and invariants; Night agronomy charges sprays via `weedCompletionCharges`; no hidden resistance accumulator. |
| Persisted state / invariants | `WorkOrderState.effectData.modeOfAction`, `status`, `lastProgressTick`; `field.weedResistance`, `field.sprayRateByProduct`, `field.herbicideCarryover`; `assertFieldChemicalState` checks bounds. |
| Observation / alert | `scout_field` publishes `resistance`/`resistanceLimit`/`resistanceVisiblePressure`; `weedRisk` and `weedManagementAlerts` publish persisted resistance; `RESISTANCE_LIMIT` names `scout_field`. |
| Ledger / NAV settlement | Chemical inventory cost posts at spray completion (`crop-operations.ts` lines 943–969); application charge posts once via `weedCompletionCharges`/`settleAgronomyCharges` (see M-41-3). |
| Exact source symbol | `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`, `#sprayResistanceDecision`, `#sprayThresholdBlock`; `src/farmbench/engine/agronomy.ts#fieldMoaResistance`; `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#PRODUCT_MODE` owner `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` |
| Evidence class | source-verified; runtime not re-probed |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | One `spray_field` entry; aliases expanded by `normalizeToolArgKeys`; no duplicate registration (`TOOL_BY_NAME` throws). |
| Reachable | Pass | Needs inventory (order_input recovery if short), capable sprayer/operator at activation; no hidden state. Opening inventory has no herbicide — `QUEUED` with `enablingTool: order_input`, non-destructive. |
| Executed | Pass (static) | Booking/activation/completion handlers and resistance helper all have live callers; runtime not re-probed. |
| Effective | Pass | Resistance changes efficacy/quality and gates further bookings from persisted completed orders. |
| Observable and recoverable | **Partial** | Resistance visible in three reads; the free-walk enabling gate can fail to record weed focus (M-41-2), and activation does not re-check the gate (F41-03). |
| Settled and durable | Pass (static) | Completion-keyed charges dedupe by structured order tag; year reset derived from persisted ticks. |
| Repeatable and economical | Pass (technical) | Rotation/relief math deterministic; profitability unverified; economics of the published ladder are misleading (M-41-3). |

## Stage findings

- **M-41-2** — scouting enabling-gate focus mismatch; see [findings-and-fixes.md](findings-and-fixes.md#m-41-2).
- **M-41-3** — published ladder economics vs actual chemical charge; see [findings-and-fixes.md](findings-and-fixes.md#m-41-3).
- **F41-03** — queued same-mode spray bypasses the resistance gate at activation; see [findings-and-fixes.md](findings-and-fixes.md#f41-03).
