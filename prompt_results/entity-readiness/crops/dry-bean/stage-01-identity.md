# Stage 1 — Identity, catalog and discovery

**Result: fully functional.** Evidence class: source-verified (static). No runtime probe.

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `dry_bean` is exactly one member of `CROP_IDS`; catalog JSON present; `get_crop_guide` / `get_field_status` registered once. |
| Reachable | pass | `findCropDefinition` resolves `dry_bean` from `context.catalog.crops` with no hidden prerequisite. |
| Executed | pass | `invokeTool` → `findCropDefinition` → catalog read; no caller id can widen the closed `CropId` union. |
| Effective | pass | Catalog identity (flag, seed rate, GDD, price) reaches guide, planting, storage and settlement branches. |
| Observable/recoverable | pass | `get_crop_guide` publishes name, window, stages, GDD, price, flag, handling profile. |
| Settled/durable | pass | Catalog is loaded once at boot; no per-tick mutation of crop definition. |
| Repeatable/economical | pass (source) | Identity is immutable; no money path here. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `get_crop_guide({crop:'dry_bean'})`; accepts `crop`/`crop_id`/`cropId`; read-only, phase `*`, domain `observe` | `tools/registry/observability.ts:1674–1683`; schema aliases `tools/input-schema-fallbacks.json` | source-verified |
| Registration/availability predicate | one registry entry; `isAgentAdmitted` (no placeholder, agentSafe), `availableToolsForState` domain/state filters | `tools/registry.ts:844–917, 962–969, 1054–1088` | source-verified |
| Handler | `findCropDefinition(context.catalog.crops, 'dry_bean')` | `catalog/crops.ts:236`; `observability.ts:1683–1686` | source-verified |
| Engine mutation | none (read-only); catalog object loaded/validated at boot | `catalog/crops.ts#loadCropCatalog:19`; `catalog/loader.ts:258` | source-verified |
| Scheduler/Night caller | none; static reference data | — | source-verified |
| Persisted state/invariants | `CROP_IDS` order ↔ JSON filename ↔ registry key; `storage_sensitive` flag mirrored by `STORAGE_SENSITIVE_CROP_IDS` | `catalog/schemas.ts:44–62`; `catalog/crops.ts:135–139, 256–271` | source-verified |
| Observation/alert | name, planting/harvest windows, stages, GDD, yield ceiling, `storageSensitive`, handling profile, `sharedPathogenNote` for dry bean | `observability.ts:1688–1770, 1821–1860, 1921–1984` | source-verified |
| Ledger/NAV settlement | none at discovery; `advisoryEconomics` explicitly labelled "catalog estimate; sale settles from settledLotPriceCents" | `observability.ts:1732–1756` | source-verified |
| Exact symbols | `loadCropCatalog`, `findCropDefinition`, `CROP_IDS`, `seedPopulationForCrop` | `crops.ts:19,236`; `schemas.ts:44`; `seed-populations.ts:229` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| `dry_bean` / "Dry beans" resolvable | `catalog/data/crops/dry_bean.json:2–3`; `schemas.ts:54` | committed-artifact + source-verified | pass |
| 105,000 seeds/ac and 0.875 stand load distinctly | `dry_bean.json:33–39`; `seed-populations.ts:229–265` (band 60k–180k, `:132–136`) | source-verified | pass |
| `storage_sensitive` live branch in storage/grading | `crops.ts:135–139,256–271`; `drying.ts#grainStorageRiskReadout:1835`; `crop-quality.ts#cropQualityRefusal` | source-verified | pass |
| Day-170 final planting published | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS:960,970`; `observability.ts:1828` | source-verified | pass (see DB-07 for `window` sub-object drift) |
| Grain profile 16–22% / 15–16% / 15% / 60 lb/bu / 22% severe | `grain-handling.json:160–179`; `crop-quality.ts#DRY_BEAN_SEVERE_MOISTURE_PCT:2244` | committed-artifact + source-verified | pass |
| GDD 10/30, 1,100, no vernalization | `dry_bean.json:4–10`; `observability.ts:1940–1941` | source-verified | pass |

## Findings / resolved
- DB-01 (Low, provenance confidence) and DB-07 (Low, `window.finalPlantingDay` inconsistency) are catalog/guide-level and are listed in [findings-and-fixes.md](findings-and-fixes.md); neither breaks discovery.
- No prior finding resolved at this stage beyond the closed identity set already noted as resolved in the prompt.
