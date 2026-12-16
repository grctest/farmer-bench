# Elevator-matrix farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/30-elevator-matrix-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** the matrix, booking gate, haul order, settlement ticket, queue pricing, moisture disposition and defect reveal are wired. Receiving-capacity arithmetic is split across surfaces (`F30-01`), and `scheduleHaulBooking` is a dead helper (`F30-02`).
- **Economic viability:** **not established**. No 365-day delivery-optimised season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Destination ranking | Pass | [02-destination-ranking.md](02-destination-ranking.md) |
| 3 | Slot booking | Partial (`F30-01`) | [03-slot-booking.md](03-slot-booking.md) |
| 4 | Settlement | Pass | [04-settlement.md](04-settlement.md) |
| 5 | Reputation | Pass | [05-reputation.md](05-reputation.md) |
| 6 | Missed windows | Pass | [06-missed-windows.md](06-missed-windows.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
