# Stage 6 - Wear, service and breakdown

## Stage question

Does service trigger at 100 h or 500 km, maintenance cost 2% + 12,000 c, `breakdownHazard` match the formula capped at 0.6 under neglect/cold, and a harvest breakdown set `outOfService` for 2 days (5 if < 20) pausing orders with `schedule_maintenance` recovery - made worse by the 35-day replacement lead?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `schedule_maintenance`, `repair_machine` registered. |
| Reachable | Pass | source-verified | Any machine when due. |
| Executed | Pass | source-verified | Night roll + scheduled service. |
| Effective | Pass | source-verified | Breakdown pauses; resale drops; service resets. |
| Observable & recoverable | Pass | source-verified | Status fields; `readyTick`. |
| Settled & durable | Pass | source-verified | Persisted. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 100 h / 500 km | `src/farmbench/engine/machinery.ts:252,642,257,730` | source-verified | Confirmed |
| 2% + 12,000 c | `machinery.ts:253-254,267-273` | source-verified | Confirmed |
| Hazard formula | `machinery.ts:317-327` | source-verified | Confirmed |
| Cap 0.6 | `machinery-system.ts:447` | source-verified | Wired |
| 2 / 5 day readiness | `machinery-system.ts:503-506` | source-verified | Wired |
| Replacement lead 35 | `equipment.json:246` | committed-artifact | Confirmed |

## Full trace

- Public tool: `schedule_maintenance`, `repair_machine`.
- Engine mutation: Night roll writes `outOfService`, `readyTick`, `partsStatus`; `runScheduledMaintenance` resets clocks.
- Scheduler/Night: order pause (`machinery-system.ts:559-573`).
- Observation: `MACHINE_GROUNDED`, status.
- Ledger/NAV: service debit; wear reduces resale.

## Source-verified specifics

- A 35-day replacement lead means a breakdown in a compressed harvest cannot be covered by a new unit; the agent must repair or hire.

## Gaps

- None material.
