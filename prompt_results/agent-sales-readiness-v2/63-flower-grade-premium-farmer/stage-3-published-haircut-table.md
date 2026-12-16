# Stage 3 - Published haircut table

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `grade-discounts.ts#GRADE_DISCOUNTS`, `#CANONICAL_GRADE_DISCOUNTS` (84), `#DEFAULT_GRADE_DISCOUNT` (75), `market-sale-paths.ts#GRADE_DISCOUNTS` (re-export), `#gradeMultiplier` (744), `#GRADE_MULTIPLIERS` (729), `elevator.ts:319`.

## What works

- The florist ladder is present and monotone: `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65`.
- `CANONICAL_GRADE_DISCOUNTS` is the same object as `GRADE_DISCOUNTS` (not a copy), and `market-sale-paths` forwards the binding, so there is no parallel flower table to drift.
- `gradeMultiplier` derives from the same table, clamps to 0.25..1.5, and gives an unrecognised label `1 - default(0.05)` rather than a neutral 1 - an unknown flower grade cannot become a premium.

## What is broken

`cull` is one generic key shared with other commodities, so the table cannot tell a cull flower from a cull grain lot.

## Fix

Namespace flower grades or add a lot-class dimension to the lookup.
