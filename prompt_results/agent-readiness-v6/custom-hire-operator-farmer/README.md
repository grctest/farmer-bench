# Custom-hire operator - readiness audit (v6)

Prompt: `prompts/scenario-prompts/26-custom-hire-operator-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** neighbour offers, owner-hour conflicts, phase caps, contractor capacity, standing and Night booking settlement all exist in source. However the accepted-job outcome is caller-declared (`F26-03`).
- **Economic viability:** **not established**. No 365-day service year was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Capital | Pass | [02-capital.md](02-capital.md) |
| 3 | Booking | Partial (`F26-03`) | [03-booking.md](03-booking.md) |
| 4 | Delivery | Partial (`F26-03`) | [04-delivery.md](04-delivery.md) |
| 5 | Revenue | Partial (`F26-03`) | [05-revenue.md](05-revenue.md) |
| 6 | Standing | Pass (source) | [06-standing.md](06-standing.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
