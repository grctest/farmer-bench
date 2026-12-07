# Stage 1 – Identity, catalog and discovery

**Stage question:** Does `sorghum` exist once, with the documented identity, seed population, GDD basis, stubble/storage flags, price and drought-hedge curve?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – `CROP_IDS` includes it; catalog loads it | source-verified |
| Reachable | Pass – `findCropDefinition`/`get_crop_guide`/`get_field_status` resolve it | source-verified |
| Executed | Pass – no alias collapses it into corn | source-verified |
| Effective | Pass – 70,000 seeds/ac, 10/38/1300 GDD, 110 bu/ac, 450¢/bu | source-verified |
| Observable & recoverable | Pass – guide/status expose window and stages | source-verified |
| Settled & durable | N/A at this stage | — |
| Repeatable & economical | N/A at this stage | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Catalog id/display name | `src/farmbench/catalog/data/crops/sorghum.json:2-3` | SV | `sorghum` / "Sorghum (millet)" |
| `CROP_IDS` includes sorghum | `src/farmbench/catalog/schemas.ts:43-49` | SV | present |
| Storage-sensitive set includes sorghum | `src/farmbench/catalog/crops.ts:250-257` | SV | present |
| Seeding 70,000 seeds/ac | `catalog/data/crops/sorghum.json:33-38`; `seed-populations.ts:229-265` reads `seeds/ac` directly | SV | planted = 70,000 |
| Final stand fraction 0.85 | `sorghum.json:39` | SV | applied |
| GDD base/upper/target 10/38/1300 | `sorghum.json:4-10`; `crop-zones.ts:142,161` | SV | consistent |
| Stubble + storage flags | `sorghum.json:72` | SV | `stubble_crop`, `storage_sensitive` |
| Yield ceiling 110 bu/ac, price 450¢/bu, N ref 100 | `sorghum.json:59-68,103` | SV | as documented |
| Explicit Ky entry 0.65 | `yield.ts:195-217`; `waterStressCropIdFor` `yield.ts:233` | SV | **entry exists** |
| Variety | `engine/varieties.ts:124-127` (`sorghum-1300gdd`) | SV | present |

## Trace

public `get_crop_guide` → `findCropDefinition(catalog.crops, 'sorghum')` (`tools/registry/observability.ts`) → catalog JSON → guide publishes window/stages/forecast. Seed population path: `seedPopulationForCrop` (`seed-populations.ts:229`) sums `seedRateSeedsPerAcre` over `planting.seed_rates`; a `seeds/ac` rate returns its quantity verbatim (`seed-populations.ts:211`), so the 15,000 seeds/lb count row is not used for population.

## Source-verified specifics

- The prompt's "no `WATER_STRESS_KY` entry" premise is stale: sorghum has an explicit `{ overall: 0.65 }`. `lat.md/crops.md:47` documents "sorghum uses Ky 0.65".
- The 0.65 is deliberately shallower than corn's 1.3 overall / 1.5 flowering, so the drought hedge is explicit rather than emergent.

## Gaps

- Prompt/implementation drift on the Ky entry (Low, `findings-and-fixes.md` SOR-01). No capability gap.
