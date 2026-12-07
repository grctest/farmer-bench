# Stage 4 — Breakdown hazard (`breakdownHazard`, `createMachinerySystem`)

Cold risk must convert into actual breakdowns with downtime and repair cost.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Hazard helper | Condition/hours hazard, standalone cap `0.25` | `src/farmbench/engine/machinery.ts:317-327` |
| Cold uplift applied | Added when `inRegime`, combined cap `0.6` | `src/farmbench/engine/machinery-system.ts:441-448` |
| Roll | `rollBreakdown(seed, day, phase, machineId, probability, yearIndex)` | `src/farmbench/engine/machinery-system.ts:487-494` |
| Consequence | `outOfService: true`, `readyTick` 2 or 5 days, parts status, workshop job | `src/farmbench/engine/machinery-system.ts:495-513` |
| Order pause | Broken unit pauses the order | `src/farmbench/engine/machinery-system.ts:544-604` |
| Notice | `MACHINE_GROUNDED` / order pause codes | `src/farmbench/engine/machinery-system.ts:641-651` |
| Persisted state | `outOfService`, `readyTick`, `partsStatus`, `workshopJobId` | `src/farmbench/engine/machinery-system.ts:502-508` |
| Ledger/NAV | Repair path prices `repairQuoteCents`; resale recomputed on wear | `src/farmbench/engine/machinery.ts:276-306` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** no direct tool; consequence is visible in `get_machinery_status` (`outOfService`,
  `readyTick`, `partsStatus`) and repaired with `repair_machine` / `schedule_maintenance`.
- **Registration/availability:** the machinery system is unconditionally in the standard system set
  (`src/farmbench/engine/systems.ts:200-203`).
- **Handler:** `createMachinerySystem` runs per tick; the failure roll only for machines that worked this tick.
- **Engine mutation:** condition wear, engine hours, `outOfService`, `readyTick`, parts/workshop stamps.
- **Scheduler/Night caller:** Night pass of the standard machinery tick; the scheduler then pauses the order.
- **Persisted state/invariants:** machine downtime fields are part of `MachineState`.
- **Observation/alert:** grounded flag and pause notices with enabling tool `repair_machine`.
- **Ledger/NAV:** repair quotes and resale recomputation; a breakdown is not free.
- **Source symbol file:line:** `src/farmbench/engine/machinery-system.ts:437-513`.
- **Evidence class:** source-verified.

## Verdict

**Partially functional.** The hazard-to-breakdown path is real for machines inside the fuel/calibration regime.
The cold uplift is skipped for no-tank, no-calibration implements (F2), so cold failure is not uniformly
consequential across the fleet.
