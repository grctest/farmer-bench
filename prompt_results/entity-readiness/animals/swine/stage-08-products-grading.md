# Stage 8 - Products and quality grading

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Products | `pork` 75c/lb, `piglet` 5,000c/head, `manure` (`src/farmbench/catalog/data/products/livestock.json`) | source-verified |
| Carcass grade | `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade` from persisted weight/condition/health/quarantine | source-verified |
| Market endpoint | 140 kg in `SPECIES_GROWTH_CURVES.swine` | source-verified |
| Sale gate | `livestockSaleGate` before shipment; no caller grade/price override | source-verified |
| Transport welfare | `src/farmbench/engine/livestock-welfare.ts#transportWelfare` consumed by the haul path | source-verified |

## Findings

None new. The piglet-vs-pork distinction is enforced by the product id and the species cull-product mapping in `speciesForLivestockProduct`, so one cannot be relabelled as the other.
