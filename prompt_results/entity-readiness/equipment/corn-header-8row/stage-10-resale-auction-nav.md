# Stage 10 — Resale, auction and NAV

**Entity:** `corn_header_8row` · **Verdict: Mostly functional** (CH-04)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `sell_machine`, `auction_machine`, quote tools | source-verified |
| Handler | `registry/machinery-auction.ts:186`; `registry/quotes.ts:500`; `registry/machinery.ts:1627` | source-verified |
| Engine mutation | `machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477`, `#auctionRealisedGrossCents:1560` (source book/condition/hours/seed) | source-verified |
| Haircut | `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` (`machinery.ts:1503`); `transaction-friction.ts#appraisalResaleCents` | source-verified |
| Ledger / NAV / invariant | `ledger.ts:141`; `scoring.ts#scoreFarmRun:968`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition-driven sale quotes live | `machinery.ts:400,477`; handlers | source-verified | Effective | PASS |
| Auction from source truth once | `machinery.ts:1560`; `machinery-auction.ts:186` | source-verified | Settled | PASS |
| Worn/grounded fetches less | `withRecomputedResale:453` | source-verified | Effective | PASS |
| Removed from inventory; NAV counted | sale handler + `scoreFarmRun:968` | source-verified | Settled | PASS |
| 700000¢ equals cash realisation | anchor vs haircut basis | source-verified | Observable | FAIL (CH-04) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

**Findings:** CH-04 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
