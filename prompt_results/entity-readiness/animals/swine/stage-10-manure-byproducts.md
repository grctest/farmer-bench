# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Accrual | catalog 1.5 kg/head/day booked `/4` per tick (`src/farmbench/engine/livestock-tick.ts`) | source-verified |
| Handling | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` at Night | source-verified |
| Storage/application | `src/farmbench/engine/manure-storage.ts`, `manure-application.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries` | source-verified |
| Nutrients | manure product 2c/kg; nutrient accounting in `src/farmbench/engine/nutrient-demand.ts` | source-verified |
| Invariants | `src/farmbench/engine/state/manure-invariants.ts` rejects negative/duplicated stock | source-verified |

## Findings

None new. Facility capacity is enforced at purchase (see SW-F04 for the capacity-scaling concern).
