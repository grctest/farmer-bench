# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/quotes.ts` grade schedule read (`:391`), `src/farmbench/engine/observe-views.ts` sales slices, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`.

## What works

The read-only quote tool publishes the canonical grade schedule (`canonicalGradeDiscounts`) including the florist ladder, and the sales observation exposes saleable lots with grade, unit and quality haircuts plus buyer standing. An agent can therefore see its lot's stored grade, the published haircut and its standing before selling.

## What is broken

The grade schedule readout is the whole table; it does not say which grades the florist channels accept, nor show the combined grade × standing price for a specific lot (that requires a per-lot quote).

## Fix

Add an accepted-grade list per channel and a per-lot effective price preview to the saleable-lot row.
