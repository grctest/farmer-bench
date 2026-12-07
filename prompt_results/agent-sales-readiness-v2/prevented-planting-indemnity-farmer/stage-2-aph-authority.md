# Stage 2 - APH authority

Question: does `aphYieldFromHistory` average the documented years and backfill short
histories, with a caller yield unable to inflate the guarantee?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Caller APH | `enroll_insurance` arg `aph` | listed as ignored and echoed in `ignoredArgs` | `src/farmbench/tools/registry/insurance.ts:273` | source-verified |
| Actual APH write | policy creation | `aph: profile.aphBuPerAcre` | `src/farmbench/tools/registry/insurance.ts:304` | source-verified |
| History helper | none | averages last 4-10 years, backfills with replacement yield | `src/farmbench/engine/insurance-engine.ts:317` | source-verified |
| Callers of helper | none in `src/` | `aphYieldFromHistory` is exported but unreferenced | grep over `src/farmbench` | source-verified |

## What works

- A caller cannot inflate the guarantee: `aph` is explicitly ignored and the policy uses the catalog value.
- The helper itself is correct for the documented behaviour: slices the most recent `maximumYears`,
  backfills to `minimumYears` with `replacementYield` (or the last value), rejects non-finite or
  negative yields, and rounds to 3 decimals (`insurance-engine.ts:336-354`).

## What is broken or missing

- **The authority is dead.** `aphYieldFromHistory` has no live caller, so no policy is ever
  priced from actual production history; APH is a fixed per-crop catalog constant.
- No yield history is persisted, so backfill and averaging cannot be observed by an agent.

## Fixes

- At enrollment, build the yield list from persisted harvest history for the crop and call
  `aphYieldFromHistory(yields, { replacementYield })`; persist the resulting APH and the years used.
- Keep the caller `aph` argument ignored, and add a regression asserting a forged `aph` does not move the premium or guarantee.
