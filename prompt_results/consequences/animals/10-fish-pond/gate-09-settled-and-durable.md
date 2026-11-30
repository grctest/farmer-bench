# Gate 9 — Settled and durable

Capital, feed, care, aeration, treatment, repair, disposal, sale, liabilities, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full pond lifecycle through the public registry dispatchers | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Dispatchers call `careForFishPond` with validated ration; lien guard derives collateral from lots | `src/farmbench/engine/lender.ts#fishLienSaleGuard` |
| Handler | Single-writer pond updates with idempotent same-day refusals | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Engine mutation | One ledger entry per completed action; finance derived from the posted ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Scheduler/Night caller | Night mortality disposal posts once per Night; structures and ponds updated together | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Persisted state | Unique notice ids prevent duplicate completion hooks from double-posting | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Observation/alert | NAV breakdown reconciles ponds, lots, liabilities, and cash | `src/farmbench/engine/scoring.ts#computeNav` |
| Recovery action | Duplicate care, harvest completion, sale, and replay cannot double-post | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Buyer/disposal gate | Pledged-lot sales blocked until lien release; no caller lotId laundering | `src/farmbench/engine/lender.ts#fishLienSaleGuard` |
| Ledger/NAV settlement | `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` post once | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Pass
Evidence class: source-verified
