# Stage 1 — Identity, catalog and discovery

The `soybean` catalog row resolves to a distinct 60 lb/bu oilseed with unique GDD/ceiling values; discovery reads are exposed but the crop reference tool is generic.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| id `soybean`, name `Soybeans` | committed-artifact + source-verified | PASS | `src/farmbench/catalog/data/crops/soybean.json:2-3` |
| GDD 10/30 °C, 1,200 C-days, no vernalization | committed-artifact + source-verified | PASS | `soybean.json:4-10`; `catalog/schemas.ts:160` |
| 70 bu/ac ceiling, 1,150¢/bu spot, 40 lb/ac credit, 30 lb/ac reference | committed-artifact + source-verified | PASS | `soybean.json:59-68,108` |
| 140,000 seeds/ac; 0.875 final stand; 214 L/ha | committed-artifact + source-verified | PASS | `soybean.json:33-43`; `catalog/seed-populations.ts:186-243` |
| Flags row/stubble/`pollination_dependent`/`storage_sensitive`, `pollination_effect: light` | committed-artifact + source-verified | PASS | `soybean.json:71-77`; loader cross-check `catalog/loader.ts:422-426` |
| `loadCropCatalog`/`findCropDefinition` load it; `CROP_IDS` includes it | source-verified | PASS | `catalog/crops.ts:10-38,165-170`; `catalog/schemas.ts:43-59` |
| `varietiesForCrop('soybean')` returns 2.0/2.8 MG SKUs | source-verified | PASS | `engine/varieties.ts:64-84,100-102` |
| `SPECIALTY_PROGRAMME_TERMS` has distinct `ip_soybean` (50¢) and `high_oleic_soybean` (75¢) with approved SKU `seed-soybean` | source-verified | PASS | `engine/specialty-contracts.ts:584-693,502-513` |
| `get_crop_guide` publishes soybean window/ceiling/price/forecast/pollination | source-verified | **FAIL** | `tools/registry/observability.ts:777-878` |
| `get_field_status` publishes stand/window/forecast | source-verified | PARTIAL | `tools/registry/observability.ts:182-249` + description |

## Full trace

- **Public tool/action + exact schema.** `get_crop_guide` (domain `observe`, phase `*`, read-only) takes `crop`/`cropId`/`crop_id` via `stringArgAny` and defaults to `'corn'` (`observability.ts:777-785`). Generated closed input schema is built by `fallbackInputSchema`/`withRequiredArgs` (`tools/registry.ts:242-256,351-375`); no required args. `get_field_status` (phase `*`, read-only) accepts `field_ids`/`fieldIds`/`fieldId`, `include_zones`, `cursor`, `limit` (≤25) (`observability.ts:182-211`).
- **Registration/availability predicate.** Both are single registrations in `observabilityToolEntries` spread into `TOOL_REGISTRY` (`registry.ts:68,114`); uniqueness asserted at `registry.ts:432-441`; `providerVisibleTools` hides only `placeholder === true` (`registry.ts:519-522`); `availableToolsForState` filters phase/availability/prerequisite (`registry.ts:498-517`). Both are phase `*`, so always reachable including an empty opening state.
- **Handler.** `get_crop_guide` returns `gddTarget` from `ZONE_GDD_TARGETS[crop]` plus a generic bulletin (`observability.ts:787,824-876`), not `findCropDefinition` data. `get_field_status` maps fields to soil/stand/prescription/water rows (`observability.ts:221-249`).
- **Engine mutation.** None (read-only). Identity truth is loaded once: `loadCropCatalog` globs `data/crops/*.json`, enforces filename↔id, validates via `parseCropCatalog` (`catalog/crops.ts:10-38,87-123`).
- **Scheduler/Night caller.** None — discovery reads are on-demand.
- **Persisted state + invariants.** Catalog bundle hash pins the crop row (`catalog/loader.ts`); `assertSeedPopulations` validates 140,000 ± band 90k–220k (`seed-populations.ts:146-150,246-259`). No state field for crop identity beyond `field.cropStand.cropId`.
- **Observation/alert.** `get_crop_guide` is the bulletin: stages list is the generic 6-stage set (`observability.ts:825-832`) and contains no soybean-specific window, 70 bu/ac, 1,150¢/bu, or light pollination. This is finding SB-03.
- **Ledger/NAV settlement.** None at discovery. Specialty premium terms are engine-derived at later settlement (`specialty-contracts.ts:709-719`), not set here.
- **Exact source symbols.** `catalog/crops.ts#loadCropCatalog#findCropDefinition`, `catalog/schemas.ts#CROP_IDS`, `catalog/seed-populations.ts#seedPopulationForCrop`, `engine/varieties.ts#VARIETIES#varietiesForCrop`, `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS#isApprovedSeedSku#specialtyProgrammePremiumCentsPerBu`, `tools/registry/observability.ts#get_crop_guide#getFieldStatus`.
- **Evidence class.** Catalog values: committed-artifact + source-verified. Dispatcher reachability: source-verified; runtime **not re-probed**.

## Stage verdict

**Partially functional.** Identity/seed/SKU/specialty values are unique and live; the agent-facing crop guide is generic and does not disclose soybean-specific economics or pollination.
