# Stage 1 — Identity, catalog and discovery

**Stage question:** Is `pumpkin` a first-class catalog entity with its window, stages, seed, produce profile, pollination flag, contract gating and final-planting deadline exposed to the agent through the public tools?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `get_crop_guide` / `get_field_status` registered; catalog row loaded |
| Reachable | PASS | source-verified | `CROP_IDS` includes `pumpkin`; no phase/domain lock on discovery |
| Executed | PARTIAL (not re-probed) | source-verified | guide/status handlers read the catalog and stand directly |
| Effective | PASS | source-verified | window/stages/final day/produce profile/contract note published |
| Observable & recoverable | PASS | source-verified | unknown crop returns a stable error; guide lists enabling tools |
| Settled & durable | N/A | source-verified | read-only discovery; no state mutation |
| Repeatable & economical | PASS (source) | source-verified | pure read, no RNG or cash path |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog ID `pumpkin` is a known crop id | `src/farmbench/catalog/schemas.ts:52` (`CROP_IDS`) | source-verified | PASS |
| Catalog loads the pumpkin row | `src/farmbench/catalog/crops.ts:18` (`loadCropCatalog`), `src/farmbench/catalog/data/crops/pumpkin.json` | source-verified | PASS |
| Lookup by id exists | `src/farmbench/catalog/crops.ts:231` (`findCropDefinition`) | source-verified | PASS |
| Seed population 1.5 lb/ac × 3,500 seeds/lb = 5,250 seeds/ac | `src/farmbench/catalog/data/crops/pumpkin.json` (`planting.seed_rates`), `src/farmbench/catalog/seed-populations.ts:80`, `:143`, `:229` (`seedPopulationForCrop`) | source-verified | PASS (5,250 inside the 2,500–12,000 band) |
| `pollination_dependent` flag agrees with `pollination_effect: strong` | `src/farmbench/catalog/loader.ts:488-492` | source-verified | PASS |
| Strongest pollination sensitivity in the table | `src/farmbench/engine/bees.ts:603-609`, `:627` | source-verified | PASS (strong = 1) |
| Pumpkin is in `CONTRACT_GATED_CROPS` | `src/farmbench/engine/timing-curves.ts:1044`, `:1066` | source-verified | PASS |
| Final planting day 160 | `src/farmbench/engine/timing-curves.ts:967` (`FINAL_PLANTING_DAYS`) | source-verified | PASS |
| Produce handling profile (fruit water 85–90%, hold 80–85%, 10–13 °C, 70–75% RH, 168–336 h, chilling note) | `src/farmbench/catalog/data/grain-handling.json` (`crop_id: pumpkin`, `handling_class: produce`) | source-verified | PASS |
| Guide publishes pumpkin stage aliases | `src/farmbench/tools/registry/observability.ts:1985-1986` | source-verified | PASS |

## Trace

`get_crop_guide` / `get_field_status` (TOOL_REGISTRY, read-only) → `exportToolSchemas` provider-visible schema → handler in `tools/registry/observability.ts` → reads `context.catalog.crops.crops` and `field.cropStand` → no engine mutation, no Night/scheduler caller → observation fields (`harvestWindowRunDays`, `stages`, `finalPlantingRunDay`, `contractSettlement`, `predictedFloweringDay`, `pollination`) → no ledger/NAV → no invariant beyond schema.

## Source-verified specifics

- Catalog identity, display name `Pumpkins`, GDD 10/32 °C to 1,100 °C-days, planting May 10–Jun 10 (optimum May 15–30), harvest Oct 1–20, yield ceiling 25,000 lb/ac, base price 4¢/lb, N reference 100 lb/ac (`catalog/data/crops/pumpkin.json`).
- The produce profile is a real `handling_class: produce` row, not a grain default (`grain-handling.json`).
- `get_crop_guide` publishes the catalog window, stages, soil-temperature gate source and the contract settlement note (`observability.ts:1920-1938`).

## Gaps

- The elevator market channel lists `pumpkin` (`catalog/data/markets/markets.json:29`) even though `haul_load` refuses non-`bu` lots (`tools/registry/logistics.ts:963`). Discovery advertises an outlet that cannot be reached with a pumpkin lot (Low; recorded in stage 10).
- Discovery is `pumpkin`-specific but no separate pumpkin tool exists; everything rides shared tools. That is by design, not a defect.
