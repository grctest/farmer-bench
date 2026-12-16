# Cash bid and weight advice — agent-readiness audit

Lens: noisy cash bids and sell/wait weight-class advice are read-only signals
the agent must interpret. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Both signals are live, seeded and derived from
real state, and the parked-order executor turns an accepted bid into cash at the
engine quote; the gap is that the bid/weight routes themselves are pure reads
(no state mutation), and weight advice never prices the livestock outlet.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `manage_markets` exposes bid/weight; observation carries the market slice. |
| 2 | Bid generation | [02-bid-generation.md](02-bid-generation.md) | `cashBidCents` is a ±2% seeded bid around the close or lot quote. |
| 3 | Weight-class advice | [03-weight-class-advice.md](03-weight-class-advice.md) | Thresholds per species give wait/finish/sell, not a constant. |
| 4 | Signal interpretation | [04-signal-interpretation.md](04-signal-interpretation.md) | Bid maps to `sell_spot`; weight maps to `send_to_processing`/sell. |
| 5 | Manage-markets route | [05-manage-markets-route.md](05-manage-markets-route.md) | Routes exist but are read-only by design. |
| 6 | Intent versus settlement | [06-intent-versus-settlement.md](06-intent-versus-settlement.md) | `place_limit_order` parks intent; Night fills at the quote. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Limit price is a threshold, never the executed price. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Fills post cash and standing; no committed paired artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
