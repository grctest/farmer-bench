# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `animals.json`: `swine`, "Swine", `units: "0-100 (0-8 sows)"`, 30,000c/head, products `pork`, `piglet`, `manure` | source-verified |
| Cap | `HERD_CAPACITY_CAPS.swine = 100`; `HERD_HOUSING_CAPS.swine = 100`; `MAX_SOW_HEAD = 8` (`src/farmbench/engine/livestock-constants.ts`) | source-verified |
| Alias | `swine_finish` maps to `swine` in the calibrated map; `pig`/`hog` in `SPECIES_ID_ALIASES` (`src/farmbench/engine/calibrated-livestock.ts`) | source-verified |
| Facilities | `facility_swine_finisher_small` (1,000), `facility_swine_finisher_commercial` (2,400), `facility_swine_nursery_standard` (3,500) - distinct ids in `animals.json` | source-verified |
| Cash gate | `buyLivestock` debits cash before mutation | source-verified |

## Findings

- SW-F03 (Low, corrected): `createLivestockSystem` DOES exist at `src/farmbench/engine/livestock.ts:368` and is registered as the daily tick system at `src/farmbench/engine/systems.ts:194`. Herd creation is `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`) - the prompt cites the wrong owner, not a missing symbol.
- SW-F04 (Medium): see housing - the three facility capacities all dwarf the 100-head species cap.
