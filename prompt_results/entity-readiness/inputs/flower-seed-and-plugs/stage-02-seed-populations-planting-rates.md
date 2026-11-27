# Stage 2 — Seed populations and planting rates

**Gate result:** Exposed ✓ (generic population helpers) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-01, SEED-02).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Crop development`, `lat.md/catalog-domains.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Seed counts per crop are catalog rows; sunflower (oilseed) is 6,000 seeds/lb | `catalog/seed-populations.ts#SEED_COUNT_ROWS:68-86` (sunflower `:84`) | source-verified | Exposed ✓ (oilseed) |
| Population bands are keyed by `CropId`; sunflower band 12k–40k/ac | `seed-populations.ts#SEED_POPULATION_BANDS:105-173` (sunflower `:163-167`) | source-verified | Effective ✓ (oilseed) |
| `seedRateSeedsPerAcre`/`seedPopulationForCrop` resolve rates from metadata | `seed-populations.ts#seedRateSeedsPerAcre:193-206`, `#seedPopulationForCrop:214-234` | source-verified | Effective (generic) |
| No flower count/band/variety rows | `seed-populations.ts:68-173`; `engine/varieties.ts#VARIETIES:29`, `#varietiesForCrop:189`, `#rankVarieties:197` | source-verified | **Reachable ✗** (SEED-02) |
| `createCropStand` seeds population/GDD from a resolved catalog row | `phenology.ts#createCropStand:293-345`; `crop-completion.ts:1001-1008` | source-verified | Effective ✗ (flower) |
| A "seeds per plug tray" figure has no schema or row | `catalog/schemas.ts` seed-rate schema; `catalog/data/crops/` | source-verified | Exposed ✗ (SEED-03) |
| `assertSeedPopulations` rejects unestablishable rates at load time | `crops.ts#parseCropCatalog:102`; `seed-populations.ts` | source-verified | Effective ✓ (generic) |

## Full trace

- **Public tool / action + schema.** `order_input`, `plant_field`, `get_crop_guide`; no flower-specific population tool. Schemas at `tools/registry.ts:802` / `tools/input-schema-fallbacks.ts:881`.
- **Registration / availability predicate.** `registry.ts:714`; a flower plant order needs a catalog-valid crop id (`CropIdSchema:70`) and a seed lot (`input-market.ts:1297`) — both absent.
- **Handler.** `crop-completion.ts#applyCropWorkOrderCompletion:2394` resolves `seedPopulationForCrop`/`planterPopulationFactor` (`:1001`) and calls `createCropStand:293`. No flower row → no stand.
- **Engine mutation.** Generic stand persists `populationFactor`/`targetPlantsPerAcre`; no flower stand to mutate.
- **Scheduler / Night caller.** `scheduler/index.ts:234`; `agronomy.ts:775` for existing stands.
- **Persisted state and invariants.** Stand population validated at `state/invariants.ts:830`; no flower stand.
- **Observation / alert.** `observe-views.ts#projectFieldBlocks:1589` publishes population for existing stands; no flower population.
- **Ledger / NAV settlement.** Seed cost posts at planting for known crops (`registry-work-order-planting.ts#postPlantingSeedExpense:381`); no flower stand.
- **Exact symbols.** `seed-populations.ts:68,105,193,214`; `varieties.ts:29,189,197`; `phenology.ts:293`; `crop-completion.ts:1001,2394`; `crops.ts:102`.

## Defects

SEED-02 (Critical): no population/variety row reaches a flower stand. SEED-03 (High): no plugs-per-tray figure or classification.
