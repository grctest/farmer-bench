# Live animal auction — agent-readiness audit

Lens: sealed bids, reserve, commission, shrink and yardage, and reserve failure must record a real
unsold loss. Persona: an AI agent running one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** A sold auction settles real cash with commission, shrink, yardage and
transport multipliers, and all caller bid/reserve/fee arguments are ignored. Gap: a reserve failure
returns `AUCTION_UNSOLD` with unchanged state and no unsold loss at all.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Auction action and gates readable; no bid bands pre-sale. |
| 2 | Tool | [02-tool.md](02-tool.md) | `manage_livestock action=auction` routed. |
| 3 | Bids | [03-bids.md](03-bids.md) | Live bids are standing-spread, not `auctionBidsFromPrice`. |
| 4 | Sale | [04-sale.md](04-sale.md) | Winner, commission, shrink, yardage applied. |
| 5 | Constants | [05-constants.md](05-constants.md) | Commission and reserve consumed. |
| 6 | Reserve failure | [06-reserve-failure.md](06-reserve-failure.md) | No loss recorded on unsold. |
| 7 | Probe | [07-probe.md](07-probe.md) | Met pays, failed leaves herd and cash. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash and herd move when sold. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
