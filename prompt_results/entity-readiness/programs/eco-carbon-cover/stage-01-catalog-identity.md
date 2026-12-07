# Stage 1: Catalog identity

The `eco-carbon-cover` row must load and `ecosystemPracticeEligible` must accept only the covered practice, rejecting a caller label.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Catalog row | `eco-carbon-cover`, kind carbon, practice `cover_crop`, eligible corn/soybean/winter_wheat, contract 5, measure `model`, permanence 10, fee 350, price 1800, unit `tCO2e` | `catalog/data/ecosystem-markets/programs.json` | source-verified |
| Catalog loader/validator | `parseEcosystemMarketCatalog` validates against schema | `catalog/ecosystem-markets.ts:38-52` | source-verified |
| Practice/crop gate | `ecosystemPracticeEligible` requires `program.practice === practice` and crop in `eligible_crop_ids` | `engine/ecosystem-markets.ts:107-118` | source-verified |
| Program resolution | tools resolve the catalog program by `programId` (caller cannot pass a program object) | `tools/registry/advanced-systems.ts:1588-1592`; `tools/registry/programs.ts:1030-1036` | source-verified |
| Required actions | `cover_crop -> ['plant']` | `catalog/ecosystem-markets.ts:20-26` | source-verified |

## Trace
The row is loaded from the bundled JSON through the validated catalog parser. Both enrollment tools look the program up by id in the catalog, so a caller label cannot substitute a different program object. `ecosystemPracticeEligible` then requires an exact practice match and an eligible crop id.

Note: `ecosystemPracticeEligible` itself does not compare program ids; it trusts the caller's `program` argument. That is safe only because every live caller resolves the program from the catalog first. A future caller passing a caller-built program object would bypass identity.

## Gate classification
- Exposed: **pass** (catalog row loads, practice gate rejects a wrong practice label).
- Reachable/Executed/Effective: **pass** for identity.
- Caveat: id binding lives in the tool, not in the helper (Low).
