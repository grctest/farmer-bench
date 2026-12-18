# Stage 1 - Orientation

**Question:** does `buildObservation` surface saleable young-stock animals and their catalog product ids?

## What the docs say

- [[livestock#Herds]]: `get_herd_status` publishes ledger-derived care ages, and herd detail carries health, feed, products, withdrawal, capacity and poultry batches.
- [[tools#Observations]]: `buildObservation` projects fields, herds, alerts, deadlines, notices and postings into one `Observation`; advisory slices are labelled with an `ObservationBasis`.
- [[agent-memory#Agent memory]]: the observation is the agent's only per-round truth, so anything not surfaced there must be discovered by a tool call.

## What the code does

- `HerdObservation` is a narrow pick of `HerdState`: `id`, `speciesId`, `head`, health, feed, water, `avgWeightKg`, lactation, tank temperature, `shelterKind` and `daysSinceBirth` (`src/farmbench/engine/observe.ts:1402-1418`). It has no `weanedHead`, `sowHead`, `weanedCalfProductId` or wean-readiness field.
- `HerdDetailView` is a further pick from `HerdObservation` (`src/farmbench/engine/observe.ts:1631-1663`), so it cannot add a field the herd record does not carry.
- The only young-stock number in observation is a farm-wide total: `weanedHeadPremiumCents` from `totalWeanedHeadPremiumCents(state.livestock, state.inventory)` (`src/farmbench/engine/observe.ts:657`, returned at `:716`).
- `get_herd_status` publishes `daysSinceBirth` under its `newborn` block (`src/farmbench/tools/registry/foundation.ts:641`) but not the weaned count or product id.
- The profit-opportunity catalog surfaces the herd-product lever as `manage_livestock` and the processing lever as `send_to_processing` (`src/farmbench/engine/profit-opportunities.ts:143-146`, `:167-170`); there is no wean -> process -> `sell_product` young-stock lever.

## Assessment

**Works:** herds, head, weight, health and days-since-birth are readable; the farm-wide weaned premium is visible in the observation tail; saleable inventory lots are listed (stage 6 of `buildSalesObservationSlices`, see 08).

**Broken or missing for an AI agent:**
- No per-herd `weanedHead`, no `weanedCalfProductId`, no wean-ready flag and no "calves at weaning weight" alert. The agent sees a lump premium but cannot tell which herd or head earned it, or which catalog product a species would produce.
- The catalog product id appears only inside a *refusal* payload (`weanedCalfProductId` on the sale gate, `src/farmbench/engine/livestock-sale-gate.ts:488-492`), i.e. after the agent already attempted something.
- The one processing opportunity points at `send_to_processing`, not at the wean/`process_livestock`/`sell_product` chain.

**Fix:** add `weanedHead`, `weanedCalfProductId`, `sowHead` and a wean-gate readiness object (eligible/reason/minAge/minWeight) to `HerdObservation` and `HerdDetailView`, raise a `WEAN_READY` alert naming `manage_livestock action:wean`, and split the herd-product profit lever into feed/care, wean, process and sell. All values already exist in state or are computed by `weanEligibility`.

**Evidence:** source-verified.
