# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `animals.json`: `sheep`, "Sheep", `units: "8-80"`, products `lamb`, `wool`, `manure`, 2 kg feed, 5 L water, 1 kg manure, 25000c/head | source-verified |
| Range | `HERD_MIN_CAPACITY_CAPS.sheep = 8`; `HERD_CAPACITY_CAPS.sheep = 80`; `HERD_HOUSING_CAPS.sheep = 80` | source-verified |
| Distinct species | `ewe`/`ram`/`lamb` alias to `sheep`; no cattle collapse (`src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES`) | source-verified |
| Cash gate | `buyLivestock` debits cash before mutation; specific codes | source-verified |

## Findings

- SH-F03 (Low, corrected): `createLivestockSystem` DOES exist at `src/farmbench/engine/livestock.ts:368` and is registered as the daily tick system at `src/farmbench/engine/systems.ts:194`. It is not the acquisition path; the herd is created by `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`). The prompt cites the tick system where it should cite the acquisition owner.
