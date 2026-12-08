# Dry beans (`dry_bean`, "Dry beans") — individual-entity readiness audit

- **Entity:** `dry_bean` field crop ("Dry beans")
- **Prompt:** `prompts/plan-prompt/crops-10-dry-bean.md`
- **Output:** `prompt_results/entity-readiness/crops/dry-bean/`
- **Evidence base:** direct source reads of `src/farmbench/**` plus `lat.md/**`, `README.md`, `CHANGELOG.md` at the current tree. `lat` CLI / semantic search was unavailable; cached knowledge-graph entries were not treated as truth. No runtime probe, no `bun test`, no model provider.

## Overall verdict: **Partially functional**

The agronomy and marketing halves of the dry-bean loop are broadly source-wired: identity and grain profile, 40 lb/ac N with fixation, pod-set Ky, Sclerotinia pressure shared with sunflower, 3-year rotation, combine settings/header/rock outcomes, dry-bean dock rows, the 22% severe-moisture gate, `storage_sensitive` Night spoilage and the 0.8x no-buyer fallback all have live readers.

The post-harvest half is not complete for this crop. Dry-bean harvest lots are denominated in pounds, but the live grain tools are bushel-only (except oilseed pounds): `dry_batch` returns `NON_GRAIN_LOT` and `store_grain` returns `NON_GRAIN_STORAGE_PROFILE`. The crop therefore cannot be dried from its 16–22% harvest moisture to 15%, cannot be put in an aerated bin, and the advertised 35 °C drying-air ceiling is not enforced on the tool path that would do it. Two agronomic levers named by the prompt (replant trigger, flowering heat) also have no dry-bean entry.

## Results

### Technical support: **Partial (source-verified)**
Identity, soil, nutrition, harvest execution/grading, sale settlement and refusal are well supported. Storage/drying management and two weather/replant levers are not. No runtime path was re-probed, so "Executed" and "Repeatable" gates are source-verified only.

### Economic viability: **Not verifiable**
No fixed-seed 365-day dry-bean run was executed. The `2,000 lb/ac × 35¢/lb` reference is a stale illustration. Source shows moisture dock, grade, shatter and storage spoilage all move the realised figure, but profitability is not established.

## Enhancement pass

Re-verified against the current tree (no runtime re-probe). Verdict unchanged: **Partially functional -> Partially functional**. Counts: **6 confirmed, 1 corrected, 0 invalidated, 0 new** findings. Correction: DB-06 regraded Medium -> Low and its scope corrected - a dedicated `get_field_harvest_outlook` tool already publishes a weather-driven harvest-moisture projection per field (`tools/registry/quotes.ts:1076-1135`); the remaining gap is only that `get_field_status` itself does not include it. All other findings (DB-01..DB-05, DB-07) re-derived true at their cited symbols.

## Stage matrix

| # | Stage | Verdict | Key basis |
|---|-------|---------|-----------|
| 1 | Identity, catalog and discovery | **Fully functional** | `dry_bean` in `CROP_IDS`, 105k seeds/ac, 0.875 stand, `storage_sensitive`, 60 lb/bu, final day 170 |
| 2 | Site and soil | **Fully functional** | rotation 3, Sclerotinia host pressure, stone dock, pH, trafficability |
| 3 | Nutrition | **Fully functional** | 40 lb N, fixation credit, uptake, over-N moisture/value |
| 4 | Weather and climate | **Partially functional** | GDD/crusting/Ky live; no flowering-heat rule; no spray/drydown consequence for humidity |
| 5 | Management practices | **Functional** | interventions persist, Sclerotinia window, no replant trigger |
| 6 | Planting calendar | **Partially functional** | window/slopes/final day/coverage live; no dry-bean replant trigger |
| 7 | Growth and monitoring | **Fully functional** | stand advance, aliases, Sclerotinia pressure published |
| 8 | Harvest timing | **Partially functional** | window/moisture/shatter live; no drydown forecast in field status |
| 9 | Harvest execution and grading | **Fully functional** | combine settings, header, rock, splits/FM docks, 22% gate, integer pounds |
| 10 | Sale economics by grade | **Fully functional** | every outlet settles through the shared price; 0.8x fallback correct for dry bean |
| 11 | Storage | **Partially functional** | rot/wet-holding clock live; cannot dry or bin lb lots; 35 °C ceiling not enforced on tool path |
| 12 | Unsellable output | **Partially functional** | refusals/disposal/invariants work; no re-drying path for a wet lot |
| 13 | Profit, invariants, repeatability | **Partially functional / economics not verifiable** | rotation 3 and Sclerotinia memory durable in source; no 365-day run |

## Top findings

1. **DB-01 (High)** Real pound-denominated dry-bean harvest lots cannot be dried: `manage_storage dry_batch` returns `NON_GRAIN_LOT` (`tools/registry/storage.ts:824-830`) and `dryGrainLot` throws for non-`bu` lots (`engine/drying.ts:467-469`).
2. **DB-02 (High)** The 35 °C dry-bean ceiling is not enforced on the live `dry_batch` path: `dryingHeatShare` uses the generic 60 °C ceiling (`tools/registry/infrastructure.ts:99-107`) and `dryGrainLot` is called without the air temperature (`tools/registry/storage.ts:926`). The committed test expects 35 °C and heat damage at 40 °C (`tests/unit/entity-readiness/crops-dry-bean.test.ts:143-150`) against a current `MAX_DRYING_AIR_TEMP_C = 60` (`engine/drying.ts:1467`).
3. **DB-03 (High)** Pound dry-bean lots cannot be stored in a bushel bin: `store_grain` returns `NON_GRAIN_STORAGE_PROFILE` (`tools/registry/storage.ts:1674`, `:1929`), so there is no aeration/bin management for a `storage_sensitive` crop.
4. **DB-04 (Medium)** No `REPLANT_TRIGGERS` entry for `dry_bean`, so no replant trigger, economics or replant work order (`engine/timing-curves.ts:522-580`).
5. **DB-05 (Medium)** No `FLOWERING_HEAT_RULES` entry for `dry_bean`, so flowering heat does not reduce yield (`engine/timing-curves.ts:624-694`).

## Files written

- `README.md`
- `stage-01-identity-catalog-discovery.md` … `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
