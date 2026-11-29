# Stage 1: Identity, catalog and discovery

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_crop_guide` / `get_field_status` for `corn`. |
| Exported schema | Crop id `corn` in `catalog/schemas.ts#CROP_IDS`; closed tool schema admits crop/field ids. |
| Registration / availability | Tools registered once in `registry.ts#TOOL_REGISTRY:579`; no shadow entry. |
| Handler / dispatcher | `catalog/crops.ts#loadCropCatalog`/`#findCropDefinition:231`; `seed-populations.ts#seedPopulationForCrop`; `varieties.ts#varietiesForCrop`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`. |
| Engine mutation | Read-only catalog resolution. |
| Scheduler / Night caller | None for discovery. |
| Persisted state / invariants | Catalog parsed/validated at load; `parseCropCatalog` enforces contracts (:133-140). |
| Observation / alert | `get_crop_guide` returns window, stages, forecast and provenance. |
| Ledger / NAV settlement | None. |
| Exact source symbols | `catalog/crops.ts#loadCropCatalog#findCropDefinition`; `schemas.ts#CROP_IDS`; `seed-populations.ts#seedPopulationForCrop`; `varieties.ts#varietiesForCrop`. |

## Stage-specific reality

`corn` resolves as a distinct catalog entity ("Corn (field)") with its own seed rate, stage windows and 1,425 GDD ceiling. `corn_early`, the `corn-95rm/105rm/115rm` varieties and the `ip_corn` programme are distinct choices, not aliases that collapse into `corn`; the aliases (`SEED_BUSHEL_CROP`, `waterStressCropIdFor`) are narrow and agronomically scoped. Published magnitudes carry `confidence:low` provenance (CR-08).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| `corn` loads distinctly | `loadCropCatalog`, `CROP_IDS` | source-verified | full |
| Varieties/SKU/ip_corn distinct | `seedPopulationForCrop`, `varietiesForCrop`, `SPECIALTY_PROGRAMME_TERMS` | source-verified | full |
| Low-confidence provenance | `corn.json:73-102` | source-verified | partial — CR-08 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CR-08 (Low)** — Published magnitudes carry `confidence: low` provenance.

## Stage verdict

Identity and discovery are complete; provenance should remain surfaced.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
