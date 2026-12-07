# Stage 3 - APH basis

Question: does `aphYieldFromHistory` average documented years and short histories without
letting a caller inflate the guarantee?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Caller APH | `enroll_insurance` `aph` | ignored + echoed | `src/farmbench/tools/registry/insurance.ts:273` | source-verified |
| Policy APH | creation | `profile.aphBuPerAcre` | `src/farmbench/tools/registry/insurance.ts:304` | source-verified |
| History helper | none | last 4-10 years, replacement backfill | `src/farmbench/engine/insurance-engine.ts:317` | source-verified |
| Callers | none in `src/` | exported only | grep over `src/farmbench` | source-verified |

## What works

- A caller cannot inflate the guarantee: `aph` is ignored and the catalog value is used.
- The helper correctly averages the recent window, backfills short histories and validates inputs
  (`insurance-engine.ts:336-354`).

## What is broken or missing

- **No live caller:** APH is never computed from history, and no history is persisted, so the
  documented averaging/backfill is unreachable.
- The guarantee therefore cannot reflect a farm's actual production record - only the catalog.

## Fixes

- Compute APH at enrollment from persisted per-year yields and store the result plus the years used.
- Add a regression proving a caller `aph` leaves premium and guarantee unchanged.
