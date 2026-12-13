# 43 - Live animal auction farmer audit (agent-sales-readiness-v2)

Audit of the live-animal auction sales tech tree (sealed bids, reserve,
commission, shrink, yardage, unsold loss) for agentic readiness over a 365-day
season. Source-only audit: runtime behavior is **not re-probed** (see
`verification.md`).

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | The auction action is not advertised and no livestock reserve/bid guidance is surfaced; `get_auction_quote` uses a generic price. |
| 2 Tool | `02-tool.md` | `manage_livestock action=auction` is routed to `manageLivestockDepth` and settles a real sale. |
| 3 Bids | `03-bids.md` | `auctionBidsForState` feeds the sale; `auctionBidsFromPrice` is live only in the quote read. |
| 4 Sale | `04-sale.md` | `auctionSale` resolves the winner and applies commission, shrink, yardage and transport to cash. |
| 5 Constants | `05-constants.md` | Commission and yardage constants are consumed through `auctionFeeSchedule`; the 85% reserve fraction is private and engine-set. |
| 6 Reserve failure | `06-reserve-failure.md` | Below reserve leaves the herd unsold but records **no loss** and gives no recovery tool. |
| 7 Probe | `07-probe.md` | Source-traced reserve-met vs reserve-failed expectations; not executed. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Cash, herd and NAV mutate on a sale; no runtime year replayed. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and caller
chains.
