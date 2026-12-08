# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `animals.json`: `dairy_cow`, "Dairy cow", 200,000c/head (catalog), 22 kg feed, 80 L water, 25 kg manure, products milk/beef-calf/cull-cow/manure (`src/farmbench/catalog/data/animals/animals.json:114-131`) | source-verified |
| Range | `HERD_CAPACITY_CAPS.dairy_cow = 40`; `HERD_HOUSING_CAPS.dairy_cow = 40`; minimum 6 (`HERD_MIN_CAPACITY_CAPS`) | source-verified |
| Genetics | `sire-dairy-001` exists (milk 1200, fat 45, protein 38 lb) in `src/farmbench/catalog/data/genetics/genetics.json:5-22`; `selectionIndex` and dairy merit are in `src/farmbench/engine/livestock-genetics.ts#selectionIndex` (`:238-253`) and `#dairyPeakYieldKgForHerd` (`:836-859`) | source-verified |
| Cash gate | `buyLivestock` validates cash and caps before mutation | source-verified |

## Findings

- DC-F03 (Low, corrected): `createLivestockSystem` does exist - as the herd tick system (`src/farmbench/engine/livestock.ts:368`, `systems.ts:194`); herd creation/acquisition is `buyLivestock` (`registry-livestock-sales.ts:1677`), so the prompt citation is stale, not the symbol.
- DC-F06 (Low, resolved): the `sire-dairy-001` genetics row is present and reaches the dairy merit path; no code change is needed.
