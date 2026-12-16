# Stage 7 — Evidence

Question: compare cash, receivables and standing across the two runs to prove the seam changes
outcomes.

## What works

- **source-verified** With enforcement active (`enforceDelivery: true`), the sale either refuses, books, or settles through the elevator path, which charges freight, handling, drying, queue idle cost and grade dockage (`logistics.ts:1915-1975`) and updates buyer standing.
- **source-verified** Without enforcement, `sell_spot` settles directly at the destination quote with the spot friction only (`markets-tool-sell-spot.ts:461`, `:790-825`), so the cash delta between the two modes is exactly the delivery cost set plus any price/basis difference from the ranked destination.
- **source-verified** Standing differs: the delivered path records the sale against the ranked buyer and a missed window can cut standing; the direct path records against `deliveryDest` = first ranked buyer or the lot's storage structure (`:321-325`).

## What is missing for an evidence claim

- **source-verified** No runtime probe was executed here, so the seeded comparison is a code-level expectation, not an observed figure.
- **source-verified** There is no committed paired lens for enforce-vs-direct in the lifecycle drivers.

Fix: add a paired lens (`delivery_enforced` vs `direct_settle`) with cash and standing metrics.
