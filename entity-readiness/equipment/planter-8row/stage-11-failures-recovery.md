# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Most rejections are specific and non-destructive, with enabling tools, and paused orders recover via `repair_machine`/`activate_work_order`. Underpowered tractor is the weak case: it is queued with `queuedReason` rather than rejected at `plant_field` binding, and the scheduler gate never checks power. All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection/guard (`file:line`) | Non-destructive? | Evidence class |
|---|---|---|---|
| Underpowered tractor | `checkMachineConfigure` `IMPLEMENT_INCOMPATIBLE` at `engine/machinery.ts:483-497`; only reached when `attachmentId` is named (`tools/registry-work-order-activation.ts:776-794`, `852-869`); otherwise `maybeActivateCropWorkOrder` queues (`tools/registry-work-orders.ts:1517-1529`); scheduler gate omits power (`machine-capability.ts:68-219`) | Partially (F-03) | source-verified |
| Untrafficable field | `FIELD_NOT_TRAFFICABLE` at `tools/registry-work-order-planting.ts:532-534`; override flag priced in machinery tick | Yes | source-verified |
| Frozen field / frost | `FROST_RISK` with `requiresOverride` at `registry-work-order-planting.ts:980-1003`; gelling/wear notices at `machinery-system.ts:867-917` | Yes | source-verified |
| Empty seed supply | `requireSeedInventoryForPlantOrder` gate at `registry-work-order-planting.ts:1046-1058`; no stand before activation | Yes | source-verified |
| Overdue calibration | `PLANTER_UNCALIBRATED` notice at `machinery-system.ts:690-701`; enabling tool `calibrate_equipment` (status tool exposes `calibrationDays`) | Yes, but no stand consequence (F-01) | source-verified |
| Grounded / broken planter | `machineGrounded` `condition<40` (`machinery.ts:401-403`); `MACHINE_OUT_OF_SERVICE` at `machine-capability.ts:74-91`; breakdown pause at `machinery-system.ts:262-275` | Yes | source-verified |
| Failed cold start | `coldStartFailureRisk` 0.25 (`machinery.ts:997-1004`), gelling notice, `refuel` with `winterDiesel` as recovery; planter exempt (F-07) | Yes | source-verified |
| Rejected repair | `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `NO_OPERATOR` at `tools/registry/machinery-repair.ts:42-71`,`97-130`,`197-199` | Yes | source-verified |
| Failed auction | `not_sold` + `NEEDS_RELIST` at `tools/registry/machinery-auction.ts:138-147`, `199-222`; relist fee disclosed | Yes | source-verified |
| Agent-facing next step | `buildObservation` publishes proposed orders naming `activate_work_order`, paused breakdown naming `repair_machine` + `activate_work_order` (`lat.md/tools.md:23-24`); `noticeEnablingTool` validation at `engine/enabling-tool-integrity.ts` | Yes | source-verified |

## End-to-end trace

1. **Public tool / action + exact schema.** `plant_field`, `activate_work_order` (`tools/registry/scheduler.ts:291`), `repair_machine`, `refuel`, `calibrate_equipment`, `relist_machine_auction`. Schemas at `tools/registry.ts:258-313`, `398-427`.
2. **Registration / availability predicate.** Each entry present once; dispatcher prerequisite/phase checks at `runner/dispatcher.ts:937`, `1073-1089`, `1169-1179`.
3. **Handler.** Each guard returns the unmodified `state` with a specific code before any mutation (see matrix).
4. **Engine mutation.** Only success paths mutate; queued orders wait for scheduler binding (`work-orders.ts:445-457`).
5. **Scheduler / Night caller.** `runScheduler` resumes queued orders when capacity frees (`lat.md/scheduler.md:67`); `completeReadyRepairs` returns machines to service at Night.
6. **Persisted state + invariants.** Rejections do not write stands or cash; `assertStateInvariants` rejects an active order without machine/operator (`invariants.ts:462-465`).
7. **Observation / alert.** Notice codes and enabling tools listed above.
8. **Ledger / NAV settlement.** No posting on rejection; retries rebind resources without double-charge because cash posts only on bound orders (`registry-work-order-planting.ts:1062-1082`).
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All recovery tools registered once. |
| Reachable | Pass | Enabling tools disclosed in rejections/alerts. |
| Executed | Pass | Guards run before handlers mutate. |
| Effective | **Partial** | Underpowered binding is queued and power-unchecked at scheduler (F-03). |
| Observable + recoverable | Pass | Specific codes, non-destructive state, activation/repair paths. |
| Settled + durable | Pass | No cash/stand on rejection; invariant guard. |
| Repeatable + economical | Pass (technical) | Retry rebinds without double-posting; not runtime-replayed. |

**Stage finding links:** F-03 (High), F-01 (Critical, overdue plant), F-07 (Medium, cold start), F-08 (Medium, rejected yard repair).
