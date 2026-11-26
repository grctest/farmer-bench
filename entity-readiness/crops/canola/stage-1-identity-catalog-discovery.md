# Stage 1 — Identity, catalog and discovery

Determines whether `canola` is a loadable catalog identity whose defining traits (5.5 lb/ac seed, 0.65 stand, `fs25_boosted` pollination, 5/30/1100 GDD, 60 bu/ac, 1,050¢/bu, specialty oil) are discoverable to an agent, and whether the specialty-oil programme resolves.

## Persona question

Can an agent read the field and guide, learn that canola is a tiny-seeded, pollination-dependent, storage-sensitive spring oilseed with a distinct premium programme, and act on that knowledge?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `canola` loads with display name `Canola/rapeseed (spring type)` | source-verified | `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`; `catalog/data/crops/canola.json:2-3` | Pass |
| `CROP_IDS` admits `canola` | source-verified | `catalog/schemas.ts#CROP_IDS:43` (canola at :51) | Pass |
| 5/30/1100 GDD, vernalization_included=false, spring (not winter) type | source-verified | `catalog/data/crops/canola.json:4-10`; catalog cross-check `catalog/crops.ts#assertCanonicalGddUnits:54` | Pass |
| 5.5 lb/ac seed rate and 0.65 final-stand fraction in catalog | source-verified | `canola.json:33-39`; `seed-populations.ts#seedPopulationForCrop:207` (110,000 seeds/lb :64, band :109) | Pass (catalog only — see CAN-05) |
| `pollination_dependent` / `storage_sensitive` flags and `fs25_boosted` effect present | source-verified | `canola.json:70-72`; `catalog/loader.ts:422-426` validates flag/effect agreement | Pass (metadata only — see CAN-09) |
| `get_crop_guide` / `get_field_status` expose window, stages, forecast | source-verified | `tools/registry/observability.ts#getCropGuide:774`, `#getFieldStatus:182` | Partial (CAN-09) |
| 60 bu/ac ceiling and 1,050¢/bu spot reference unique | source-verified | `canola.json:59-68`; `engine/markets.ts:220` | Pass |
| Specialty oil programme resolves through `SPECIALTY_PROGRAMME_TERMS` to approved SKU with gates and spread | source-verified | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584-693` (entries: ip_corn, ip_soybean, malting_barley, high_oleic_soybean, ethanol_processor only) | **Fail (CAN-02)** |
| Canola named varieties resolve | source-verified | `engine/varieties.ts#varietiesForCrop:100-102`; `catalog/data/varieties/varieties.json` (corn/soybean/potato/alfalfa only) | Partial (CAN-07) |

## Full trace

- **Public tool/action + schema:** `get_crop_guide` (`observe` domain, phase `*`, generated closed schema with `crop`/`cropId`/`crop_id` keys from `tools/input-schema-fallbacks.json`); `get_field_status` (phase `*`, paginated, `field_ids[]`, `include_zones`). `get_specialty_programmes` is published by `tools/registry/markets-specialty.ts:737` from `SPECIALTY_PROGRAMME_TERMS`.
- **Registration/availability:** both tools registered once; `TOOL_REGISTRY` duplicate guard at `tools/registry.ts#TOOL_BY_NAME:431-441`; `providerVisibleTools:520`; `exportToolSchemas:586`; `availableToolsForState:498` filters by phase/state. No canola-specific availability predicate exists, so identity reads are always available.
- **Handler:** `getCropGuide` reads `ZONE_GDD_TARGETS[crop]` (`engine/crop-zones.ts:122` canola=1100) and emits generic stages plus zone thresholds (`observability.ts:824-877`); it does not emit the catalog planting window, 5.5 lb/ac rate, 0.65 stand, 1,050¢ price or pollination effect. `getFieldStatus` emits soil/stand/forecast telemetry (`observability.ts:250-329`).
- **Engine mutation:** none (read-only tools).
- **Scheduler/Night caller:** none.
- **Persisted state + invariants:** crop identity is catalog data validated by `parseCropCatalog` (`catalog/crops.ts#parseCropCatalog:87`) which rejects duplicate IDs (:94-99) and impossible windows (:105-120). `assertSeedPopulations` (`seed-populations.ts:246`) rejects unresolvable rates.
- **Observation/alert:** `get_field_status` publishes `predictedFloweringDay` (`observability.ts:303`) but no pollination status; hive-density discovery is via `manage_bees` pollination offers (`tools/livestock/registry-apiary-contracts.ts#pollinationOffers:43`, gated by `pollinationSensitivity(canola)=0.7` in `engine/bees.ts:459`).
- **Ledger/NAV settlement:** none at discovery; price basis is read later by sale paths (Stage 10).
- **Exact symbols:** `catalog/crops.ts:10,165,54,87`; `catalog/schemas.ts:43`; `catalog/seed-populations.ts:64,109,207,246`; `catalog/loader.ts:422`; `catalog/data/crops/canola.json:2-103`; `engine/specialty-contracts.ts:584`; `engine/varieties.ts:100`; `tools/registry/observability.ts:182,774`; `tools/registry/w3-read-tools.ts:94,336`; `engine/bees.ts:458-459`.
- **Evidence class:** source-verified throughout; no dispatcher probe run.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Partial | One registration each, correct phase; guide schema omits canola decision fields. |
| Reachable | Pass | Reads have no state prerequisite; crop id is catalog-validated. |
| Executed | Pass | Handlers return engine/catalog truth. |
| Effective | Partial | Identity truthful, but specialty-oil and flag-driven behavior are absent/unwired (CAN-02, CAN-09). |
| Observable/recoverable | Partial | Stages/GDD published; window/price/pollination status/specialty programme absent from guide. |
| Settled/durable | Pass | Catalog hash pins identity; no settlement at this stage. |
| Repeatable/economical | Pass | Deterministic catalog load. |

## Stage verdict

- Technical support: **Partial** — core identity solid; specialty-oil programme and flag discovery dead.
- Economic viability: **Not verifiable** — source-only.
