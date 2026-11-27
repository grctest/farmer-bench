# Stage 12 — Failure modes and recovery

**Stage verdict:** **Partially functional**. Most guards are specific and non-destructive (lead/unknown equipment/cash/duplicate id, wrong implementing power/capability, no seed, cold seedbed, trafficability, Frost with override path, dry tank, breakdown, grounded, rejected quote/auction/sale, lien, in-use), and invariants are asserted every tick. The gaps are: no crop-scope guard for `plant` (PP4-02), caller-controlled frost forecast (PP4-11), no frozen-ground Night gate (PP4-13), free condition mint (PP4-06), seed consumed for queued orders (PP4-10), and no un-lay-up (PP4-07).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Guard forced | Exact code / enabling tool (file:line) | Evidence class | Result |
|---|---|---|---|
| 28-day lead not cleared | `MACHINE_NOT_DELIVERED` + `availableDay` (`machine-capability.ts:93-104`) | source-verified | PASS at activation; order-time rejection absent (PP4-09) |
| Wrong crop scope | no `plant` scope check (`machine-capability.ts:122-218`) | source-verified | **FAIL — PP4-02** |
| No seed inventory | `INSUFFICIENT_INVENTORY` + enabling tool (`input-market.ts:1254-1266`) | source-verified | PASS (queue-leak PP4-10) |
| Mud / frost / forced pass | wear multipliers (`machinery.ts:95-118`); `FROST_RISK` caller-controlled (PP4-11); no Night frost pause (PP4-13) | source-verified | PARTIAL |
| Unqualified operator | `NO_OPERATOR`/cert/fatigue/injury/skill (`registry-work-order-activation.ts:150-268`) | source-verified | PASS |
| Dry tank | `pauseWorkOrder(...,'machine refuel — tank dry')` + `refuel` alert (`machinery-system.ts:276-288`; `observe-alerts.ts:589`) | source-verified | PASS |
| Grounded machine | `machineGrounded` <40 (`machinery.ts:401-403`; `machine-capability.ts:81-92`) | source-verified | PASS |
| Overdue calibration | notice only (PP4-01); no stand consequence | source-verified | **FAIL — PP4-01** |
| Overdue service | `MAINTENANCE_DEFERRED` if cash short (`machinery-system.ts:1158-1177`); 500 km dead (PP4-12) | source-verified | PARTIAL |
| Cold start | `coldStartFailureRisk` + `refuel` winter grade (`machinery.ts:998-1009`; `observe-alerts.ts:927`) | source-verified | PASS (retry real) |
| Rejected quote / sale | `machinery-repair.ts:45-71,94-139,197-199`; `machinery.ts:526-547`; `machinery-auction.ts:158-173` | source-verified | PASS |
| Invariants across retry | `assertStateInvariants` per tick (`tick.ts:103`), at commits (`facade.ts:187,247,309`), cash=ledger (`invariants.ts:699-700`) | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema.** All failure paths are reachable from `buy_machine`, `lease_machine`, `plant_field`, `activate_work_order`, `refuel`, `repair_machine`, `sell_machine`, `list/settle/relist_machine_auction`, `lay_up_machine`, `calibrate_equipment` and `schedule_maintenance`; machinery generated schemas omit several of their arguments (PP4-04), so some guards cannot even be exercised by a schema-conformant provider.
- **Registration / availability predicate.** `availableToolsForState` (`tools/registry.ts:498-517`) applies phase/domain gating; rejections carry stable codes normalized by `canonicalToolCode` (`tools/tool-codes.ts`); domain rejections map to `rejected` (`lat.md/agent-readiness.md:23`).
- **Handler.** Handler-level rejections return the *unmodified* `state` object: `buy_machine` (`:321-424`), `lease_machine` (`:695-740`), `plant_field` (`registry-work-order-planting.ts:394-420,465-496,573-582,687-696,719-783,931-943,987-1002`), `repair_machine` (`machinery-repair.ts:45-199`), sales/auction (`machinery.ts:523-547`; `machinery-auction.ts:41-75,128-173,337-387`). `maybeActivateCropWorkOrder` downgrades an activation failure to `QUEUED` with `queuedReason` rather than losing the order (`registry-work-orders.ts:1517-1531`).
- **Engine mutation.** No cash/inventory mutation on rejection paths; `frostGated` planting sets `field.frostRiskFlag` only on the accepted branch (`registry-work-order-planting.ts:302-311`); breakdown/dry-tank pauses are stored on the work order with reason and day/year (`machinery-system.ts:268-288`).
- **Scheduler / Night caller.** Night machinery pass posts deferred-maintenance notices, completes ready repairs, delivers fuel, lays up and cold-soaks (`machinery-system.ts:154-314`); `runScheduler` resumes work orders per `autoResumeDecision` (`lat.md/scheduler.md:37-41`); a breakdown pause surfaces both `repair_machine` and `activate_work_order` (`lat.md/tools.md:24`).
- **Persisted state + invariants.** `assertStateInvariants` runs after every tick and at facade commits (`tick.ts:103`; `facade.ts:187,247,309`); it checks cash=ledger, unique machine ids, unique bound machines and non-negative integer money/quantities (`invariants.ts:699-700,795-903`). Rejections returning the original state cannot corrupt these. Known leaks: seed consumed for a queued order (PP4-10) and free condition mint (PP4-06) are state changes that pass invariants but are economically wrong.
- **Observation / alert.** `buildObservation` caps notices by severity, publishes `pendingInputs`, deadlines with a 60-day horizon and enabling tools (`lat.md/tools.md:19-24`); `MACHINE_BREAKDOWN` → `repair_machine`, `FUEL_RESERVE_LOW`/cold-start → `refuel`, lay-up → `lay_up_machine` (`observe-alerts.ts:589,927,937,1499`). No `PLANTER_UNCALIBRATED` enabling tool (PP4-01), no crop-scope mismatch alert (PP4-02).
- **Ledger / NAV settlement.** Rejected calls post nothing; accepted calls post once via `applyEffects`/`postLedgerEntry`; NAV reads surviving machinery `resaleValueCents` once (`scoring.ts:461-462`). The free +1 calibration posts no cash but raises NAV (PP4-06); queued-order seed consumption debits inventory without a matching stand (PP4-10).

Linked findings: PP4-01, PP4-02, PP4-04, PP4-06, PP4-07, PP4-09, PP4-10, PP4-11, PP4-12, PP4-13.
