# Stage 9 — Engine hours, 100 h service and condition

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

Engine hours, condition bands, grounding, overdue-service breakdown uplift, scheduled maintenance and priced downtime are live and persisted. The single execution defect is that grounding is checked at bind time but not re-checked on an already-active order, so a machine can keep working after crossing condition 40. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `schedule_maintenance` (`tools/registry/machinery.ts:639`, phase `E`) | `machinery`, evening | `machineryToolEntries` at `registry.ts:169` | fallback keys `machineId`/`machine_id`; sets `maintenanceScheduled`, returns quoted cost |
| `repair_machine` (`tools/registry/machinery-repair.ts:33`) | `machinery`, `M/A/E` | machinery group | fallback includes `machineId`, `partsOnHand`, `override` |
| `get_machinery_status` (`machinery.ts:184`) | `machinery`, read-only | machinery group | publishes condition, engine hours, hours-to-service, fuel, laidUp |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| 100 h service interval and hours-to-service readout | `engine/machinery.ts:151,155-163` | source-verified |
| Condition bands decay through use; engine hours accrue | `engine/machinery.ts:175-198` (`applyMachineWear`) | source-verified |
| Scheduler posts wear at order completion with `wearFactor: 0.5` | `engine/scheduler/index.ts:1587-1610` | source-verified |
| Machinery tick applies wear per active progress tick and COLD_WEAR_MULTIPLIER in freeze | `engine/machinery-system.ts:218,232,249` | source-verified |
| Condition <40 grounds a machine | `engine/machinery.ts:332,401-403` | source-verified |
| Grounding blocks new binding but not an already-active order | `machine-capability.ts:81-92`; `registry-work-order-activation.ts:118-128`; `scheduler/index.ts:567-586` (no grounded check) | source-verified |
| Overdue service raises breakdown probability | `engine/machinery.ts:405-425` (`machineryNeglectUpliftPct`); `engine/machinery-system.ts:204-216` | source-verified |
| Scheduled maintenance restores condition to 100, resets service hours, clears out-of-service, posts cost | `engine/machinery-system.ts:1139-1214` (`runScheduledMaintenance`) | source-verified |
| Hours-to-service/service-due alert published to agent | `engine/observe-alerts.ts:718`; `engine/observe-views.ts:1019-1044` | source-verified |
| Condition-dependent resale feeds NAV; stable full-condition basis prevents repair compounding | `engine/machinery.ts:187` (`withRecomputedResale`); `engine/scoring.ts:461` | source-verified |

## Full trace

1. **Public action:** `schedule_maintenance(machineId)` at evening → Night service; `repair_machine` for breakdowns; `get_machinery_status` for hours/condition.
2. **Registration/availability:** non-placeholder machinery tools; phase `E` for scheduling; no hidden prerequisite beyond owning the machine.
3. **Validation/normalization:** generated closed schemas with `machineId`; handler verifies machine ownership/existence (`:648-653`).
4. **Handler:** `schedule_maintenance` stamps `maintenanceScheduled: true` and quotes cost (`machinery.ts#machineMaintenanceCostCents`).
5. **Engine mutation:** `runScheduledMaintenance` at Night calls `repairMachine(machine, 100-condition, 0)`, sets `lastServiceEngineHours = engineHours`, clears `outOfService`, posts `repairs`/`cash`.
6. **Scheduler / Night caller:** `createSchedulerSystem` (phase tick) applies wear at completion; `createMachinerySystem` (`machinery-system.ts:155-309`) rolls breakdown/cold/fuel and calls `runScheduledMaintenance` at night (`:301-303`).
7. **Persisted state + invariants:** `engineHours`, `lastServiceEngineHours`, `condition`, `outOfService`, `laidUp` on `MachineState`; `assertUnique(machineId)` (`invariants.ts:795`); non-negative safe-integer sweep on machinery values (`:896-903`).
8. **Observation / alert:** service-due notice from `machineHoursUntilService` (`observe-alerts.ts:718`); `MACHINE_BREAKDOWN` enabling tool `repair_machine` (`observe-alerts.ts:1499`).
9. **Ledger / NAV settlement:** wear posted to `repairs` (`scheduler/index.ts#postWorkOrderCosts`), maintenance/repair to `repairs`/`cash` (`machinery-system.ts:1196-1213`); NAV machinery bucket sums resale (`scoring.ts:461`), which recomputes from condition.

## Gaps carried to `findings-and-fixes.md`

- `F-02` — **High.** Add `machineGrounded(machine)` to the active-order machine gate at `engine/scheduler/index.ts:569` and pause with an actionable `MACHINE_SERVICE_REQUIRED` code naming `schedule_maintenance`/`repair_machine`.
- Low (not ranked separately): service intervals are observable and priced, but hours-to-service must be reached by working ~100 h; no separate "service due blocks binding until serviced" beyond grounding is present (overdue service only raises breakdown risk, which is an intended design).
