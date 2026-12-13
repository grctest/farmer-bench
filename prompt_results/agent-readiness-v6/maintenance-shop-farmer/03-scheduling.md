# Stage 3 - Scheduling

Persona books preventive service in the evening so the Night pass executes it before a breakdown. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Value | Class |
| --- | --- | --- |
| Tool | `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts:1617-1683`), domain `machinery`, phase `E` only | source-verified |
| Aliases | `machine_id`/`machineId` normalize to `machineId`; schema keeps `machine_id` (description names "machine") | source-verified |
| Shop companion | `manage_shop action=due` (E/M/A) lists service-due machines; `manage_shop action=open` can open a service-kind job | source-verified |
| Night caller | `createMachinerySystem` -> `runScheduledMaintenance` on Night ticks only (`src/farmbench/engine/machinery-system.ts:680-682,2707-2822`) | source-verified |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry; Evening phase matches the booking-before-Night design | pass | `schedule_maintenance` entry | source-verified |
| Reachable | no cash gate at booking; `SERVICE_NOT_DUE` unless 100 h or 500 km clock is due | pass | entry (`1650-1670`) | source-verified |
| Executed | sets `maintenanceScheduled=true`; Night pass reads it | pass | entry (`1671-1681`), `runScheduledMaintenance` (`2713-2719`) | source-verified |
| Effective | quote preview equals the Night debit | partial - both call `machineMaintenanceCostCents`, but the resale basis can move between booking and Night | `machinery.ts:292-298`, `2750` | source-verified |
| Effective | service restores only the wear it is meant to cover | **fail** - restores condition to 100 (`repairMachine(machine, 100 - machine.condition, 0)`, `2776-2782`) for `2% + 12,000c` (MSH-15) | `runScheduledMaintenance` | source-verified |
| Recoverable | cash shortfall defers with a `MAINTENANCE_DEFERRED` notice and clears the booking | pass | `2751-2774` | source-verified |
| Observable | `SERVICE_DUE` notice at the due threshold; `MAINTENANCE_COMPLETED` on success | pass | `2721-2738,2808-2818` | source-verified |
| Settled | one balanced `repairs`/`cash` posting per serviced machine | pass | `2783-2800` | source-verified |
| Durable | resets `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled` | pass | `2776-2782` | source-verified |
| Recovery | service on an out-of-service machine clears `outOfService` but leaves `readyTick` stale | **fail** (MSH-15) | `2776-2782`, `completeReadyRepairs` (`1071-1144`) | source-verified |

## Trace

1. **Handler.** `schedule_maintenance` finds the machine, refuses an already-scheduled machine (`MAINTENANCE_ALREADY_SCHEDULED`), and requires `machineServiceOverdue(machine)` or `odometerKm >= MACHINE_SERVICE_DISTANCE_KM` (`machinery.ts:783-791`, entry `1650-1669`). It writes `maintenanceScheduled: true` and returns `costCents: machineMaintenanceCostCents(machine)`, `scheduledFor: 'night'`.
2. **Night.** `runScheduledMaintenance` collects `maintenanceScheduled === true` machines **or** in-service machines whose 100 h/500 km clock is overdue (`2713-2719`), so the service is also charged automatically without a booking. It emits `SERVICE_DUE` notices first (`2721-2738`), then for each machine recomputes `machineMaintenanceCostCents`, defers on short cash, otherwise applies `repairMachine(machine, 100 - machine.condition, 0)`, clears `outOfService`, resets the two clocks and posts the debit (`2740-2820`).
3. **Pricing.** `machineMaintenanceCostCents = round((purchaseCostCents ?? resaleValueCents) * 0.02) + 12_000` (`machinery.ts:292-298`). For opening-fleet machines with no purchase cost, the basis is the current (condition- and haircut-scaled) resale value, so a low-condition machine is cheap to service.
4. **Value effect.** `repairMachine` routes through `withRecomputedResale` (`machinery.ts:501-510,594-607`), which stamps the full-condition basis and recomputes `resaleValueCents = realisticResaleValueCents(...)` (haircut 0.25, engine-hour wear and age). Scoring values machinery from `machine.resaleValueCents` (`scoring.ts:814-817`).
5. **Interaction with shop jobs.** The booking tool does not refuse a machine that is already `outOfService` or has an open shop job; the Night service then clears `outOfService` and resets clocks while the shop job stays open, so the same damage can later be repaired again by `completeRepairJob`.

## Arithmetic (source-derived, not runtime)

Let `V` be the full-condition value and `c` the condition. Service cost is `0.02 * resale(c) + 12,000`; the NAV it restores is `realisticResale(100) - realisticResale(c) ~= 0.75 * (1 - wear - aging) * V * (100 - c)/100`.

- `V = 500,000c`, `c = 40`, low hours: cost ~= `0.02 * 150,000 + 12,000 = 15,000c`; NAV gain ~= `0.75 * 0.6 * 500,000 = 225,000c`. Net NAV **+210,000c** per service.
- `c = 90`: cost ~= `0.02 * 337,500 + 12,000 = 18,750c`; gain ~= `0.75 * 0.1 * 500,000 = 37,500c`. Still positive.

So a booked (or automatic) service is a NAV mint, not a maintenance expense, whenever the machine is below roughly 97 condition. This is the strongest economic finding of the persona (MSH-15).

## Findings

- **MSH-15 (High)** - service restores full condition for a flat fee, overwrites an in-progress breakdown's `readyTick`, and runs automatically on overdue machines.
- **MSH-19 (Medium)** - the shop's service job (`manage_shop action=open` on an overdue machine, priced at full-condition basis x gain) and this Night service (flat fee, full restore) are two authorities for the same work with wildly different prices.
