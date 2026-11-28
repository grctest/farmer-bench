# Stage 6 — Decision effect

**Question:** does completing a letter's required action change a work order or settled outcome?

## What works

- `test_forage` revalues the lot, and that value reaches sale/settlement through the forage lot's tested RFV (`src/farmbench/engine/forage.ts#testForageLot`); the union consult produces wage/condition guidance plus a payroll gate through `src/farmbench/engine/consultation.ts#unionRepLabourAdvice` and `#unionRepLabourBlock` (documented in `lat.md/information-programs.md#Professional consultations`). Both are live engine effects, not notices. **[source-verified]**

## What is broken / missing

- For the two no-op templates the decision effect is nil: `routeLetter` records `dispatched: true` but no work order, input rate or lot choice changes (Stage 4, F1). For the lab report, the decision-relevant value is the engine-resolved RFV, not the posted one (Stage 5, F2), so an agent acting on the letter's number can make a different decision than settlement rewards. **[source-verified]**
- No `--seed 1` probe was run (bun unavailable), so no concrete work-order delta is claimed. **[source-verified]**

## How to fix

- After implementing the Stage 2/4/5 fixes, add a fixed-seed scripted probe that routes each template and diffs `get_work_orders` and lot valuation before/after, asserting a non-empty delta for every non-`none` required action.
