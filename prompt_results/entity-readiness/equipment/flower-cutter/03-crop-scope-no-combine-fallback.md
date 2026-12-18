# Stage 3 — Crop scope and the no-combine-fallback rule

**Stage verdict: Partially functional** (the real flower cut is scope-gated and has no combine/mower fallback; the separately advertised `cut_flowers` work-order operation has no crop-scope gate — FC-H1).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `WORK_ORDER_OPERATIONS` admits a flower-cut operation | source-verified | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` includes `cut_flowers` (line 94) |
| `SPECIALTY_FOR_OPERATION` maps it to a qualifying crew role | source-verified | `scheduler/index.ts#SPECIALTY_FOR_OPERATION` has `cut_flowers: 'flower_cutter'` (line 265); `workforce.ts#WORKER_SPECIALTIES` defines `flower_cutter` (line 44) |
| `checkMachineConfigure` enforces power/capability/mount at binding | source-verified | `engine/machinery.ts#checkMachineConfigure` (849): power check (913–927), capability check (928–939), combine-header mount check (943–954) |
| `headerCoversCrop` is the pure scope predicate | source-verified | `machinery.ts#headerCoversCrop` (984) = `cropScope.includes(cropId)` |
| Grain combine / corn header refused for a flower cut | source-verified | `application-constraints.ts#flowerHarvestHeaderAllowed` (1472) requires explicit flower scope; `scheduler/machine-capability.ts#machineCapabilityVerdict` (863–900) refuses a header that fails it and requires a bound `flower_cutter` (`harvest` capability + crop_scope contains crop) |
| Out-of-scope crop refused at activation | source-verified | `machineCapabilityVerdict` `CROP_SCOPE_MISMATCH` branch (520–560) for mow/rake/terminate/harvest; `plant` scope check (803–828) |
| `cut_flowers` operation has no crop-scope gate | source-verified | cropScopedOperation set at machine-capability.ts:522–526 excludes `cut_flowers`; no engine handler for the operation (only catalog/scheduler enumerations) |

## Complete trace

- **Public tool/action and exact schema.** `configure_machine` (`tools/registry/machinery-configure.ts`) validates header crop scope through `headerCoversCrop` (line 330) and calls `checkMachineConfigure` (line 348); `activate_work_order` (`tools/registry-work-order-activation.ts#activateOperationWorkOrder`) calls both `machineCapabilityVerdict` (924) and `checkMachineConfigure` (1462).
- **Registration and availability predicate.** Both tools are provider-admitted, phase M/A/E; `activate_work_order` is registered by `tools/registry/scheduler.ts#schedulerToolEntries`. No combine or generic-mower tool is registered for a flower cut: `harvest_field` (`fieldWorkToolEntries`) is the only booking verb and it derives a `harvest_crop` effect.
- **Handler → engine mutation.** `checkMachineConfigure` returns `ConfigureCheck` with switch time/km and refusal codes; `machineCapabilityVerdict` returns `MachineCapabilityVerdict` with `IMPLEMENT_INCOMPATIBLE` / `CROP_SCOPE_MISMATCH` and `enablingTool: configure_machine` / `buy_machine`. Neither mints a lot or posts cash.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` re-derives `machineCapabilityVerdict` at dispatch (1044, 1221, 1749) so a resume cannot smuggle an incompatible implement past the activation-time verdict.
- **Persisted state and invariants.** Activation stamps `machineId`, `configuredAttachmentId`, `configuredHeaderId` on the work order; a refused activation leaves the order `proposed`/`queued` unchanged; `assertStateInvariants` runs post-invoke.
- **Observation/alert.** `capacityTruthView` publishes a `crop-scope` governing constraint (`scheduler/capacity.ts#governingConstraintForWorkOrder`), so an agent sees why a bound implement cannot cover the crop; refusals are specific and non-destructive.
- **Ledger/NAV settlement.** No settlement on refusal; the successful cut settles in stage 11.
- **Exact source symbols.** `machinery.ts#checkMachineConfigure`, `#headerCoversCrop`; `application-constraints.ts#flowerHarvestHeaderAllowed`, `#headerCompatibilityForCrop`; `scheduler/machine-capability.ts#machineCapabilityVerdict`; `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation`; `workforce.ts#WORKER_SPECIALTIES`.

## No-combine-fallback conclusion

No combine, corn-header or generic-mower fallback that silently completes a stem cut was found. `machineCapabilityVerdict` refuses a non-flower-scoped header even under an acknowledged mismatch override (line 863–881) and requires the bound implement itself to carry `harvest` capability and the crop in `crop_scope` (882–899). This is **not** a Critical finding. The prompt's suggested fix location `checkMachineConfigure` is only a partial fit: that helper checks capability/power/mount, while crop scope is enforced by the shared activation verdict; any hardening should touch both, but only the `cut_flowers` gap is open.

## Finding in this stage

- **FC-H1** (High): `cut_flowers` is advertised and specialty-mapped but has no crop-scope gate and no settlement (see stage 11 and [findings-and-fixes.md](findings-and-fixes.md)).

Back to the [pack index](README.md).
