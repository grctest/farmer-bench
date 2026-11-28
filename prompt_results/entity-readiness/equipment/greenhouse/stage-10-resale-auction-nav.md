# Stage 10 — Resale, auction and NAV

**Entity:** greenhouse seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `sell_structure` (protected structures), auction/quote tools | source-verified |
| Handler | `machinery.ts#structureResaleValueAtCondition:424`; `registry/machinery-auction.ts:186`, `quotes.ts:500` | source-verified |
| Engine mutation | `machinery.ts#resaleValueAtCondition:400`, `#auctionRealisedGrossCents:1560` | source-verified |
| Seam disposal (fixed) | `disableGreenhouseClimate:124` clears seam via `clearProtectedStructureSeams` | source-verified |
| Ledger / NAV / invariant | `ledger.ts:141`; `scoring.ts:968`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Structures sell by condition-driven truth | `machinery.ts:400,424` | source-verified | Effective | PASS |
| Auction from source truth once | `machinery.ts:1560` | source-verified | Settled | PASS |
| Storm-damaged structure worth less | `applyStructureConditionWrite:436` | source-verified | Effective | PASS |
| Disposal removes structure; seam cleared via distinct path | `greenhouse-climate.ts:124` (**fixed**) | source-verified | Settled | PASS |
| Seam cannot be sold as a structure | `field.greenhouseClimate` not in STRUCTURES + invariant | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
