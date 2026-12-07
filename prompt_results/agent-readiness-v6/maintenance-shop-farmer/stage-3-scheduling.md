# Stage 3 — Scheduling

Goal: `schedule_maintenance` in the evening and `manage_shop action=due`; verify
upcoming-Night execution, service cost preview, cash failure behaviour, completion
notices and interaction with shop service jobs.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `schedule_maintenance` registered in `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:1584-1586`) |
| Reachable | Pass | evening access; cash gate |
| Executed | Pass (source) | `createMachinerySystem` runs the service path at Night (per current notes; `machinery-system.ts` service block ~2623-2688) |
| Effective | Pass (source) | service resets `maintenanceScheduled` and the service clocks |
| Observable | Pass | `maintenanceScheduled` flag plus `shopAlerts` service-due notice (`engine/shop.ts:485-497`) |
| Settled/durable | Pass (source) | service cost posts to the ledger; flag cleared once |
| Repeatable | Pass | `maintenanceScheduled` prevents duplicate bookings |

## Trace

- **Tool/schema:** `schedule_maintenance` with `machineId`.
- **Registration:** `src/farmbench/tools/registry/machinery.ts:1580-1586`.
- **Handler:** machinery registry closure.
- **Engine mutation:** sets `maintenanceScheduled`; Night services the machine and resets
  `lastServiceEngineHours`/odometer (`engine/shop.ts:430-435`, `machinery-system.ts:2688`).
- **Scheduler/Night caller:** `createMachinerySystem` Night pass.
- **Persisted state/invariants:** boolean `maintenanceScheduled` validated by
  `assertStateInvariants` (`state/invariants-extra.ts:765-766`).
- **Observation/alert:** shop alerts and observation.
- **Ledger/NAV:** `repairs` cost; NAV unaffected except resale upkeep.
- **Source symbols:** `schedule_maintenance`, `createMachinerySystem`.
- **Evidence class:** source-verified (registration/wiring); Night completion parity is
  not runtime-probed.

## Interaction with shop jobs

A `manage_shop action=open` job whose machine is already past service is recorded as
`kind: 'service'` (`engine/shop.ts:339-342`) and completion resets the clocks
(`engine/shop.ts:430-435`). A zero-gain service still books 4 bay hours and grounds the
machine (MSH-06).

Verdict: **fully functional (source)**. Runtime: not re-probed.
