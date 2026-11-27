# Stage 3 — Work enabled, crop scope and compatibility

Verdict: **Partially functional**. `mow_forage`/`rake_forage` work orders bind the cutter, validate power/capability, gate grounding and delivery, and consume an operator slot. The advertised `harvest` operation cannot bind on the cutter's own alfalfa/cover_mix scope, out-of-scope crop checks are conditional on a supplied `headerId`, failed activation is queued instead of refused, and a laid-up cutter is not excluded from binding (FC-02, FC-04, FC-10).

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `manage_forage` (field_work), `terminate_crop` (field_work), `harvest_field` (field_work), `activate_work_order`, `configure_machine` all registered |
| Reachable | Pass | `manage_forage schedule` validates `operation` and crop id; activation binds machine+operator or queues with `activate_work_order` |
| Executed | Partial | `machineCapabilityVerdict` gates power/grounding/delivery; crop-scope check only fires for `harvest_crop` with a `headerId` or fallback catalog implement |
| Effective | Partial | Mow/rake settle to the forage seam; harvest on alfalfa/cover_mix has no capable header/specialist in the catalog |
| Observable + recoverable | Partial | Failed activation returns `QUEUED` with `queuedReason`, not a hard `CROP_SCOPE_MISMATCH` |
| Settled + durable | Pass | `boundMachineIds` uniqueness invariant; double-booking refused at activation and sale/auction |
| Repeatable + economical | Partial | Queued stranded orders auto-cancel after the carry-over window; no explicit refusal path |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Power/capability config gate | `machinery.ts:463-524` (`checkMachineConfigure`) | `IMPLEMENT_INCOMPATIBLE` if tractor hp < 75 or capability absent; switchHours 0.5 attach + 1 header; switchKm = hours × 8 | source-verified |
| Crop scope helper | `machinery.ts:527-532` (`headerCoversCrop`) | `cropScope.includes(cropId)`; used only for headers at activation | source-verified |
| Shared capability verdict | `scheduler/machine-capability.ts:68-219` | rejects `MACHINE_OUT_OF_SERVICE` (condition≤0/outOfService/grounded), `MACHINE_NOT_DELIVERED`, `NO_CAPABLE_EQUIPMENT`, header mismatch | source-verified |
| Harvest header requirement | `machine-capability.ts:51-59,142-217` | `harvestImplementCoversCrop` requires `kind==='header'\|'specialist'` and matching crop_scope; no alfalfa/cover_mix header in catalog | source-verified |
| Conditional header crop check | `registry-work-order-activation.ts:803-849` | `headerCoversCrop` only when a `headerId` argument exists and `effectData.kind==='harvest_crop'` | source-verified |
| Failed activation queues | `registry-work-orders.ts:1517-1532` (`maybeActivateCropWorkOrder`) | implements/label failures become `QUEUED` with `queuedReason` rather than rejection | source-verified |
| Cutter ops reachable as orders | `registry-work-order-forage.ts:26-67`; `work-orders.ts:16-39` | `mow_forage,rake_forage,bale_forage` via `manage_forage`; `terminate_cover` via `terminate_crop` (`field-work.ts:334-344`); `harvest` via `harvest_field` | source-verified |
| Operator/slot gating | `scheduler/index.ts:711-839` | qualified operator required, fatigue/slip shave hours, preemption; `machineWorkRateFactor(condition)` at `:600` | source-verified |
| Attach/travel accrual | `machinery.ts:430-524`, `registry-work-order-activation.ts:870-883` | `switchKm` returned and `configuredHeaderId` stamped; no separate persisted travel-hour ledger for standard runs | source-verified |
| Double booking | `work-orders.ts:1317` (`boundMachineIds`), `invariants.ts:842`, `registry-work-order-activation.ts:591-598` | unique bound-machine invariant; activation refuses a machine already bound or beyond slots | source-verified |
| Laid-up cutter not gated | `machine-capability.ts:74-105` | no `laidUp` check; `laidUp` only in observe/machinery-system/tool (`machinery-system.ts:1036`) | source-verified |

## Full trace

1. **Public tool/action + schema.** `manage_forage({action:'schedule', operation:'mow_forage'|'rake_forage'|'bale_forage', cropId, storageId, fieldId, ...})` (`registry-work-order-forage.ts:29-67`); crop defaults to `alfalfa` and is validated by `isForageCropId` (`forage.ts:42-44`); `terminate_crop({fieldId, machine_id, operator})` (`field-work.ts:334-344`); `activate_work_order({id, machine_id, operator})`; `configure_machine`.
2. **Registration/availability.** `field_work` entries appear in `TOOL_REGISTRY` once; `manage_forage` phase `M/A/E`; `activate_work_order` is published as the enabling tool when a proposal cannot bind (`registry-work-orders.ts:1474-1483`).
3. **Handler.** `createOperationWorkOrder` (`registry-work-orders.ts:184-420`) validates field, operation, residue, capacity, zones and builds a proposal; `maybeActivateCropWorkOrder` (`:1453-1533`) binds or queues; `activateOperationWorkOrder` (`registry-work-order-activation.ts`) runs `machineCapabilityVerdict` and `checkMachineConfigure` (`:852-869`).
4. **Engine mutation.** Work order persisted with `operation`, `fieldId`, `acres`, `effectData`, `configuredHeaderId`/`configuredAttachmentId`; activation stamps machine/operator and status `reserved`/`queued`/`active`.
5. **Scheduler/Night caller.** `createSchedulerSystem.run` (`scheduler/index.ts:540-839`) gates trafficability, bounds crew/machine slots, applies `machineWorkRateFactor`, and posts fuel/wear; Night breakdown/repair passes in `machinery-system.ts:150-309`.
6. **Persisted state + invariants.** `boundMachineIds` uniqueness (`invariants.ts:842`), coverage invariants (`work-orders.ts#assertCoverageInvariants`), `machineGrounded`/delivery predicate at bind time.
7. **Observation/alert.** `buildObservation` surfaces proposed orders as `work_order` alerts naming `activate_work_order` (`tools.md` design, `observe.ts`); `get_machinery_status` reports `grounded`, `delivered`, `hoursUntilService`, `attachmentId/headerId`.
8. **Ledger/NAV settlement.** Scheduler posts fuel through `workOrderFuelBurnL`/`fuelConsumptionPosting` (`machinery-system.ts:432-455`, `machinery.ts:770-808`); wear changes resale and NAV (stage 7/11).
9. **Evidence class.** All **source-verified**; no dispatcher probe.

## Findings

- **FC-02 (High):** `harvest` on alfalfa/cover_mix cannot bind the cutter because the catalog has no header/specialist covering those crops; the failed order is queued and never runs.
- **FC-04 (High):** laid-up cutter can still be bound; no un-lay transition.
- **FC-10 (Medium):** out-of-scope crop checks are conditional on a supplied `headerId` and `harvest_crop` effect; mow/rake/terminate orders have no direct bound-implement crop_scope check, and `terminate_crop` has no catalog context (`field-work.ts:343`).
- Attach/travel time is computed and returned but not persisted as a separate hour ledger in `standard`; flagged as source drift, not a blocker.
