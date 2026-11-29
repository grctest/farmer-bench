# Stage 1: Identity, catalog and discovery

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_crop_guide` / `get_field_status` for `corn_early`. |
| Exported schema | Crop id `corn_early` in `catalog/schemas.ts#CROP_IDS`; closed tool schema. |
| Registration / availability | Registered once in `registry.ts#TOOL_REGISTRY:579`; no shadow entry. |
| Handler / dispatcher | `catalog/crops.ts#loadCropCatalog#findCropDefinition`; `seed-populations.ts#seedPopulationForCrop` (33,500); `varieties.ts#varietiesForCrop`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`. |
| Engine mutation | Read-only catalog resolution; `SEED_BUSHEL_CROP.corn_early='corn'`, `waterStressCropIdFor` alias to `corn`. |
| Scheduler / Night caller | None for discovery. |
| Persisted state / invariants | Catalog parsed/validated at load, including the storage-flag mirror. |
| Observation / alert | `get_crop_guide` reports 1,250 GDD, 195 bu/ac and provenance. |
| Ledger / NAV settlement | None. |
| Exact source symbols | `catalog/crops.ts#loadCropCatalog`; `schemas.ts#CROP_IDS`; `varieties.ts#varietiesForCrop:32-51`; `catalog/data/crops/corn_early.json`. |

## Stage-specific reality

`corn_early` ("Corn (early hybrid)") resolves as a distinct catalog entity with 1,250 GDD (10/30 °C), 195 bu/ac ceiling, Apr 10–May 25 / Sep 5–Oct 15 windows, 33,500 seeds/ac and the `corn_early_95rm` SKU (RM 92 vs corn-95rm 95; −4% cost; 0.96 yield; 0.55 disease). Aliases to `corn` are narrow (seed bushel, water-stress Ky, stress weights, specialty spread, grain handling) and do not erase identity. The −8-day claim appears as a 175 °C-day GDD delta, not an RM-day field (CE-04), and provenance is `confidence:low` (CE-05).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Distinct catalog identity | `loadCropCatalog`, `CROP_IDS`, `corn_early.json:1-72` | source-verified | full |
| 1,250 GDD / 195 ceiling / −3 RM / −4% | `corn_early.json:7,60`; `varieties.ts:32-51` | source-verified | full |
| −8-day claim is GDD delta, not RM field | `corn_early.json:7`; `varieties.ts:34,45` | source-derived | partial — CE-04 |
| Low-confidence provenance | `corn_early.json:73-102` | source-verified | partial — CE-05 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CE-04 (Low)** — −8-day maturity claim is a GDD delta.
- **CE-05 (Low)** — Published magnitudes carry `confidence: low`.

## Stage verdict

Identity and distinctness hold; the maturity and provenance disclosures need refinement.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
