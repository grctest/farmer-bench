# Stage 6 - Wear, service and breakdown

## Stage question

Does service trigger at 100 h or 500 km, maintenance cost 2% + 12,000 c, `breakdownHazard` match the formula capped at 0.6, and a breakdown on a loaded haul set `outOfService` for 2 days (5 if < 20) pausing orders with `schedule_maintenance` recovery?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `schedule_maintenance`, `repair_machine`. |
| Reachable | Pass | source-verified | When due. |
| Executed | Pass | source-verified | Night roll + service. |
| Effective | Pass | source-verified | Breakdown pauses; resale drops. |
| Observable & recoverable | Pass | source-verified | Status fields. |
| Settled & durable | Pass | source-verified | Persisted. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 100 h / 500 km | `src/farmbench/engine/machinery.ts:252,642,257,730` | source-verified | Confirmed |
| 2% + 12,000 c | `machinery.ts:253-254,267-273` | source-verified | Confirmed |
| Hazard formula | `machinery.ts:317-327` | source-verified | Confirmed |
| Cap 0.6 | `machinery-system.ts:447` | source-verified | Wired |
| Readiness 2/5 | `machinery-system.ts:503-506` | source-verified | Wired |
| Distance clock | `machinery.ts:2025` (`MACHINE_ODOMETER_KM_PER_HOUR`); `applyMachineOdometer` `machinery-system.ts:2323` | source-verified | Wired |

## Full trace

- Public tool: `schedule_maintenance`, `repair_machine`.
- Engine mutation: Night roll; `runScheduledMaintenance` resets hour/km clocks.
- Scheduler/Night: order pause.
- Observation: `MACHINE_GROUNDED`.
- Ledger/NAV: service debit.

## Source-verified specifics

- The 500 km odometer is additive state and runs every tick (`applyMachineOdometer` unconditional).

## Gaps

- None material.
