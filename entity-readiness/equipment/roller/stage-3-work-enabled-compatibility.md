# Stage 3 — Work enabled and compatibility

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

`roll` is a real work-order operation; operator qualification and crew-hours bind or queue, and 0.5 h attach / 8 kph travel are computed by `checkMachineConfigure`. However, activation does not require the roller to be attached, the power-unit check is skipped when no implement is named, and the scheduler's capability gate is fleet-wide — a tractor can execute a roll pass without the roller. Laid-up and grounded rollers are also not re-gated on active orders.

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| `roll` admitted as work-order operation | source-verified | `src/farmbench/engine/scheduler/work-orders.ts:16-39`; `src/farmbench/tools/registry-work-orders.ts:197` | Exposed |
| Attach 0.5 h / travel 8 kph accrue | source-verified | `src/farmbench/engine/machinery.ts:430-436,510-523` | Effective |
| 75 hp / capability rejection exists in helper | source-verified | `machinery.ts:463-509` | Effective |
| Activation treats attachment as optional → hp/capability checks skipped | source-verified | `src/farmbench/tools/registry-work-order-activation.ts:764-776,852-869` | Reachable (R-03) |
| Fleet-wide capability gate lets any machine roll | source-verified | `src/farmbench/engine/scheduler/machine-capability.ts:107-118` | Executed (R-03) |
| Operator qualification / crew-hours bind or queue | source-verified | `src/farmbench/engine/scheduler/index.ts:204-307,460-466,475-547` | Reachable |
| 6.1 m width sets capacity via `implementWidthM` (default 6 m when not supplied) | source-verified | `src/farmbench/tools/registry-work-orders.ts:316-326` | Effective |
| Grounded (<40) not gated on active orders | source-verified | `machinery.ts:400-403`; `src/farmbench/engine/scheduler/index.ts:567-586` | Executed (R-06) |
| Laid-up roller not gated anywhere in dispatch | source-verified | `machine-capability.ts:68-104`; `scheduler/index.ts:567-586,698-710` | Executed (R-05) |
| Bound machine cannot be sold/auctioned | source-verified | `machinery.ts:541-547`; `src/farmbench/tools/registry/machinery-auction.ts:51-53` | Settled |

## Full trace

- **Public tool / action + exact schema:** `start_work_order` (`operation: 'roll'`, `fieldId`, `acres`, `machineId`, `operatorId`, `attachmentId`, `trafficOverride`; generated schema), `activate_work_order` (action `activate`, phase `M/A/E`), `configure_machine` (`machinery-configure.ts:22`), `get_action_capacity`. Aliases `field_id`, `machine_id`, `operator_id`, `implement_id`, `attachment_id` normalized via `registry-types.ts:206-269`.
- **Registration / availability predicate:** `schedulerToolEntries` `src/farmbench/tools/registry/scheduler.ts:269-287`; `configureMachineToolEntry` `machinery.ts:679`; no `available:` predicate; phase `M/A/E`.
- **Handler:** `createOperationWorkOrder` `registry-work-orders.ts:184`; `activateOperationWorkOrder` `registry-work-order-activation.ts`; `resolveMachineBinding` `registry-work-order-activation.ts:753`; `checkMachineConfigure` `machinery.ts:463`.
- **Engine mutation:** `createWorkOrder` `scheduler/work-orders.ts:378`; binding stamps attach/header/switch km on the order (`registry-work-orders.ts:375-403`); `runScheduler` advances and posts costs (`scheduler/index.ts:1317,1566-1585`).
- **Scheduler / Night caller:** `createSchedulerSystem` `scheduler/index.ts:1317`; queued orders auto-dispatch via `machineCapabilityVerdict` `scheduler/index.ts:698-710`; Night carry-over `applyResumeDecisionPlan` `scheduler/index.ts:1262`.
- **Persisted state + invariants:** `boundMachineIds` / `boundOperatorIds` hold resources; `invariants.ts:462` enforces machine/operator coupling on orders; machine ID uniqueness `invariants.ts:795`.
- **Observation / alert:** proposed orders surface as `work_order` alerts naming `activate_work_order` (`lat.md/tools.md`), paused breakdown/refuel orders name recovery tools (`machinery-system.ts:262-290`).
- **Ledger / NAV settlement:** `postWorkOrderCosts` posts fuel + wear (`scheduler/index.ts:1212-1254`); no roller-specific cash effect at activation.
- **Exact source symbols:** `WORK_ORDER_OPERATIONS` `work-orders.ts:16`; `createOperationWorkOrder` `registry-work-orders.ts:184`; `resolveMachineBinding` `registry-work-order-activation.ts:753`; `machineCapabilityVerdict` `machine-capability.ts:68`; `operatorQualifiedForOperation` `scheduler/index.ts:239`; `ATTACH_SWITCH_HOURS` `machinery.ts:431`; `SWITCH_TRAVEL_KMH` `machinery.ts:436`.

## Result

Work-order plumbing is live and operator/capacity gates work, but the machine-to-operation binding is too weak to guarantee that a roll pass actually uses the roller (R-03 High), and laid-up/grounded states are not enforced on active work (R-05, R-06 Medium).
