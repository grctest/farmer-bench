# Stage 1 — Orientation

**Question:** does `buildObservation` surface components, SCC tier, grade and
cold-chain status before sale?

## What the source shows

- `src/farmbench/engine/observe.ts#buildObservation` publishes herd records with the `HerdDetailView` projection (`observe-views.ts#herdDetailView`), including health, product units, welfare band, withdrawal and capacity; the dairy desk reads tank temperature, dump share, lactation, SCC and mastitis.
- `get_herd_status` (`tools/registry/foundation.ts#foundationToolEntries`) returns herd SCC, health and product state with paging.
- `get_species_status` / `manage_dairy status` expose tank temperature and dump state; `get_food_safety_status` (`tools/registry/w3-read-tools.ts#w3ReadToolEntries`) exposes withdrawal and lot holds.
- `get_inventory` shows milk lots with their persisted component snapshots.
- Milk check terms come from `sellLivestockProduct`'s result (component multiplier, SCC discount, net multiplier, grade, spoilage shares).

## Verdict

**Works.** The agent can see the quality inputs before selling. No gap.

## Evidence

Source-verified: `engine/observe-views.ts#herdDetailView`,
`tools/registry/foundation.ts#foundationToolEntries`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
