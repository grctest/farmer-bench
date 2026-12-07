# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Manure accrual | 25 kg/head/day booked `/4` per tick (`src/farmbench/engine/livestock-tick.ts`) | source-verified |
| Handling | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` at Night | source-verified |
| Storage/application | `src/farmbench/engine/manure-storage.ts`, `manure-application.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries` | source-verified |
| Calf as animal | calving adds head and newborn seam (`livestock-tick.ts`), calf sale is a livestock product | source-verified |
| Invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified |

## Findings

None new.
