# Stage 7 - Profit

Can assisted, failed, repeated and omitted protocols be compared through conceptions, births, productive head, fees, cash and NAV within 365 days?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Protocol costs/efficacy are published (`src/farmbench/engine/advanced-reproduction.ts:52-80`). |
| Reachable | Pass | All levers reachable in the fallback schema surface (AR-01 invalidated). |
| Executed | Pass | Fees post; conceptions set breeding. |
| Effective | Pass (mechanism) | Successful timed AI and transfers enter the same calving path. |
| Observable/recoverable | Pass | Status and alerts. |
| Settled/durable | Pass | Ledger and herd value. |
| Repeatable/economical | **Not verifiable** | No 365-day fixed-seed run; conception is weather- and draw-dependent. |

## Trace

- Public tool/action: sync booking, transfer, status.
- Registration/availability: advanced-reproduction and livestock groups.
- Handler: `scheduleSyncProtocol`, `transferEmbryo`, Night resolver.
- Engine mutation: protocols, transfers, breeding.
- Scheduler/Night caller: `advanceHerdForTick`.
- Persisted state/invariants: bounded protocols (8), unbounded transfers.
- Observation/alert: pending count.
- Ledger/NAV: 32,000 / 26,000 / 38,000 cent protocols; 250,000 cent transfer.
- Source symbols: `#SYNC_PROTOCOLS`, `#EMBRYO_TRANSFER_COST_CENTS`.
- Evidence class: source-verified for mechanism; economic result not re-probed.

## Notes

A successful transfer costs 250,000 cents versus a sync protocol at 26,000-38,000, and both end in the same calving path, so the economics hinge on conception probability and calf value. Neither is established by source arithmetic alone, and seed 42 profitability is not assumed.
