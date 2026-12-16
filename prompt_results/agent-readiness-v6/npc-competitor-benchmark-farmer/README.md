# NPC-competitor benchmark farmer - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the competitor arena is live - opening economics with deterministic jitter, one advance per completed day (idempotent on re-run), copied public rows, elevator-slot contention enforced at delivery and queue-cost gates (`competitorQueueBuForDay` at `logistics.ts:471,562,679,1347`), and relative NAV kept out of the official score. The contractor-capacity side is only published: `shareArenaCapacity` has no contractor-booking caller.
- **Economic result:** **not established**. Beating scripted neighbours is not a measured persona; no fixed-seed relative-NAV margin exists.

Context: `realism_v1`, opening `standard`, 365 days. Competitors are scripted actors with no access to live farm state. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Opening | [stage-1-opening.md](stage-1-opening.md) | Fully functional |
| 2 | Tick | [stage-2-tick.md](stage-2-tick.md) | Fully functional |
| 3 | Contention | [stage-3-contention.md](stage-3-contention.md) | Partially functional |
| 4 | Choice | [stage-4-choice.md](stage-4-choice.md) | Fully functional |
| 5 | Reporting | [stage-5-reporting.md](stage-5-reporting.md) | Fully functional |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
