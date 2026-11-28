# Stage 10 — Resale, auction and NAV

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Mostly functional** (GD-02 seam)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | structure/asset sale + automation disposal (`registry/machinery.ts`, `machinery-auction.ts:186`, `quotes.ts:500`) | source-verified |
| Handler | `machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477`, `#auctionRealisedGrossCents:1560` | source-verified |
| Missing seam | no `grain_dryer` structure in `scenario.ts:83-132`; no dedicated dryer disposal path found | source-verified |
| Ledger / NAV / invariant | `ledger.ts:141`; `scoring.ts:968`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition-driven sale quote live for assets | `machinery.ts:400,477` | source-verified | Effective | PASS |
| Auction from source truth once | `machinery.ts:1560`; handlers | source-verified | Settled | PASS |
| Worn/failed worth less | `withRecomputedResale:453` | source-verified | Effective | PASS |
| Disposal removes dryer + controller together | no dedicated dryer disposal seam | source-verified | Settled | FAIL (GD-02) |
| NAV counts dryer + fuel liability | `scoreFarmRun:968` (state seam) | source-verified | Settled | PARTIAL |

**Gates:** Exposed PARTIAL · Reachable/Executed PASS · Effective PASS · Observable PARTIAL · Settled PARTIAL · Repeatable PARTIAL.

**Findings:** GD-02 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
