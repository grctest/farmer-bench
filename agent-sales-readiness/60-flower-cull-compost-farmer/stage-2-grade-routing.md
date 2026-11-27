# Stage 2 — Grade routing

A cull grade must be stamped onto the lot by the harvest/cut path so a lot cannot be re-labelled as a sound bunch by a caller at sale time. The state-derived grade plumbing is solid; the flower cull grade is missing.

## What works

- `applyCropWorkOrderCompletion` stamps `grade` from persisted state at `crop-completion.ts:1991-2005`: `phiViolated → 'sample'`, else `crackedDowngrade ?? maltingGrade ?? diseaseGrade ?? sproutGrade ?? quality.grade ?? harvestGrade(...)`. No caller grade argument is read.
- `effectiveGradeForLot(lot)` from `drying.ts` is used at sale (`markets.ts:611`, `market-channels.ts:513`), so a stored grade survives into the quote.
- `settledLotPriceCents` reads `grade` from state and defaults an empty grade to `'US No. 1'` (`market-sale-paths.ts:126-129`); a caller cannot pass a grade through the `sell_spot` route because the quote is built in `spotQuoteForLot` (`markets.ts:598-660`).
- The graded-lot gate at `market-channels.ts:481-496` blocks withdrawal/expiry from persisted lot fields, not caller flags.

## What is broken or missing for an AI agent

- **No flower cut/cull path exists.** The harvest completion path only grades catalog crops (`crop-completion.ts:1964-2010`) and there is no `sunflower_flowers` crop record; a cut-flower lot cannot be minted with a `florist_cull` grade.
- Even if a lot were stamped `florist_cull`, `gradeDiscountRate` would return the 5% default (`grade-discounts.ts:64`, `market-sale-paths.ts:58-60`) rather than treating it as unsellable.
- `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) lists `unsound`, `spoiled`, `rotten`, `unsafe`, `rejected`, `condemned`, `contaminated` but not `florist_cull`, so grade routing has no disposal signal at the donation gate.
- `regrade` capability: `lotConsumptionBlock` documents that "a regrade tool must clear the lot's grade before a blocked transfer can retry" (`food-safety.ts:404-415`), but no flower regrade tool exists.

## How to fix

1. Extend the cut/harvest path so a flower lot carries `grade: 'florist_a'|'florist_b'|'florist_c'|'florist_cull'` and a `cullCount`, derived from cut quality, not a caller flag.
2. Add the four grades to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) with `florist_cull` priced as unmarketable (zero quote at settlement).
3. Add `florist_cull` to `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) so the donation and neighbour-sale outlets block it.

## Evidence

- `src/farmbench/engine/crop-completion.ts:1964-2010`; `engine/markets.ts:598-660`; `tools/registry/market-channels.ts:481-516`; `engine/market-sale-paths.ts:126-129`; `engine/food-safety.ts:404-416`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { crop: 'sunflower_flowers', lotId: '<cull-lot>', quantity: 10, grade: 'florist_a' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: no such lot can be minted; if one were, the caller `grade` would be ignored at `markets.ts:598-660`. [[lat.md/crops#Crop quality and rotation memory]]
