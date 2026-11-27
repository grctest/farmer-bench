# Stage 9 — Owner duties and interactions with crops, herds, machines, stakeholders

Verdict: **Fully functional** for source-verified reachability. Owner string id binds real crop work orders, hazardous chores record real exposure, machine operations are gated by the same qualification predicate, and stakeholder/delegation tools reach the same engines. No runtime probe was performed.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `start_work_order`/`activate_work_order` (requires `workOrderId`, `machineId`, `operatorId`), `manage_livestock`, `bin_entry`, `delegate_work_order`, `sell_spot`/`settle_elevator` via market groups. | `tools/registry/scheduler.ts:270-278`; `tools/registry-work-order-activation.ts`; `tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | Crop work-order tools available in M/A/E; `delegate_work_order` gated on employed hand; `get_action_capacity` always readable. | `tools/registry.ts:498-517`; `tools/registry/delegation.ts:250-252` | source-verified |
| Handler | Activation validates owner availability/fatigue and binds; dispatcher records owner exposure for hazardous tools after `OK`. | `tools/registry-work-order-activation.ts:150-304`; `runner/dispatcher.ts:1439-1448` | source-verified |
| Engine mutation | Scheduler advances orders into crop stands/inventory (`applyCropWorkOrderCompletion`); livestock tools mutate herd state directly; exposure seam updated with PPE-derived guard flag. | `engine/crop-completion.ts`; `runner/dispatcher.ts:165-193`; `engine/owner-exposure.ts:53-76` | source-verified |
| Scheduler/Night caller | `runScheduler` in canonical tick order; `runNightDomainPasses` runs herd work, processing, forage, water, etc. on owner-only farms. | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `engine/labor-system.ts:582-614`, `:649-673` | source-verified |
| Persisted state + invariants | Orders, workQuality, exposure and injury seams validated by invariant hub; catalog references detached at commit. | `engine/state/invariants.ts:89-104`; `engine/facade.ts:318-324` | source-verified |
| Observation / alert | `buildObservation` publishes work orders, `pendingInputs`, opportunities with `tool`/`requires`, and owner recovery alternatives when injured. | `engine/observe.ts`; `engine/observe-alerts.ts:1027-1035` | source-verified |
| Ledger / NAV settlement | Field work posts fuel/wear/seed through ledger; sales post cash through state-derived prices; owner labour adds no wage. | `engine/scheduler/index.ts`; `engine/labor-system.ts:708-886` | source-verified |

## Owner-blocked day usefulness

When the owner is injured, `operatorQualifiedForOperation` rejects `W-owner`, `activate_work_order` returns `OPERATOR_EXHAUSTED` with `reason: owner_unavailable`, the scheduler pauses bound orders with `PAUSED_OWNER_INJURY`, and `ownerRecoveryGuidance` publishes alternatives (`rest_until_fit`, `end_day`, or `assign_task`/`delegate_work_order` when a crew exists) into observation and alerts. That is an actionable state, not a dead end. However, the healthy opening farm has no owner block in `buildObservation` (stage 11 / FO-05).

## Gate assessment

Exposed, reachable, executed, effective, observable, settled all pass in source. Repeatability not probed. No finding raised.
