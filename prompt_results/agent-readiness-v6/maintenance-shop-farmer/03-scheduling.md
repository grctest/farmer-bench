# Stage 3 — Scheduling (`schedule_maintenance` + Night service)

Persona question: can the agent schedule routine service in the evening, see its
price, have it run at Night, get a completion notice, and recover cleanly if cash
is short or a repair job is already open?

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** Unchanged by remediation; infrastructure due
lines now correctly point at `inspect_infrastructure_asset` (MSH-30).

### Pre-remediation audit snapshot (2026-12-29)

**Original stage verdict (superseded): Functional.** This is the strongest part of the loop. The evening
tool is exposed, the cost preview equals the Night debit, the service resets both
service clocks, and insufficient cash defers cleanly with a notice.

## Trace

| Element | Exact source | Evidence |
|---|---|---|
| Public tool | `schedule_maintenance` — `tools/registry/machinery.ts#machineryToolEntries` (order 47), phase `E` | source-verified |
| Provider schema | generated from description; `machineId` matches the word "machine" so it is advertised | source-verified |
| Existence gate | unknown id → `UNKNOWN_MACHINE` | source-verified |
| Duplicate gate | `maintenanceScheduled === true` → `MAINTENANCE_ALREADY_SCHEDULED` | source-verified |
| Due gate | `machineServiceOverdue(machine) \|\| odometerKm >= 500` else `SERVICE_NOT_DUE` with `hoursUntilService`, `odometerKm`, published intervals | source-verified |
| Cost preview | `engine/machinery.ts#machineMaintenanceCostCents` = `max(dealerRepairQuoteCents(machine, 100-condition), NAV gain to 100)` | source-verified |
| Mutation | sets `maintenanceScheduled: true` on the machine | source-verified |
| Night caller | `engine/machinery-system.ts#createMachinerySystem` → `runScheduledMaintenance` when `clock.phase === 'night'` | source-verified |
| Night gate | runs for `maintenanceScheduled === true` **or** an out-of-service-excluded overdue machine; service interval is state-derived (not caller) | source-verified |
| Night charge | debits `repairs` / credits `cash` via `applyEffects` (balanced); on `costCents > cash`, clears the flag and emits `NOTICE-MAINTENANCE-DEFERRED`; no partial posting | source-verified |
| Night effect | `repairMachine(machine, 100 - condition, 0)` → `withRecomputedResale`; resets `lastServiceEngineHours`, `odometerKm = 0`, `maintenanceScheduled = false`; preserves an in-flight repair (`pendingRepairTick`) via `outOfService`/`readyTick` | source-verified |
| Notice | `NOTICE-MAINTENANCE-COMPLETED` per machine | source-verified |
| Alert | `SERVICE_DUE` notice + `shop:service-due` alert naming `schedule_maintenance` | source-verified |
| Persisted state | `MachineState.maintenanceScheduled`, `lastServiceEngineHours`, `odometerKm`, `readyTick`, `outOfService` | source-verified |
| Invariants | `assertStateInvariants` after tool calls (dispatcher) and the machinery system's own guard; no shop-specific invariant for `maintenanceScheduled`. | source-verified |
| NAV | `machineMaintenanceCostCents` floors the charge at the NAV gain, so a service is NAV-neutral, never a mint. | source-verified |

## Notes and limits

- `schedule_maintenance` only accepts a **machine** id. `maintenanceDue` also lists
  **infrastructure inspections**, and `manage_shop due` / `shopAlerts` mislabels
  those with `enablingTool: manage_shop` / `schedule_maintenance` (MSH-30); the real
  path is `inspect_infrastructure_asset` (domain `operations`).
- The preview price is computed at the evening call; the Night debit recomputes
  from the machine at Night, which can differ if the machine wore during the
  evening tick. There is no notice that reconciles preview vs debit.
- The service restores condition to 100 (not just the hours clock). This is priced
  into `machineMaintenanceCostCents` (charge ≥ NAV gain), so it is self-consistent,
  but the store's prior claim "routine service resets only the clocks" would be
  wrong; the current implementation restores full condition and the price covers it.
- The prior note "scheduled service … leaves a stale `readyTick`" is now **fixed**:
  the current `runScheduledMaintenance` preserves `readyTick` only when a repair is
  genuinely pending and otherwise sets it to 0.

## Gate check

| Gate | Result | Note |
|---|---|---|
| Exposed | **Pass** | one registration, phase `E`, provider-visible, `machineId` advertised. |
| Reachable | **Pass** | evening-only; no other prerequisite. |
| Executed | **Pass (source)** | handler mutates `maintenanceScheduled`; Night pass consumes it. |
| Effective | **Pass** | condition restored, both clocks reset, cash debited once, NAV floor prevents a mint. |
| Observable | **Pass** | `SERVICE_DUE` notice + `MAINTENANCE_COMPLETED`/`MAINTENANCE_DEFERRED` + `shop:service-due` alert. |
| Settled | **Pass (source)** | balanced repairs/cash posting; state survives the tick. |
| Repeatable | **Pass** | next 100 h / 500 km cycle re-arms the gate. |

## Evidence matrix

| Check | Evidence class | Result |
|---|---|---|
| `schedule_maintenance` present, phase E, provider-visible | source-verified | pass |
| Gate on 100 h / 500 km state-derived clocks | source-verified | pass |
| Cost preview matches Night formula | source-verified | pass |
| Cash-short deferral with notice, no partial posting | source-verified | pass |
| Night caller exists in `createMachinerySystem` | source-verified | pass |
| Clock reset + full-condition restore via `withRecomputedResale` | source-verified | pass |
| Pending-repair `readyTick` preserved (stale tick fixed) | source-verified | pass |
| Infrastructure inspection enumerated with correct enabling tool | source-verified | **fail (MSH-30)** |
| Preview-vs-Night price reconciliation notice | source-verified | not implemented (Low, not a defect) |
| Runtime: E schedule → N completion | runtime-probed | **not re-probed** |
