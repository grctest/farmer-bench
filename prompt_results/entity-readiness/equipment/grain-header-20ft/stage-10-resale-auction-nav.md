# Stage 10 — Resale, auction and NAV

**Entity:** `grain_header_20ft` · **Verdict: Mostly functional** (GH-04)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `sell_machine`, `auction_machine`, quote tools (`tools/registry/machinery.ts`, `machinery-auction.ts`, `quotes.ts`) | source-verified |
| Handler | `registry/machinery-auction.ts:186`, `registry/quotes.ts:500`, `registry/machinery.ts:1627` | source-verified |
| Engine mutation | `machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477`, `#auctionRealisedGrossCents:1560` (book/condition/hours/seed-derived; no caller price) | source-verified |
| Haircut basis | `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` (`machinery.ts:1503`); `transaction-friction.ts#appraisalResaleCents` | source-verified |
| Ledger / NAV | `ledger.ts#postLedgerEntry:141`; `scoring.ts#scoreFarmRun:968`; asset removed from inventory on sale | source-verified |
| Invariant | `assertStateInvariants` (`tick.ts:103`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition-driven resale live on sale handlers | `machinery.ts:400,477`; handlers at `registry/machinery.ts:1627` | source-verified | Effective | PASS |
| Auction price from source truth, once | `machinery.ts:1560`; `registry/machinery-auction.ts:186` | source-verified | Settled | PASS |
| Worn/grounded header fetches less | `withRecomputedResale:453` + hazard/wear | source-verified | Effective | PASS |
| Asset removed from inventory; NAV counted | sale handler + `scoreFarmRun:968` | source-verified | Settled | PASS |
| Published 800000¢ equals cash realisation | book anchor persisted; cash uses haircut basis | source-verified | Observable | FAIL (GH-04) |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL (GH-04).

**Findings:** GH-04 (Medium) — publish both book and cash bases; do not price a sale from the anchor alone.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
