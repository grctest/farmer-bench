# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Accrual | catalog 25 kg/head/day, booked `/4` per tick in `src/farmbench/engine/livestock-tick.ts` | source-verified |
| Handling | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` at Night (`livestock-constants.ts`) | source-verified |
| Storage/application | `src/farmbench/engine/manure-storage.ts`, `manure-application.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries` | source-verified |
| Invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified |

## Findings

None new. Pasture deposition vs confined barn manure is not separated at the herd accumulator (one `manureKg` seam), which is a modelling simplification rather than a break.
