# Stage 1 — Identity, catalog and discovery

Determines whether `cover_mix` is a loadable, uniquely identifiable catalog crop whose defining traits (3-species seed rows, 70/16/7 lb/ac blend, 0.6 stand, null fs25 rate, 0/25 °C × 750 GDD, null price/yield, 38 lb/ac N credit, 5,000¢/ac service credit) are discoverable to an agent and live in code.

## Persona question

Can an agent resolve the crop, see that it is the only `INTERSEED` crop with an ecological-service credit, and learn its window/stages from `get_crop_guide` and `get_field_status`?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `cover_mix` loads with name `Cover crop mixes (crimson clover / rye / radish)` | source-verified | `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`; `catalog/data/crops/cover_mix.json:2-3` | Pass |
| `CROP_IDS` admits `cover_mix`; catalog requires exactly 15 crops | source-verified | `catalog/schemas.ts#CROP_IDS:43,58`; `#CropCatalogSchema:248` | Pass |
| 0/25 °C, 750 °C-days, `vernalization_included:false`, `basis:'season'` | source-verified | `cover_mix.json:4-10`; `catalog/crops.ts#assertCanonicalGddUnits:54` (rejects ambiguous °F keys) | Pass |
| Null base price, null yield ceiling, null water sensitivity, null pollination | source-verified | `cover_mix.json:59-64`; `catalog/schemas.ts:193,202,207,211` | Pass |
| 38 lb/ac N credit and 5,000¢/ac service credit are live catalog fields | source-verified | `cover_mix.json:60-61`; `catalog/schemas.ts:198-206` | Pass (fields only — see CM-01, CM-02) |
| `interseed_allowed:true` and null `fs25_reference_seed_rate` preserved | source-verified | `cover_mix.json:23,47`; `catalog/schemas.ts:170,176` | Pass (flag unwired — CM-04) |
| Three seed rows rye 18,000 / crimson clover 60,000 / oilseed radish 25,000 seeds/lb | source-verified | `catalog/seed-populations.ts#SEED_COUNT_ROWS:67-69` | Pass |
| 70/16/7 lb/ac blend, 0.6 stand fraction, null fs25 rate | source-verified | `cover_mix.json:26-47`; `seed-populations.ts#SEED_COUNT_ROWS:67-69`, `#SEED_POPULATION_BANDS:120-124` | Pass (catalog only — CM-07) |
| `get_crop_guide` / `get_field_status` expose window and cover-mix stages | source-verified | `tools/registry/observability.ts#getCropGuide:774`, `#getFieldStatus:182` | **Fail (CM-05, CM-13)** |

## Full trace

- **Public tool/action + schema:** `get_crop_guide` (`observe`, phase `*`, generated closed schema keys `crop`/`cropId`/`crop_id`); `get_field_status` (`observe`, phase `*`, paginated, `field_ids[]`/`include_zones`). Both read-only.
- **Registration/availability predicate:** single registration each via `tools/registry.ts#TOOL_REGISTRY:380`; uniqueness asserted at `#TOOL_BY_NAME:432-441`; `providerVisibleTools():520`; `exportToolSchemas():586`; `availableToolsForState():498`; no cover-mix-specific predicate.
- **Handler:** `getCropGuide` resolves `ZONE_GDD_TARGETS[crop]` (750 for cover_mix at `engine/crop-zones.ts:129`) and emits a generic grain stage bulletin (`observability.ts:824-877`) that does **not** publish the Sep 1–Oct 5 window, the three species, N credit or service credit. `getFieldStatus` emits soil/stand telemetry (`observability.ts:250-362`) but no `forageKgHa`, N-credit potential or termination deadline.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** none.
- **Persisted state + invariants:** `parseCropCatalog` (`catalog/crops.ts:87`) rejects duplicate IDs (`:94-99`), impossible windows (`:105-120`) and ambiguous GDD units (`:54-84`). `CropCatalogSchema` pins 15 crops (`catalog/schemas.ts:248`). `seedPopulationForCrop` (`seed-populations.ts:207`) computes planted/final populations; its only callers are read-only tools (`tools/registry/w3-read-tools.ts:94,336`).
- **Observation/alert:** no cover-mix-specific observation; `FieldObservation` (`engine/observe.ts:509`) has `residueKgHa`/`intercropCompanion` but no cover-mix biomass or credit fields.
- **Ledger/NAV settlement:** none at discovery; the credit fields are not consumed by any settlement site (CM-01).
- **Exact source symbols:** `catalog/crops.ts:10,54,87,165`; `catalog/schemas.ts:43,58,170,176,193,198,202,203,248`; `catalog/seed-populations.ts:61,67-69,120,169,207`; `catalog/data/crops/cover_mix.json:1-70`; `tools/registry/observability.ts:182,774,824`; `tools/registry/w3-read-tools.ts:94,336`; `engine/crop-zones.ts:129`.
- **Evidence class:** source-verified throughout; no dispatcher probe run.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | One registry entry each; catalog identity unique and provider-visible. |
| Reachable | Pass | Reads have no state prerequisite. |
| Executed | Pass | Handlers return catalog/engine truth. |
| Effective | Partial | Identity/credit fields exist but service-credit and blend fields are not consumed by live paths. |
| Observable/recoverable | Fail | Window, species, N credit, service credit and termination semantics absent from agent reads (CM-05, CM-13). |
| Settled/durable | Partial | Catalog hash pins identity; economic fields never settle (CM-01). |
| Repeatable/economical | Pass | Deterministic catalog load. |

## Stage verdict

- Technical support: **Partial** — catalog identity solid; discovery of cover-mix decision fields absent.
- Economic viability: **Not verifiable** — source-only; credit fields unwired.
