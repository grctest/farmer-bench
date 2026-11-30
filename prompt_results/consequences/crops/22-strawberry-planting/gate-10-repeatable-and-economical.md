# Gate 10 — Repeatable and economical (strawberry)

A second season reaches terminal state without harness faults, but the economics rest on a provisional estimate and an omission (skipped harvest) that costs nothing.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year-2 prune/thin/harvest/sell/remove sequence uses the same tools with the same schemas; no season-specific tooling | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | Year-indexed guards (`lastPruneYearIndex`, yield-history year keys) re-arm cleanly each season | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#recordBlockYield` |
| Handler | Biennial term activates only with >= 2 non-advisory records, so season 2 is the first year it can bite | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Engine mutation | Second harvest mints `FRUIT-<fieldId>-<year2>`; history slices to the last 4, bounding growth | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#MAX_BLOCK_YIELD_HISTORY` |
| Scheduler/Night caller | Alerts re-arm for the new year (`nextOpenYearIndex: yearIndex + 1` when late); Night observation continues | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Persisted state | Structure wear compounds; cash/ledger append; no season-2 reset of any seam | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Observation/alert | `perennialBlockView` age/years-to-bearing advance; pre-commitment provisional disclosure unchanged | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` |
| Recovery action | Support cost is explicit and separate: prune 12,000¢/ac + thin 18,000¢/ac + 2+2 owner hours per season, charged yearly | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` |
| Buyer/disposal gate | Season-2 lot carries the same provisional haircut; lien/INVALID_SALE guards unchanged | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` |
| Ledger/NAV settlement | Terminal NAV via `terminalNavAssessment`; establishment (600,000¢/ac) is repayable in one bearing year only because of the provisional yield/price | `src/farmbench/engine/scoring.ts#computeNav` (committed-artifact reference for terminal accounting) |

Economics caveat: the one-year payback depends on `FAST_BEARING_PERENNIAL_PROVISIONAL`
plan estimates (14,000 lb/ac at 110¢/lb pre-haircut), disclosed but unverified; and a
grower who skips harvest entirely pays no penalty, which flatters neglect economics.
Support-cost reporting is separate from viability in every gate file above.

Verdict: **Partially functional** (repeatable: yes; economical: provisional, with a free-neglect gap)

Evidence class: source-verified for mechanics; committed-artifact for the provisional economics caveat
