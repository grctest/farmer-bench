# Stage 10 — Resale, auction and NAV value

## Stage question

Do sale/auction price from engine resale, net 3% + 15,000¢, depreciate 4%/yr to 0.4 with ±10% noise, charge 7,500¢ to relist, honour the lien gate, and post once without a buyer price?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Four tools |
| Reachable | Pass | source-verified | Owned, not leased/bound |
| Executed | Pass | source-verified | Handlers settle |
| Effective | Partial | source-verified | Caller-proof; NAV mint mismatch |
| Observable & recoverable | Pass | source-verified | Gross/net/book/gain/loss |
| Settled & durable | Pass | source-verified | Ledger + listings |
| Repeatable & economical | Partial | source-verified | Viability not established |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Condition resale | `src/farmbench/engine/machinery.ts:488-500` | source-verified | Confirmed |
| Realistic | `machinery.ts:565-580` | source-verified | 0.75, hours/age |
| Auction gross | `machinery.ts:1822-1878` | source-verified | Noise |
| Fees | `machinery.ts:1689-1691, 1973-1992` | source-verified | 3% + 15,000 |
| Depreciation | `machinery.ts:1703-1705, 1855-1859` | source-verified | 4%, floor .4 |
| Noise | `machinery.ts:1694, 1860-1868` | source-verified | ±10% |
| Relist | `machinery.ts:1697`; `src/farmbench/tools/registry/machinery-auction.ts:356` | source-verified | 7,500 |
| Lien | `src/farmbench/tools/registry/machinery.ts:1471-1485` | source-verified | `release_lien` |
| Caller price | `machinery-auction.ts:29-140` | source-verified | Reserve only |
| NAV stamp | `machinery.ts:1147-1181`; `src/farmbench/engine/scoring.ts:574-577` | source-verified | New = cost |

## Full trace

- Tools: sell/list/settle/relist.
- Handler: ownership/lease/bound/lien → quote → reserve → fees → ledger.
- Engine: asset removal; listing status.
- Observation: status.
- Ledger / NAV: cash/equipment/gain/loss.
- Invariants: bounded listings.

## Source-verified specifics and gaps

- **RC300-03:** NAV at mint exceeds the sale quote by the 25% haircut.
- A 16,000,000¢ machine loses ~4,000,000¢ on the first liquidation basis step; that is material.
- No runtime probe.
