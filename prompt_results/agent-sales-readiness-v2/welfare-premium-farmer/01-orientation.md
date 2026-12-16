# Stage 1 — Orientation

**Question:** does `buildObservation` show welfare score, the 65/50 thresholds
and sale terms before marketing?

## What the source shows

- `src/farmbench/engine/observe-views.ts#herdDetailView` carries `welfare.band` into each herd record of `HerdObservation` (`observe.ts#HerdDetailView`).
- `src/farmbench/engine/livestock-welfare.ts#welfareBand` publishes the band names (excellent ≥85, good ≥65, acceptable ≥50, poor ≥30, else cruel), and `#herdWelfare` returns `meetsMinimumStandard`, `premiumMultiplier` and the component breakdown.
- `get_herd_status` (`tools/registry/foundation.ts#foundationToolEntries`) exposes the herd records with paging; `manage_livestock action=inspect` gives the full herd report.
- Sale terms are in the `sell_product`/`send_to_processing` results (welfare multiplier, acceptance reasons).
- `get_livestock_guide` explains the lifecycle verbs.

## Verdict

**Works with a minor gap (F1, Low).** The band is shown but the numeric 65/50 thresholds are not necessarily printed beside it; the agent sees `good`/`acceptable` labels rather than the cut points.

## Fix

Publish `premiumFloor: 65` and `minimumStandard: 50` with the band in the herd detail.

## Evidence

Source-verified: `engine/livestock-welfare.ts#welfareBand`, `#herdWelfare`;
`engine/observe-views.ts#herdDetailView`.
