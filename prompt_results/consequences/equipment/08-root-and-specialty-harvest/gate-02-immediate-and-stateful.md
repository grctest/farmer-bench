# Gate 2 - Immediate and stateful

First effect changes persisted implement/order/field/lot/cooler/safety/liability
state.

## Observed first mutations

| Trigger | First persisted mutation | Evidence |
|---|---|---|
| Wrong-scope bind | order stays `proposed`/`queued`, refusal verdict with code | `machineCapabilityVerdict` (`machine-capability.ts`); `maybeActivateCropWorkOrder` annotates `workOrderStatus` + `enablingTool` |
| Potato harvest | new inventory lot `L-<order.id>` with grade, bruise, value, storage quality; harvest summary row | `harvestToInventory` (`harvest.ts:811`), `upsertHarvestSummary` |
| Stone strike | `repairs`/`cash` ledger posting + machine condition reduced via `withRecomputedResale` | `crop-completion-harvest.ts:268-322` |
| Flower harvest | lot `FL-<order.id>` (whole field) or `-cutN` (zoned) with flower snapshot; cut counter incremented |
| Flower harvest, no cooler | order re-queued with `pausedReason: COOLING_REQUIRED`, notice, stand intact | `crop-completion.ts:1442-1475` |
| Root storage | lot `storageStructureId`, `clampCondition`, `clampHoldDays`, ventilation, caller cellar readings | `store_root_crop` (`storage.ts:3030-3050`) |
| Frost night | root lot quantity/value regraded, `storageLossPct` raised, `ROOT_FROST_EXPOSURE` notice | `applyRootFrostExposure` (`crop-quality.ts:480-534`) |
| Clamp protection | `clampCondition: 'protected'`, storability +0.1 (cap 0.95), one 1,200c posting | `protectClampPaid` (`storage.ts:279-370`) |

## Stateful verdict

Every trigger examined writes persisted state (order, field, lot, ledger or
notice), not a transient message. The one exemption is the free clamp
protection: `store_root_crop` writes `protected` without any cost or physical
basis, so the persisted protection flag is caller-declared (F1). The clamp-hold
window is persisted but never consumed (F2).
