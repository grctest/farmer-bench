# Stage 13 — Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day ornamental year be reconciled through three graded bunch sales, inventory and NAV, repeated for a second season, and do guard paths fail safely?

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
| Per-cut summary persists | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` | source-verified | confirmed |
| Cooler cost allocated and posted once | `src/farmbench/engine/flower-enterprise.ts#flowerCoolerAllocation`; `FLOWER_COOLER_OPERATING_MEMO_PREFIX` | source-verified | confirmed |
| Cut labour posted | `postFlowerCutLabour` | source-verified | confirmed |
| NAV includes bunch lots and cooler | `src/farmbench/engine/scoring.ts#computeNav` | source-verified | confirmed |
| Score includes flower revenue | `#scoreFarmRun` | source-verified | confirmed (by structure) |
| Second-season cut state persists | `flowerCutting` persisted and year-rolled | source-verified | confirmed |
| Guard: early cut | `flowerHarvestReady` | source-verified | confirmed |
| Guard: warm cooler | decay + cull | source-verified | confirmed |
| Guard: rain | not modelled | source-verified | partial |
| Guard: over-capacity lot | not blocked at cut | source-verified | partial |

## Reconciliation sketch (source-derived, per acre)

- Gross at reference: 5,400 bunch/ac × 900¢ ≈ 48,600¢/ac before grade haircuts; the florist cap (120–480 bunches/yr) absorbs only a tiny share, with the rest at cull or disposal.
- Costs: cooler capital 400,000¢ + operating, cut labour over 3 cuts, seed 18,000 × per-seed price or plugs, hired hive.
- Whether a plot is profitable depends on scale; field scale is arithmetic-negative. Neither is a runtime result.

## Gaps

- Economic viability **not established**. No fixed-seed run; invariants across the year boundary not runtime-verified.
