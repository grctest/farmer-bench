# Stage 5 — Calibration

**Question:** does `FSA_CALIBRATED_REFERENCE_CENTS` provide a calibrated baseline
that the coupling builds on?

## What the source shows

- `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS` is
  the FSA ARC/PLC price-reference table. Its consumers are
  `src/farmbench/engine/fsa.ts` (line 101),
  `src/farmbench/engine/programs.ts` (line 282) and
  `src/farmbench/tools/registry/programs.ts` (line 191) — all program payment
  readouts.
- The macro coupling divides by `market.priceProfiles['corn'].basePriceCents`,
  which comes from the crop catalog base price (`scenario.ts` →
  `createMarketState`), not from the FSA reference table.
- No code path joins the two tables.

## Verdict

**Gap (F2, Low).** The coupling baseline is the catalog market base, not the
calibrated FSA reference, so the two "reference prices" for the same commodity
can disagree without any check. They serve different purposes (program payments
vs market deviation), so this is a documentation/consistency gap rather than a
wrong number.

## Fix

Either document explicitly that `FSA_CALIBRATED_REFERENCE_CENTS` is a program
authority outside the coupling (preferred), or add an advisory readout comparing
the two and a calibration band binding them.

## Evidence

Source-verified: `engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`,
`engine/fsa.ts`, `engine/programs.ts`, `engine/input-market.ts#commodityReferenceMovePct`.
