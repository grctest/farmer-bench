# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Accrual | `daily_manure_kg_per_head / 4` per tick = 0.03 kg/head/day (`src/farmbench/engine/livestock-tick.ts`) | source-verified |
| Handling | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` posted at Night (`livestock-constants.ts`) | source-verified |
| Storage/application | `src/farmbench/engine/manure-storage.ts`, `manure-application.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries` | source-verified |
| Nutrient content | manure product 2c/kg and nutrient accounting in `lat.md/nutrient-herd-detail.md` design + `src/farmbench/engine/nutrient-demand.ts` | source-verified |
| Invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified |

## Findings

None new.
