# Stage 1 — Identity, catalog and discovery

**Stage question:** Is `cover_mix` a single discoverable catalog entity with INTERSEED uniqueness, 0/25 °C GDD at 750 °C-days, null price/yield, the 38 lb/ac N credit and 5,000¢/ac service credit, and three seed-population rows?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (catalog load) | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | n/a | — |
| Repeatable & economical | n/a | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Catalog row id `cover_mix`, display name | `src/farmbench/catalog/data/crops/cover_mix.json:2-3` | source-verified | confirmed |
| GDD 0/25 °C, 750 °C-days, basis `season` | `cover_mix.json` `gdd` | source-verified | confirmed |
| `interseed_allowed:true`, unique to this crop | `cover_mix.json:23`; only cover_mix true across `catalog/data/crops/*.json` | source-verified | confirmed |
| Base price null, yield null | `cover_mix.json` `base_price:null`, `yield_ceiling:null` | source-verified | confirmed |
| 38 lb/ac N credit | `cover_mix.json` `nitrogen_credit_lb_ac:38` | source-verified | confirmed |
| 5,000¢/ac service credit | `cover_mix.json` `soil_service_credit_cents_ac:5000`; schema `catalog/schemas.ts:257` | source-verified | confirmed |
| `CROP_IDS` includes it | `src/farmbench/catalog/schemas.ts:58` | source-verified | confirmed |
| Three seed-count rows 18,000/60,000/25,000 | `src/farmbench/catalog/seed-populations.ts:74-76` | source-verified | confirmed |
| 70/16/7 lb/ac blend, 0.6 stand fraction, null fs25 | `cover_mix.json` `planting` | source-verified | confirmed |
| `get_crop_guide` publishes cover-mix bulletin | `src/farmbench/tools/registry/observability.ts:1820-1840` | source-verified | confirmed |
| `get_field_status` exposes coverMix block | `observability.ts:1086-1125` | source-verified | confirmed |

## Full trace (identity)

`get_crop_guide`/`get_field_status` → `CROP_IDS`/`CropIdSchema` (`schemas.ts`) → `loadCropCatalog` (`crops.ts:22`) → `findCropDefinition` → observability handlers (`observability.ts:1820`, `:1086`). Read-only.

## Source-verified specifics

- `interseed_allowed` is the catalog field behind the "INTERSEED" identity, and the planting guard at `src/farmbench/tools/registry-work-order-planting.ts:648-660` refuses an interseed request for any crop that does not publish it.
- `seedPopulationForCrop` validates the 70/16/7 blend against the 1,000,000–5,000,000 seeds/ac band in `SEED_POPULATION_BANDS.cover_mix` (`seed-populations.ts:127`).

## Gaps

- The catalog GDD `basis` is `season`, not a cover-specific basis; downstream cover stages use `coverMixGddFraction` rather than the catalog basis.
- No runtime probe.
