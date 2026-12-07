# Stage 10 - Resale, auction and NAV value

## Stage question

Do `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` price through the engine helpers, net 3% commission + 15,000 c transport, depreciate ~4%/yr to a 0.4 floor with +/-10% noise, charge 7,500 c to relist and honour the lien-release gate; and do cash, receivable and NAV post once with no buyer-supplied price?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Four tools registered once (`machinery-auction.ts:25-500`). |
| Reachable | Pass | source-verified | An owned, unbound, unencumbered machine can be sold or auctioned. |
| Executed | Pass | source-verified | Handlers price from the engine and post the ledger. |
| Effective | Pass | source-verified | Hammer = book x condition x hours x age x noise; commission/transport net. |
| Observable & recoverable | Pass | source-verified | `SALE_REQUIRES_LIEN_RELEASE`, `NEEDS_RELIST`, `AUCTION_CLOSED` are specific. |
| Settled & durable | Pass | source-verified | Listing status and realised price persist; the machine is removed once. |
| Repeatable & economical | Pass (technical) | source-verified | Reserve path can fail safely and relist once. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 3% commission + 15,000 c | `src/farmbench/engine/machinery.ts:1689-1691`; `auctionSettlement` `:1973-1992` | source-verified | Confirmed |
| 4%/yr, floor 0.4, +/-10% noise | `machinery.ts:1703-1705`, `:1866-1875` (`auctionRealisedGrossCents`) | source-verified | Confirmed |
| Relist 7,500 c | `machinery.ts:1697`; `machinery-auction.ts:445-476` | source-verified | Wired |
| Lien gate | `machinery-auction.ts:177-192,412-427`; `registry/machinery.ts:1471-1485` | source-verified | Wired |
| Resale basis | `machinery.ts:565-580` (`realisticResaleValueCents`), `:488-500` (`resaleValueAtCondition`) | source-verified | Wired |
| No buyer price | Handler takes only `machineId`/reserve; price from engine | source-verified | Confirmed |
| NAV includes resale | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |

## Full trace

- Public tool: `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- Handler: `sell_machine` computes `machineSaleQuoteCents` then `auctionSettlement`, posts cash/equipment/gain or loss, removes the asset (`registry/machinery.ts:1445-1577`). Auction handlers draw the hammer from the `machinery.auction` RNG stream.
- Engine mutation: machine removed; listing status updated.
- Scheduler/Night: no Night involvement.
- Observation: listing status, realised price, proceeds.
- Ledger/NAV: cash + equipment + other_income / equipment_disposal_loss; NAV drops the asset.
- Invariants: listings reference a real machine; no duplicate sale.

## Source-verified specifics

- The direct `sell_machine` path already nets the auction commission and transport, matching the auction net formula.
- A reserve above the hammer fails as `not_sold` with no fee; the 7,500 c fee posts at most once on relist (`machinery-auction.ts:445-476`).

## Gaps

- None material. No runtime probe.
