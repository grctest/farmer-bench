# Gate 7 — Recoverable at real cost

Replant, spray, drying/aeration and disposal must be reachable, bounded and charged once, leaving residual damage.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field`, `spray_field`, `manage_storage`, `manage_bees`; work orders need machine/operator binding. | `tools/registry.ts#TOOL_REGISTRY`, `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` |
| Registration/availability predicate | `activate_work_order` re-derives capacity and checks implement capability. | `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `engine/scheduler/capacity.ts#capacityResourcesForState` |
| Handler | Plant/spray completion settles effects keyed by order id; drying charges from catalog. | `engine/crop-operations.ts#applySprayWorkOrder`, `engine/drying.ts#estimateDrying` |
| Engine mutation | `replantTriggered` gates a second pass; `amendmentNitrogenCreditPerTick` amortises credit; drying conserves dry matter. | `engine/timing-curves.ts#replantTriggered`, `engine/timing-curves.ts#replantEconomics`, `engine/drying.ts#estimateDrying` |
| Scheduler/Night caller | Night applies shrink and reports residual loss after aeration. | `engine/market-system.ts:549-583` |
| Persisted state | `lot.quantity`, `lot.valueCents`, `field.cropStand.cumulativeQuality`, work order `status`. | `engine/state/storage-state.ts`, `engine/state/field-state.ts` |
| Observation/alert | Warnings name `manage_storage`, `manage_bees`, `activate_work_order`. | `engine/observe-alerts.ts:2524-2526`, `engine/observe.ts:458-473` |
| Recovery action | Aeration can only lower the mycotoxin index; `safeStorageMoisture` gates bin entry. | `engine/drying.ts#mycotoxinRiskIndex`, `engine/drying.ts#safeStorageMoisture`, `#binEntryAllowed` |
| Buyer/disposal gate | Sample-grade lots still price through `settledLotPriceCents`; no relabel upgrade. | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | Drying and spray debits post once through `postLedgerEntry`; NAV reflects residual grade. | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Bounds verified: `MAX_DRYER_BUSHELS_PER_CALL` caps a drying window at 5,000 bu, `planDryerBatch` discloses effective hours, `binMixingSpoilageShare` prices mixing loss, and `effectiveGradeForLot` can only downgrade to `sample`. A replant cannot erase accumulated `fieldHistory` pathogen pressure, and the surviving stand keeps its reduced `cumulativeQuality`.

**MISSING — paid corrective spray or salvage specifically for sunflower head rot/bird damage:** because no in-season disease or bird-loss mutation exists (F-SF-01, F-SF-02), there is no recovery action that reverses a quantified head/bird loss; generic spray and wildlife control tools remain advisory to that consequence.

Verdict: Partially functional. Evidence class: source-verified.
