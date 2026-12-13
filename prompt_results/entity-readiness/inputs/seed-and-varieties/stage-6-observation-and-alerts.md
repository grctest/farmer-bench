# Stage 6: Observation and alerts

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Inventory | `get_inventory` paged read; seed lots carry germination/vigor/storage metadata; `pendingInputs` lists undelivered seed orders (`lat.md/tools.md#Observations`). | source-verified |
| Population guidance | `get_seed_population_guide` publishes the crop band and planted/final-stand guardrails (`src/farmbench/tools/registry/w3-read-tools.ts:351-381`). | source-verified |
| Variety listing | `get_crop_guide` and the crop-guide tool publish crop mechanics and varieties from the catalog (`src/farmbench/tools/registry/observability.ts:1810`). | source-verified |
| Variety ranking | The observation ranks engine and catalog varieties from remaining GDD and seeded frost risk (`src/farmbench/tools/registry/observe.ts:1628`; `src/farmbench/engine/varieties.ts:279-327`). | source-verified |
| Alerts | Refugeless trait-seed orders raise a `SEED_REFUGE_SHORTFALL` notice and refuge gates return enabling tools (`src/farmbench/engine/input-market.ts#seedOrderRefugeCheck`; `src/farmbench/tools/registry/inputs.ts`). | source-verified |
| Ignored args | Declared but unread args are echoed (`src/farmbench/tools/registry-work-order-planting.ts:2199`). | source-verified |

## Trace

- Public reads: `get_inventory`, `get_seed_population_guide`, `get_crop_guide`, `get_field_status`, `get_observation`.
- Producers: `seedPopulationForCrop` (`src/farmbench/catalog/seed-populations.ts:229-265`), `rankVarietiesCanonical` (`src/farmbench/engine/varieties.ts:279-327`).
- Persisted source: inventory lots, crop catalog, stand state.

## Findings

None at this stage. Out-of-band rates are disclosed as warnings and the guide is the read-side authority.

## Stage verdict

**Pass.**
