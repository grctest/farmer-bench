# Stage 4 - Carry-over

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_work_order_resume`, `set_resume_conditions`, `resume_work_order` registered |
| Reachable | Pass - paused order |
| Executed | Pass (source) - auto-resume decision at Night |
| Effective | Pass (source) - operator pauses are never auto-resumed |
| Observable/recoverable | Pass - enabling tool on hold, priced sunk cost on cancel |
| Settled/durable | Pass (source) - 21-day cap shared by read and mutate |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Resume decision order is fixed | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | SV |
| Conditions are a closed set | `#resumeConditionsMet` | SV |
| Cancel applies a sunk-cost booking | `#applyResumeCancel` | SV |
| Auto-cancel is 21 days with one comparator | `#AUTO_CANCEL_PAUSED_DAYS`, `#isPastAutoCancelThreshold` | SV |
| Overdue bump is capped | `#OVERDUE_BUMP_CAP` | SV |

## Trace

- Tools: resume/conditions.
- Availability: paused order.
- Handler mutation: order status, operator binding.
- Night: carry-over pass.
- Persisted state: pause reason, age.
- Observation: resume view.
- Ledger/NAV: sunk cost.
- Rejection/recovery: exhausted/unqualified operator refused.

## Notes

Standing rules and assets persist independently of orders; a pause does not delete them.
