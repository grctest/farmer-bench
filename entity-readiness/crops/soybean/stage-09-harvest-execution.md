# Stage 9 — Harvest execution and quality grading

Header/_machine settings, concave/fan/speed windows, cracked-seed dockage, rock ingestion, integer lots, grade/moisture persistence and rejection rollback are wired.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `checkMachineConfigure`, `headerCoversCrop` gate harvest order | source-verified | PASS | `machinery.ts:463,527`; `registry-work-order-activation.ts:837-852`; `machinery-configure.ts:125-143` |
| `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome` wired | source-verified | PASS | `crop-completion.ts:995-1003`; `harvest.ts:189,280,343`; `machinery-system.ts:298,736,789` |
| `COMBINE_SETTING_WINDOWS` bounded concave/fan/speed | source-verified | PASS | `machinery.ts#COMBINE_SETTING_WINDOWS:1033-1083` |
| Integer bushels, 60 lb/bu test weight, 18% severe gate, grade/dockage on lot | source-verified | PASS | `grain-handling.json:37,45`; `crop-quality.ts#grainTestWeightBand:864-883`; `harvest.ts#harvestToInventory`; invariant integer sweep |
| Lot bounded by 70 bu/ac ceiling | source-verified | PASS | `soybean.json:59-62`; `yieldPotentialPerAcre` from crop ceiling → `biologicalYield` |
| Nutrient export reconciled incl. N-credit ledger entry | source-verified | PARTIAL | export capped `crop-completion.ts:873-879`; **no soybean N-credit ledger entry** (SB-01) |
| Rejected work rolls back rather than minting a lot | source-verified | PASS | `invokeBatch` transactional rollback (`tools.md:17`); pre-maturity/config throws before lot creation |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` (field_work, phase-mapped) requires `field_id|fieldId` (`registry.ts:277`); `activate_work_order` binds machine/operator; `configure_machine` passes settings; `haul_load`/`schedule_delivery` logistics. Closed schemas with aliases (`registry.ts:242-375`).
- **Registration/availability predicate.** Work-order variants in `registry-work-order-harvest.ts`; `TOOL_REGISTRY` duplicate guard (`registry.ts:432-441`); `maybeActivateCropWorkOrder` keeps unbindable orders `proposed` with `enablingTool` (`tool-domains.md:29`).
- **Handler.** `applyHarvestCompletion` (`crop-completion.ts:743-`) checks order/field/crop/maturity/price, computes yield and quality, checks PHI residue, disease and bee hazard, combine loss/rock outcome, then calls `harvestToInventory`.
- **Engine mutation.** Writes `InventoryLotState` (productId, quantity integer bu, grade, moisture, testWeight, valueCents), removes `field.cropStand`, settles nutrients and compaction/stone effects.
- **Scheduler/Night caller.** `runScheduler` binds a qualified operator and serviceable combine/header; header mismatch priced at order creation (`scheduler/machine-capability.ts:183`); Night carry-over resumes holds.
- **Persisted state + invariants.** Lot and field history written; `assertStateInvariants` validates lot ids/quantities, work-order terminal states, ledger cash (`invariants.ts:11`).
- **Observation/alert.** `get_field_status`/`buildObservation` show stand maturity and work-order status; rejected orders carry specific codes and `enablingTool`.
- **Ledger/NAV settlement.** Combined grain sale posts cash/crop-sales via `sellSpotLot`; lots counted in NAV; harvest costs/fuel/wear posted by scheduler.
- **Exact source symbols.** `harvest.ts#harvestToInventory#combineLossFromSettings#headerMismatchOutcome#rockIngestionOutcome:189,280,343`, `machinery.ts#checkMachineConfigure:463#headerCoversCrop:527#COMBINE_SETTING_WINDOWS:1033#crackedGrainDockPct:1083`, `crop-completion.ts#applyHarvestCompletion:743-1003`, `crop-quality.ts#grainTestWeightBand`.
- **Evidence class.** Source-verified; handling values committed-artifact; runtime not re-probed.

## Stage verdict

**Partially functional.** Harvest execution is fully wired; the nutrient-credit ledger line at harvest is the only gap.
