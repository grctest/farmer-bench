# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Accrual | catalog 20 kg/head/day booked `/4` per tick (`src/farmbench/engine/livestock-tick.ts`) | source-verified |
| Handling | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` at Night (`livestock-constants.ts`) | source-verified |
| Facility capacity | confinement barn 600 / open lot 1,000 enforced at purchase (`animals.json`, `buyLivestock`) | source-verified |
| Storage/application | `src/farmbench/engine/manure-storage.ts`, `manure-application.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries` | source-verified |
| Invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified |

## Findings

None new. Facility choice affects capacity and compliance gates at purchase; manure quantity is a herd seam distinct from bedding.
