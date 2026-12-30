# 11 — Failure modes and recovery

## Scope

Enumerate breakdown, depleted buffer, saturated field, burst pipes, over-application, wrong-field binding, cold-start refusal, missing parts, used/lease acquisition rejection and lien-blocked sale; verify each code is specific, non-destructive and names the next tool; verify a rejected irrigation rolls back and cannot crash the harness.

## Failure matrix

| Failure | Code | Non-destructive? | Actionable next tool | Exact source |
|---|---|---|---|---|
| Used acquisition | `USED_UNAVAILABLE` | yes (no state change) | buy new (`buy_machine`) | `tools/registry/machinery.ts#buy_machine` |
| Lease acquisition | `LEASE_UNAVAILABLE` | yes | buy new / finance | `tools/registry/machinery.ts#lease_machine` |
| Lead past horizon | `LEAD_TIME_EXCEEDS_HORIZON` | yes | order earlier (`buy_machine`) | `tools/registry/machinery.ts#buy_machine` |
| Tier not qualified | `TIER_NOT_QUALIFIED` | yes | `manage_workforce` certify `equipment_training` | `engine/equipment-acquisition.ts#machineTierAllowedFor` |
| Insufficient cash | `INSUFFICIENT_CASH` / `INSUFFICIENT_FUNDS` | yes | `borrow_operating_line` | buy/refuel/winterise handlers |
| Duplicate equipment | `DUPLICATE_EQUIPMENT` | yes | `sell_machine` | `buy_machine` / `lease_machine` |
| Saturated field | `SOIL_SATURATED` | yes | wait for drainage/ET | `engine/water-rights.ts#checkIrrigationFeasibility` |
| Below wilting point, no crop | `BELOW_WILTING_POINT` | yes | plant a crop | same |
| No water right | `NO_WATER_RIGHT` | yes | `buy_water_right` | same |
| Right acreage/volume exceeded | `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED` | yes | reduce mm / buy right | same |
| Well capacity exceeded | `WELL_CAPACITY_EXCEEDED` | yes | reduce `suggestedMm`, split across days, `end_drought` | same |
| Burst pipe | `PIPE_BURST_ACTIVE` | yes | `repair_burst_pipe` | `engine/water-rights.ts#applyBurstFromField` |
| Wrong-field binding | `WRONG_FIELD` | yes | `configure_machine` | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` |
| Grounded / out of service | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) | yes | `repair_machine` | same, plus `configure_machine` |
| Laid up | `MACHINE_LAID_UP` | yes | `unlay_machine` | same |
| Cold-start refusal | `COLD_START_REFUSED` | yes | `refuel` (winter grade) | same (summer diesel + freezing) |
| Empty fuel | `FUEL_EMPTY` | yes | `refuel` | same |
| Fuel dry in pass | order paused, `fuelDraw.dry` | yes (no wear/engine hours) | `refuel` | `engine/machinery-system.ts` fuel pre-pass |
| Missing parts (yard) | `PARTS_UNAVAILABLE` | yes | order a `spare-parts` lot | `tools/registry/machinery-repair.ts#repair_machine` |
| Missing crew skill (yard) | `INSUFFICIENT_SKILL` | yes | assign a skill ≥ 0.5 worker | same |
| Repair already pending | `REPAIR_ALREADY_PENDING` | yes | wait for `readyTick` | same |
| Repair at full condition | `MACHINE_AT_FULL_CONDITION` | yes | none needed | same |
| Duplicate repair replay | `ALREADY_SETTLED` | yes (once-key) | none | same |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | yes | `release_lien` / `pay_off_lien` | `sell_machine`, auction tools |
| Leased sale/auction | `LEASED_MACHINE` | yes | `terminate_lease` | sell/auction tools |
| Machine in use | `MACHINE_IN_USE` | yes | `cancel_work_order` | sell/auction tools |
| Auction reserve failed | `not_sold` + notice | yes (fee once) | `relist_machine_auction` | `settle_machine_auction` |
| Scale / over-application | `VALIDATION_ERROR` on `mm > 100` | yes | reduce mm | `createIrrigateWorkOrder` |
| Unknown equipment / field | `UNKNOWN_EQUIPMENT`, `UNKNOWN_FIELD` | yes | correct id | handlers |
| No irrigation system | `NO_IRRIGATION_SYSTEM` | yes | none | `createWinteriseIrrigationWorkOrder` |

## Non-destructive rejection mechanics

- Every handler returns `{ state, code, data }` with the **unchanged** `state` on refusal. `invokeToolCore` (`src/farmbench/runner/dispatcher.ts`) rejects non-JSON, oversized, unknown-tool, wrong-phase, unavailable, malformed and unregistered-code paths with a structured envelope; a refusal envelope always carries `cashBeforeCents === cashAfterCents`, and includes `stateHashBefore`/`navCentsBefore` when the state did not change.
- `assertStateInvariants(nextState)` runs on post-invoke state before commit; an invariant violation becomes `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` and the session keeps the previous state. A handler that throws is caught, classified and recorded as a harness fault; no partial state is committed.
- `invokeTool` caches the envelope by a canonical hash of name/args/phase/day/year, and `callId` fingerprinting rejects a reused id with different args (`CALL_ID_CONFLICT`), so a retry is idempotent rather than double-applying.
- `recordViolation` records a compliance mark only for over-allocation (optional inspection lottery) and a third repeat setback breach (neighbour complaint); neither is a crash.

## Finding in this stage

- **F-01 (Medium)** — no contractor irrigation fallback; a broken/frozen pivot leaves only repair/wait.
- **F-02 (Medium)** — `WRONG_FIELD` is only reachable after an explicit install; an uninstalled pivot bypasses the binding rejection.

## Stage outcome

**Partially functional** — refusals are specific, non-destructive and actionable across the loop; the fallback gap and the uninstalled-pivot bypass remain.

**Evidence class:** source-verified. **Runtime:** not probed.
