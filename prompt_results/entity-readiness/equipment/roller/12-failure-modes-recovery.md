# Stage 12 — Failure modes and recovery

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; rejection paths are traced statically, not executed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). Each guard is traced to a specific code with a disclosed enabling tool.

## Requirement
Force each guard (non-trafficable, missing tractor, unqualified operator, out-of-fuel, grounded, overdue service, mid-winter cold start, rejected sale); each rejection specific, non-destructive, with next enabling tool; no mint/duplicate/partial rollback/stranded queue; invariants hold across retry.

## Evidence matrix

| Guard | Verdict | Source symbol / code | Evidence |
|---|---|---|---|
| Non-trafficable / frozen | Pass | `machine-capability.ts` trafficability, `machinery-system.ts:626-637` `FROZEN_GROUND` | Order paused with `frozen_ground`, notice says run `get_field_status`; no wear charged on paused tick; `trafficOverride` must be explicit (×1.5 wear). |
| Missing tractor / power | Pass | `checkMachineConfigure` `IMPLEMENT_INCOMPATIBLE` ("implement needs 75 hp"), `machine-capability.ts:574-609` | Bare tractor or missing/underpowered unit refused with `enablingTool: 'configure_machine'`. |
| Unqualified operator | Pass | `scheduler/index.ts:323` skill < 0.5 → false; `machine-capability.ts` loader skill gate | Hand queues instead of dispatching; `FIELD_WORK_MIN_SKILL=0.5`; no partial order progress. |
| Out of fuel | Pass | `machinery-system.ts:511-516,588-599`, `observe-views.ts:4932` | Order paused `machine refuel — tank dry`; no wear/engine hours on the stall tick; enabling tool `refuel` then `activate_work_order`. |
| Grounded condition | Pass | `machine-capability.ts:185-197` `MACHINE_OUT_OF_SERVICE` / `grounded_until_serviced` / `repair_machine` | `machineGrounded` (<40) blocks binding; `MACHINE_GROUNDED` notice on active orders. |
| Overdue service | Pass | `machine-capability.ts:246-` `DUE_SERVICE`, `runScheduledMaintenance` | Binding refused; Night notices `SERVICE_DUE`; insufficient cash defers without partial posting. |
| Mid-winter cold start / lay-up | Pass | `lay_up_machine` codes, `machine-capability.ts:173-183` `MACHINE_LAID_UP`/`unlay_machine`, cold exposure cap | Laid-up machine cannot be hitched; explicit reversal path; cold-exposure charge bounded at 6 nights/year. |
| Rejected sale | Pass | `sell_machine` handler (`machinery.ts:1460+`), `machinery-auction.ts:159-267` failed reserve | Failed reserve → `not_sold` + one 7500 c fee, no asset removal; rejected private sale returns `state` unchanged; caller price labels echoed as ignored. |
| Money / duplicate / partial / stranded | Pass | `duplicateEquipmentAcquisition`, `applyEffects` all-or-nothing, ledger once keys, `activate_work_order` queue hints | Duplicate acquisition refused before write; cash only via ledger with once keys; no partial work-order rollback found; queued orders carry enabling tools. |
| Invariants across retry | Pass | `dispatcher.ts:1618-1620` `assertStateInvariants(nextState)` and `assertNoCatalogReferences`; `tick.ts#runTick` invariant hub | Post-invoke and post-tick invariants reject invalid state without committing it. |

## Complete trace
- **Public tool/action + schema:** the failing tool's schema is closed; refusal envelopes carry `code` and `data.enablingTool` (e.g. `sell_machine`, `repair_machine`, `configure_machine`, `borrow_operating_line`, `activate_work_order`, `get_field_status`, `unlay_machine`).
- **Registration / availability predicate:** `availableToolsForState` + `machineCapabilityVerdict` + weather/soil gates decide reachability; correct agent can satisfy each enabling tool.
- **Handler:** every guard returns the original `state` object on rejection (non-destructive); no ledger/parts/inventory write precedes a check.
- **Engine mutation:** only on success; failures leave state identity unchanged.
- **Scheduler/Night caller:** paused orders explicitly latched with reasons and resumed via activation/repair completion; Night notices published once.
- **Persisted state / invariants:** unchanged on failure; invariants asserted on post-invoke state and at ticks.
- **Observation / alert:** rejection codes + notices + `get_machinery_status`/`get_field_status` disclose the next enabling tool.
- **Ledger / NAV settlement:** no posting on rejected paths; once keys prevent replay settlement.
- **Exact source symbols:** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/machinery.ts#checkMachineConfigure`, `#machineGrounded`, `#machineServiceOverdue`; `engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineColdExposure`; `tools/registry/machinery.ts#duplicateEquipmentAcquisition`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `runner/dispatcher.ts` post-invoke invariants; `engine/tick.ts#runTick`.

## Resolved since prior audit
- **Second-purchase / duplicate asset:** resolved — `duplicateEquipmentAcquisition` guard verified in stage 2 and again here for failure paths.
- **Lay-up silent no-op:** resolved — explicit non-destructive codes verified in stage 9.

## Findings
None at this stage.

Back to the [pack index](README.md).
