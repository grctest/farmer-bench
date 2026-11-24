# Stage 4 — Return flow

**Current state: works for soil and honey; manure-sale accounting residual (IE-9).**

Beef manure reaches soil: `MANURE_PROFILE_BY_SPECIES` maps `beef_cow_calf`/`feedlot` to `beef_solid_feedlot` (`src/farmbench/engine/manure-application.ts:99-108`) and `apply_manure` mutates soil N. `applyFinishedCompost` computes N/P/K via `calculateManureNutrients` and charges the ledger (`src/farmbench/engine/manure-storage.ts:513-562`). Honey harvest prices a graded lot (`lotGradeMultiplier`) and sale applies `honeyQualityMultiplier`.

**Still open:** `haulManure(sell=true)` credits cash with no inventory lot (only a `NOTICE-MANURE-*`, `:270`); the newly landed bulk-manure `lienSaleGuard` (`src/farmbench/tools/registry/manure.ts`) guards collateral but does not mint a lot. Compost nutrient basis still hardcodes `beef_cow_calf` (`:530`, IE-19). **Fix:** append a manure lot; carry feedstock species on the windrow. Source-verified, runtime not re-probed.
