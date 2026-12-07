# Stage 10 - Resale, auction and NAV value

## Stage question

Do the four disposal tools net 3% commission + 15,000 c transport, depreciate ~4%/yr to 0.4 with +/-10% noise, charge 7,500 c to relist and honour the lien gate, posting cash and NAV once with no buyer price?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Four tools registered. |
| Reachable | Pass | source-verified | Owned, unbound, unencumbered. |
| Executed | Pass | source-verified | Handlers price from the engine. |
| Effective | Pass | source-verified | Hammer formula and net settlement. |
| Observable & recoverable | Pass | source-verified | Specific codes. |
| Settled & durable | Pass | source-verified | Listing status persists. |
| Repeatable & economical | Pass (technical) | source-verified | Reserve path fails safely. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Commission/transport | `src/farmbench/engine/machinery.ts:1689-1691,1973-1992` | source-verified | Confirmed |
| Depreciation/noise | `machinery.ts:1703-1705,1866-1875` | source-verified | Confirmed |
| Relist fee | `machinery.ts:1697`; `machinery-auction.ts:445-476` | source-verified | Wired |
| Lien gate | `machinery-auction.ts:177-192,412-427` | source-verified | Wired |
| NAV | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |

## Full trace

- Public tool: `sell_machine`, `list/settle/relist_machine_auction`.
- Handler: `machineSaleQuoteCents` + `auctionSettlement`; auction draws the `machinery.auction` stream.
- Ledger/NAV: cash + equipment + gain/loss; asset removed.

## Source-verified specifics

- High engine hours depress the hammer through `hoursFactor = 1/(1+h/4000)`; a 4,100 h class-9 used unit sells well below book.

## Gaps

- None material.
