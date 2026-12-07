# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Accrual | catalog 1 kg/head/day booked `/4` per tick (`src/farmbench/engine/livestock-tick.ts`) | source-verified |
| Handling | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` at Night | source-verified |
| Storage/application | `src/farmbench/engine/manure-storage.ts`, `manure-application.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries` | source-verified |
| Invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified |

## Findings

None new. Paddock deposition is not separated from the herd accumulator (a modelling simplification shared with other grazing species).
