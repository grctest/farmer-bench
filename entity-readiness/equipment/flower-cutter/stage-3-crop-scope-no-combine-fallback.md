# Stage 3 — Crop scope and the no-combine-fallback rule

Verdict: **Not functional**. There is no exact `[cut_flowers, sunflower_flowers]` scope to enforce, no flower-cut work-order operation, no qualification mapping and no activation-time refusal of a combine, corn header or generic mower for a stem cut.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No `cut_flowers` value in `CROP_IDS`, `EQUIPMENT_OPERATIONS` or `WORK_ORDER_OPERATIONS` |
| Reachable | Fail | No work-order operation for the scheduler to create or activate |
| Executed | Fail | `checkMachineConfigure`/`headerCoversCrop` have no flower branch; no refusal code exists |
| Effective | Fail | No cut is booked; no scope is consumed by settlement |
| Observable and recoverable | Fail | No `CROP_SCOPE_MISMATCH`/`IMPLEMENT_INCOMPATIBLE` for a flower cut is disclosed |
| Settled and durable | Fail | No cut effect to persist |
| Repeatable and economical | Fail | Guard paths cannot be forced because the operation does not exist |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Crop ids exclude flowers | `src/farmbench/catalog/schemas.ts#CROP_IDS:43` | `cut_flowers`/`sunflower_flowers` absent; `sunflower` (oilseed) present | source-verified |
| Equipment operations exclude a cut | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS:8` | No `cut_flowers` or `cut_stems` literal | source-verified |
| Work-order operations exclude a cut | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16` | Grain/forage/storage operations only | source-verified |
| Specialty mapping excludes a cut | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234` | Maps `mow_forage`/`bale_forage` to `machine_operator`; no flower operation key | source-verified |
| Configure gate is grain/option-oriented | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701` | Validates factory options and machine configuration; no flower-cut branch | source-verified |
| Header coverage is grain-oriented | `src/farmbench/engine/machinery.ts#headerCoversCrop:797` | Grain/corn header crop coverage; no stem-cut scope check | source-verified |
| Capability gate binds catalog kinds | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict:95` | Refuses incompatible implements for known operations; cannot refuse a combine for an operation that does not exist | source-verified |
| Work-order activation keeps proposals | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:2066` | Queues unbindable orders with `activate_work_order`; no flower code path | source-verified |
| Design intent warns of scope fidelity | `lat.md/machinery-labor.md:11`, `lat.md/scheduler.md:11` | Crops/operations documented, no flower scope | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Intended `create_operation_work_order` with `operation:'cut_flowers'` would be exposed by the work-order tools; the value is not in `WORK_ORDER_OPERATIONS:16`, so `validateToolArgs:39` cannot admit it.
2. **Registration / availability.** `TOOL_REGISTRY:578` and `providerVisibleTools:736` publish generic work-order tools; `availableToolsForState:714` has no flower prerequisite to check.
3. **Handler.** `createOperationWorkOrder` (`registry-work-orders.ts:290`) builds a work order from an admitted operation; the flower operation is rejected or never constructed. `machineCapabilityVerdict:95` is the live binding gate for known operations.
4. **Engine mutation.** `checkMachineConfigure:701` and `headerCoversCrop:797` would need to refuse `combine`/`corn_header`/generic `mower` for a stem cut; neither has a flower branch, so no such refusal code is emitted.
5. **Scheduler / Night caller.** `runScheduler` (`scheduler/index.ts`) and `operatorQualifiedForOperation:270` bind operators to known operations; a flower operation cannot be scheduled.
6. **Persisted state + invariants.** `assertStateInvariants:102` couples `operation` to `effectData.kind`; no flower kind exists to couple.
7. **Observation / alert.** `buildObservation:2280` surfaces work-order alerts with enabling tools; no flower work order can be observed.
8. **Ledger / NAV settlement.** No cut order completes, so `postLedgerEntry:141` books no cut expense or revenue.
9. **Exact symbols / evidence class.** All source rows are **source-verified**; design-doc rows are **committed-artifact**. No runtime probe was run.

## Findings

FCUT-02, FCUT-03 and FCUT-04 (all Critical) apply. The fix must add the operation to both enums, map a qualified crew specialty, and extend `checkMachineConfigure`/`headerCoversCrop` with an explicit flower-scope refusal. See `findings-and-fixes.md`.
