# Stage 10 — Resale, auction and NAV

**Entity:** `fuel_tank` / `water_system` · **Verdict: Mostly functional** (FW-05)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `sell_structure`, auction/quote tools | source-verified |
| Handler | `machinery.ts#structureResaleValueAtCondition:424`; `registry/machinery-auction.ts:186`, `quotes.ts:500` | source-verified |
| Engine mutation | `machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477`, `#auctionRealisedGrossCents:1560` | source-verified |
| Ledger / NAV / invariant | `ledger.ts:141`; `scoring.ts:968`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition-driven sale quote live | `machinery.ts:400,424` | source-verified | Effective | PASS |
| Auction from source truth once | `machinery.ts:1560`; handlers | source-verified | Settled | PASS |
| Damaged/flooded worth less | `applyStructureConditionWrite:436` | source-verified | Effective | PASS |
| Disposal removes asset + remaining inventory; NAV counts both | sale handler + `scoreFarmRun:968` | source-verified | Settled | PASS |
| 300000¢ / 500000¢ equal cash realisation | anchor vs haircut basis | source-verified | Observable | FAIL (FW-05) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

**Findings:** FW-05 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
