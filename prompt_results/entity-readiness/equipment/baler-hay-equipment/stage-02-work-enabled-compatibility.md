# Stage 2 — Work enabled and compatibility

**Question:** Does a bale work order bind the baler, a ≥75 hp tractor and an operator, enforce the horsepower floor and expose both bale operations, charging 0.5 h attach?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial — no windrow/moisture pre-gate at order creation | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `bale_straw` / `bale_forage` are real work-order operations | `src/farmbench/engine/scheduler/work-orders.ts:83`, `:92`; `src/farmbench/engine/scheduler/index.ts:254`, `:257` | source-verified | Pass |
| Generic bale order via `start_work_order`; forage bale via `manage_forage` | `src/farmbench/tools/registry/scheduler.ts:341`; `src/farmbench/tools/registry-work-order-forage.ts:31` | source-verified | Pass |
| `bale_forage` requires a `forage_field` plan | `src/farmbench/tools/registry-work-orders.ts:732` | source-verified | Pass |
| `bale_straw` requires ≥300 kg/ha residue | `src/farmbench/tools/registry-work-orders.ts:762`, `MIN_BALE_RESIDUE_KG_HA` `src/farmbench/engine/crop-operations.ts:128` | source-verified | Pass |
| 75 hp floor enforced with specific rejection | `src/farmbench/engine/machinery.ts:832` `checkMachineConfigure` (`IMPLEMENT_INCOMPATIBLE`, "implement needs N hp") | source-verified | Pass |
| Capability gate rejects a power unit without the operation | `checkMachineConfigure` operation/capabilities branch | source-verified | Pass |
| Attach/switch 0.5 h charged as pending hours | `ATTACH_SWITCH_HOURS` `src/farmbench/engine/machinery.ts:761`; `src/farmbench/tools/registry-work-order-activation.ts:1130` | source-verified | Pass |
| Grounded / laid-up / busy attachment cannot be bound | `registry-work-order-activation.ts:1044`, `:1340`, `:1354` | source-verified | Pass |

## Trace

`start_work_order`/`manage_forage schedule` → `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:386`) → validates residue/forage plan → order persisted `proposed` → `activate_work_order` → `activateOperationWorkOrder` (`registry-work-order-activation.ts`) resolves power unit (`machineId`), implement (`configuredAttachmentId`), operator → `checkMachineConfigure` hp/capability gate → `reserveWorkOrder`/`activateWorkOrder` → `switchHoursPending` → scheduler advances via `advanceWorkOrder` → completion `applyFieldOperationCompletion` (`src/farmbench/engine/scheduler/index.ts:2421`).

## Specifics and gaps

- The baler is tractor-mounted (`mount: tractor`, `fuel_capacity_l: null`); it is never the power unit. `order.machineId` is the tractor and the baler is `configuredAttachmentId`/`attachmentId`.
- The 1.5 m baler cannot work unattached: without a bound implement the capability verdict has no `bale_*` capability and activation fails `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE`.
- **Gap:** there is no windrow/moisture precondition at order creation for `bale_forage`; the wet check happens at settlement (see Stage 4/9).
