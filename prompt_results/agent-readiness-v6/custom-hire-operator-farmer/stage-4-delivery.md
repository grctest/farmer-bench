# Stage 4 — Delivery

What accepted jobs and contractor work orders actually execute: field effects, qualified resources, machine/fuel/wear postings, timeliness, Night callers. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Field-effect work order created only for a clean completion | source-verified | `src/farmbench/engine/custom-job-market.ts:425-431` |
| Reachable | Work order enters the scheduler when `completedCleanly` | source-verified | `custom-job-market.ts#customJobFieldEffect` |
| Executed | Scheduler executes the work order; contractor bookings settle at Night | source-verified (symbol) | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings:963` |
| Effective | Field effect keeps the ordered operation (`custom_harvest`→`combine_harvest`) | source-verified (documented fixed) | prompt notes; `customJobFieldEffect` |
| Observable/recoverable | Deferred booking notice names `hire_contractor`/`advance_one_day` | source-verified | `coop-system.ts:907` |
| Settled/durable | Work order and booking persisted | source-verified (design) | `lat.md/scheduler.md` |
| Repeatable/economical | Rebook after cancel possible | source-verified (design) | `machinery/hire-contractor.ts` |

## Trace

- **Tool/schema:** `accept_custom_job` (creates field effect), `hire_contractor`.
- **Registration/availability:** `M/A/E`.
- **Handler:** `customJobFieldEffect`; contractor capacity booking.
- **Engine mutation:** work order queued; booking scheduled item.
- **Scheduler/Night caller:** scheduler completes the work order; `settleDueContractorBookings` at Night.
- **Persisted state/invariants:** work order, `contractor_booking` scheduled items.
- **Observation/alert:** booking deferred/settled notices.
- **Ledger/NAV:** contractor cost posts.
- **Source symbol:** `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect`, `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`.

## Verdict

Partially verified. Delivery work orders exist for clean completions and contractor bookings settle at Night, but revenue is settled at acceptance regardless of this path (stage 5), so delivery is not the gate for payment.
