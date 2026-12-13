# Stage 5 - Grade multipliers: are `gradeMultiplier` / `GRADE_MULTIPLIERS` consumed?

## What the loop needs

The canonical grade table should be what animal-product sales read, so a grade cannot price differently by outlet.

## Source trace

- `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS` (725-733) is derived from `GRADE_DISCOUNTS`; `#gradeMultiplier` (740-744) reads it with a default fallback.
- Live animal-product callers: wool (`animal-enterprises.ts:286`, `animal-care.ts:638`), calf/cull processing (`livestock-processing.ts:1096`), sheep auction (`registry-livestock-depth.ts:409`), processor delivery (`registry-livestock-depth.ts:784`, `markets.ts:1665/1670/1678/1685`), wool apiary/grade helpers (`registry-apiary-harvest.ts:283-308`), honey seller grade (`registry-livestock-sales.ts:238`, `1587`).
- Fish is the documented exception: `FISH_GRADE_MULTIPLIER` (animal-enterprises.ts:108-114) is a separate table, used at harvest and sale.

## What works

`GRADE_MULTIPLIERS` is read on real settlement paths for wool, carcass and live-animal sales; it is not dead.

## What is broken or missing

- Eggs bypass it for their lot shell table (see the egg audit, F-19-01).
- Fish uses a parallel table; `lat.md/livestock-systems.md` documents fish grades as distinct, so this is intended, but the two tables must be kept in sync manually.

## Fix

None for wool/carcass. Consider expressing `FISH_GRADE_MULTIPLIER` in terms of the canonical table or documenting the divergence explicitly.
