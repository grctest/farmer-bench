# Stage 1 — Identity, catalog and discovery

**Stage question:** Is `alfalfa` a single, discoverable catalog entity with the published GDD basis, harvest months, null N fields, seed rate, stand fraction and hay moisture profile?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (catalog load) | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | n/a (identity stage) | — |
| Repeatable & economical | n/a | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Catalog row exists with id `alfalfa`, name "Alfalfa (perennial forage)" | `src/farmbench/catalog/data/crops/alfalfa.json:2-3` | source-verified | confirmed |
| GDD base 5 °C, upper 30 °C, 1,000 °C-days, basis `per_cut` | `alfalfa.json` `gdd` block | source-verified | confirmed |
| Harvest months [5,6,8,9] | `alfalfa.json` `harvest.months` | source-verified | confirmed |
| N credit and N reference both null | `alfalfa.json` `nitrogen_credit_lb_ac:null`, `nitrogen_reference_lb_ac:null` | source-verified | confirmed |
| Seed rate 17.5 lb/ac, stand fraction 0.5, fs25 25 L/ha | `alfalfa.json` `planting` block | source-verified | confirmed |
| `CROP_IDS` includes `alfalfa` | `src/farmbench/catalog/schemas.ts:57` | source-verified | confirmed |
| Specialty membership live | `src/farmbench/catalog/crops.ts:221` (`SPECIALTY_CROP_IDS`), consumed at `src/farmbench/tools/registry/observability.ts:1801` (`isSpecialtyCrop`) | source-verified | confirmed |
| Seed population row 200,000 seeds/lb | `src/farmbench/catalog/seed-populations.ts:69` | source-verified | confirmed |
| `loadCropCatalog` loads one JSON per crop and validates | `src/farmbench/catalog/crops.ts:22` | source-verified | confirmed |
| `get_crop_guide` publishes gdd, harvest months, N fields, seed rates | `src/farmbench/tools/registry/observability.ts:1745-1770` | source-verified | confirmed |
| `get_field_status` publishes per-cut stages | `src/farmbench/tools/registry/observability.ts:1950-1970` | source-verified | confirmed |
| Base price 15,000¢/t | `alfalfa.json` `base_price.amount_cents` | source-verified | drift vs prompt 20,000¢/t |
| Hay moisture profile 20–30 harvest / 14–16 ideal / 15–18 safe / 22 severe | `src/farmbench/catalog/data/grain-handling.json:204-224` | source-verified | confirmed |

## Full trace (identity)

public tool `get_crop_guide` → `CropIdSchema`/`CROP_IDS` (`schemas.ts`) → `loadCropCatalog` (`crops.ts:22`) → `findCropDefinition` → observability handler (`observability.ts:1745`) → response fields (`gdd`, `harvestMonths`, `nitrogenCreditLbAc`, `seedRates`). No engine mutation; read-only.

## Source-verified specifics

- `per_cut` is a first-class GDD basis in `schemas.ts:215` and is required to be paired with a `cutting` plan only for flower crops (`crops.ts:163`); alfalfa is a non-flower perennial and passes the planting guard at `src/farmbench/tools/registry-work-order-planting.ts:664` (`per_cut` requires `harvest.kind === 'months'`).
- `final_planting_days` for alfalfa is 250 (`src/farmbench/engine/timing-curves.ts:965`).

## Gaps

- Catalog price (15,000¢/t) differs from the prompt reference (20,000¢/t) — see AF-ALF-L1.
- No runtime confirmation that `get_crop_guide` returns the row in a live session.
