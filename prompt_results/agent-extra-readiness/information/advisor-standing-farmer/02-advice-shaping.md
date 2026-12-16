# Stage 2 — Advice shaping

Question: does `advisorAdvice` weight advice by standing without exposing hidden truth?

## What works

- `src/farmbench/engine/advisories.ts#advisorAdvice` computes the standing band (taking the more severe of the caller band and the derived one), selects `STANDING_WEIGHT` (good 1, watch 1.25, poor 1.5) and returns `standingWeight` with a qualifier line (source-verified, lines 66–115).
- It reads only cash, field count and standing - no hidden engine truth - and returns no `truth` field.

## What is broken or missing

- The weight is applied to nothing. The advice `lines` are built from `cashBand(cashCents)` (clear/tight/short) and the qualifier string; `standingWeight` is a returned number only. A band change from good to poor alters the qualifier sentence ("weight 1.50") but no other line, threshold or value (F1).

## Evidence

- Source-verified: `advisories.ts` lines 54–115.
