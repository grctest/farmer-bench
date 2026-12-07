# Stage 1 — Identity, catalog and discovery

**Stage question:** Is `dry_bean` a first-class catalog entity with its window, stages, seed population, `storage_sensitive` flag, 60 lb/bu grain profile and 170-day final planting date exposed to the agent?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `get_crop_guide` / `get_field_status` registered |
| Reachable | PASS | source-verified | `CROP_IDS` includes `dry_bean`; catalog loads |
| Executed | PARTIAL (not re-probed) | source-verified | read-only handlers |
| Effective | PASS | source-verified | window/stages/final day/profile/aliases published |
| Observable & recoverable | PASS | source-verified | unknown-crop error; guide lists enabling tools |
| Settled & durable | N/A | source-verified | read-only |
| Repeatable & economical | PASS (source) | source-verified | pure read |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| `dry_bean` is a known crop id | `src/farmbench/catalog/schemas.ts:53` (`CROP_IDS`) | source-verified | PASS |
| Catalog row loads | `src/farmbench/catalog/crops.ts:18`; `catalog/data/crops/dry_bean.json` | source-verified | PASS |
| Seed population 105,000 seeds/ac and 0.875 final stand | `catalog/data/crops/dry_bean.json` (`seed_rates`, `typical_final_stand_fraction`); `catalog/seed-populations.ts:77`, `:132` | source-verified | PASS (105,000 inside the 60,000–180,000 band) |
| `storage_sensitive` flag mirrors the engine set | `catalog/data/crops/dry_bean.json:72`; `catalog/crops.ts:250-266`; `catalog/loader.ts:135-138` | source-verified | PASS |
| Grain profile 16–22% harvest, 15–16 ideal, 15 safe, 60 lb/bu, 22% severe | `catalog/data/grain-handling.json` (dry_bean row); `engine/crop-quality.ts:2195` (`DRY_BEAN_SEVERE_MOISTURE_PCT`) | source-verified | PASS |
| Final planting day 170 | `engine/timing-curves.ts:966` | source-verified | PASS |
| Stage aliases published | `tools/registry/observability.ts:1985-1986`; `lat.md/tool-domains.md:29-31` | source-verified | PASS |
| Specialty crop identity | `catalog/crops.ts:215-227` (`SPECIALTY_CROP_IDS`) | source-verified | PASS |

## Trace

`get_crop_guide` / `get_field_status` → registry schema → `tools/registry/observability.ts` handler → reads catalog row and stand → no mutation → observation (`stages`, `harvestWindowRunDays`, `finalPlantingRunDay`, `contractSettlement`, `sclerotiniaPressure`, `predictedFloweringDay`) → no ledger/NAV → schema-only invariants.

## Source-verified specifics

- GDD 10/30 °C to 1,100 °C-days, no vernalization (`catalog/data/crops/dry_bean.json`).
- Planting May 15–Jun 20 (optimum May 25–Jun 5), harvest Sep 20–Oct 20.
- N reference 40 lb/ac, base price 35¢/lb, yield ceiling 2,000 lb/ac.
- `pollination_effect` is `null` and the flag set is `["storage_sensitive"]`.

## Gaps

- None in identity. (The elevator channel advertises dry bean but `haul_load` refuses non-`bu` lots is recorded in stage 10 as a Low discovery/outlet mismatch.)
