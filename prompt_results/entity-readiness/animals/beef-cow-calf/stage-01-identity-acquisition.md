# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `animals.json`: `beef_cow_calf`, "Beef cow-calf", `units: "6-40"`, products `beef-calf`, `cull-cow`, `manure`, 12 kg feed, 50 L water, 25 kg manure, 150000c/head | source-verified |
| Distinct species | `SPECIES_ID_ALIASES` maps `cow`/`beef`/`beef_cow` to `beef_cow_calf`; `feedlot` and `dairy_cow` stay separate (`src/farmbench/engine/calibrated-livestock.ts`) | source-verified |
| Range | `HERD_MIN_CAPACITY_CAPS.beef_cow_calf = 6`, `HERD_CAPACITY_CAPS.beef_cow_calf = 40` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) | source-verified |
| Cash/inventory | `buyLivestock` debits cash + starter feed reserve before mutation; `INSUFFICIENT_FUNDS`, `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED` are specific and non-destructive | source-verified |

## Findings

- BC-F05 (Low): the prompt's `src/farmbench/engine/livestock.ts#createLivestockSystem` premise is stale - no such symbol exists in the current tree; herd creation is in `buyLivestock` (tick system only advances herds).
