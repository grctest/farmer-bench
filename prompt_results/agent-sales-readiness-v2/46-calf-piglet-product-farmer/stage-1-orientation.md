# Stage 1 - Orientation

Question: does `buildObservation` surface saleable young-stock animals and their catalog product ids?

## What works

- Herd records are published through `HerdObservation` / `HerdDetailView` (`src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts#herdDetailView`), including health, feed reserve, breeding status, calving due, withdrawal and capacity - the state an agent needs before deciding to wean.
- The observation tail publishes an aggregate `weanedHeadPremiumCents` (`src/farmbench/engine/observe.ts:605-637`) sourced from `totalWeanedHeadPremiumCents(state.livestock, state.inventory)`, so the agent can see that recorded weaned head carries value.
- The weaning tool response itself names the sale product: `weanFollowup` returns `productId`, `weanedHead`, `premiumCents`, the eligibility gate and `saleProductId` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1465-1560`).

## What is broken or missing

- **No per-herd young-stock readout in observation.** The herd detail does not carry `weanedHead`, weaning age/weight readiness or `weanedCalfProductId`; only the farm-wide premium aggregate appears. An agent that has not just called `wean` cannot tell which herd has saleable young stock or which product id applies without probing `wean` and reading a `WEAN_NOT_READY` error. See FB-46-02.
- Observation surfaces no inventory-lot view of the graded young-stock lot before sale; the agent must infer it from the processing response (`lotId`).

## Fix

Extend `HerdDetailView`/`herdDetailView` with `weanedHead`, `weanedCalfProductId` (from `weanedSaleProductId`) and the `weanEligibility` verdict (age, weight, min thresholds) so the orientation surface matches what the tools already compute. These are pure reads of persisted state.
