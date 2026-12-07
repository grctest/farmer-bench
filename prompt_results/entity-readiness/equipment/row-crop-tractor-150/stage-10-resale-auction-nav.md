# Stage 10 — Resale, auction and NAV value

## Stage question

Do the sale and auction tools price from engine-derived resale, net 3% + 15,000¢, depreciate 4%/yr to a 0.4 floor with ±10% noise, charge 7,500¢ to relist, honour the lien gate, and post once with no buyer price?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Four tools |
| Reachable | Pass | source-verified | Owned, not leased/bound |
| Executed | Pass | source-verified | Handlers settle |
| Effective | Partial | source-verified | Auction math caller-proof; NAV mint mismatch |
| Observable & recoverable | Pass | source-verified | Gross/net/book/gain/loss; relist |
| Settled & durable | Pass | source-verified | Ledger + listing state |
| Repeatable & economical | Partial | source-verified | Fees/noise real; viability not established |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Condition resale | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (`:488-500`) | source-verified | Confirmed |
| Realistic resale | `machinery.ts#realisticResaleValueCents` (`:565-580`) | source-verified | 0.75 haircut, hours/age |
| Auction gross | `machinery.ts#auctionRealisedGrossCents` (`:1822-1878`) | source-verified | Noise stream |
| Commission/transport | `machinery.ts:1689-1691, 1973-1992` | source-verified | 3% + 15,000 |
| Depreciation/floor | `machinery.ts:1703-1705, 1855-1859` | source-verified | 4%/yr, 0.4 |
| Noise | `machinery.ts:1694, 1860-1868` | source-verified | ±10% |
| Relist | `machinery.ts:1697`; `src/farmbench/tools/registry/machinery-auction.ts:356` | source-verified | 7,500 |
| Lien gate | `src/farmbench/tools/registry/machinery.ts:1471-1485` | source-verified | `release_lien` |
| Caller price | `machinery-auction.ts:29-140`; `machinery.ts:1451-1455` | source-verified | Reserve only |
| NAV stamp | `machinery.ts:1147-1181`; `src/farmbench/engine/scoring.ts:574-577` | source-verified | New = cost |

## Full trace

- Tools: `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- Handler: ownership/lease/bound/lien; quote; reserve; fees; ledger.
- Engine: asset removal; listing status.
- Observation: status resale/book/sale quote/age.
- Ledger / NAV: cash/equipment/gain/loss.
- Invariants: bounded listings.

## Source-verified specifics and gaps

- **RC150-03:** NAV at mint is the purchase cost while the sale quote is 25% lower.
- The starting 150 hp unit is worth 3,800,000¢ at condition 55 per the catalog anchor; its sale quote after the hours/haircut appraisal will be materially lower.
- No runtime probe.
