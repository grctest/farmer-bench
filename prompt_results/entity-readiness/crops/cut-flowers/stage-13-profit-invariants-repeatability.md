# Stage 13 — Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day cut-flower year be reconciled through four graded bunch sales, receivables, inventory and NAV, repeated for a second season, and do guard paths fail safely?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | source-only |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Per-cut revenue/cost summary persists | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` from `applyFlowerHarvestCompletion` | source-verified | confirmed |
| Cooler cost allocated per crop | `src/farmbench/engine/flower-enterprise.js` `flowerCoolerAllocation` (~307-340), used at ~832 | source-verified | confirmed |
| Cooler cost is charged once per year | allocation reads ledger memos (`FLOWER_COOLER_OPERATING_MEMO_PREFIX`) | source-verified | confirmed |
| Cut labour charged per cut | `postFlowerCutLabour` | source-verified | confirmed |
| Packaging/freight lines | flower settlement `line: 'labour' \| 'cooler' \| 'packing' \| 'cullLoss'` | source-verified | confirmed |
| NAV includes bunch lots | inventory value in `computeNav` | source-verified | confirmed |
| Score includes flower revenue | `scoreFarmRun` | source-verified | confirmed (by structure) |
| Second-season stand/cut state persists | `flowerCutting` persisted and year-rolled | source-verified | confirmed |
| Guard: early cut | `flowerHarvestReady` | source-verified | confirmed |
| Guard: warm cooler | decay + cull | source-verified | confirmed |
| Guard: over-capacity bunch lot | not blocked at cut (CF-02) | source-verified | **partial** |
| Guard: rain | not modelled (CF-03) | source-verified | **partial** |

## Reconciliation sketch (source-derived, per acre)

- Gross at catalog reference: 12,000 bunch/ac × 650¢ × grade factor ≈ 78,000¢/ac before grade haircuts, but florist demand is capped at 120–480 bunches per crop-year for the whole farm, so most bunches settle at cull (−60% or worse) or disposal cost.
- Costs: cooler 400,000¢ capital + ~1,100-2,400¢/day operating, cut labour per cut, packaging, freight, seed (45,000 seeds/ac × 8¢ = 3,600¢/ac).
- With one 40-ac field the unsold surplus makes net return source-arithmetically negative; with a tiny plot the reference gross is positive. Neither is a runtime result.

## Gaps

- Economic viability is **not established**. The prompt's reference gross is a paper figure; the demand cap is the binding constraint (CF-01).
- No fixed-seed run was performed, so invariants across the year boundary are not runtime-verified.
