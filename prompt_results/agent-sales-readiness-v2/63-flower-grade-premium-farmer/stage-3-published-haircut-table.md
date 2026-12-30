# Stage 3 — Published haircut table

**Status: works for the table; the terminal `cull` rate is unreachable at the cull outlet (see Stage 7 / H1).**

- Probe: `bun .../probes/probe-flower-grade-premium.ts 1` (`get_quality_schedule`).
- Observed: `florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65`.
  `get_quality_schedule.defaultDiscountRate` resolves `'US No. 1'` to `0`, not the
  fallback. The ladder surface in `get_observation` shows the same 0/8/22/65.
- Ledger delta: 0 (read-only).
- Symbols inspected: `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`,
  `#CANONICAL_GRADE_DISCOUNTS`, `#DEFAULT_GRADE_DISCOUNT`, `#gradeDiscountResolution`,
  `#gradeDiscountLadder`, `#worstGrade`;
  `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` (alias),
  `#gradeDiscountFromPriceCents`, `#qualityAdjustedPriceCents`, `#GRADE_MULTIPLIERS`,
  `#gradeMultiplier`; `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES`.

## Trace

- Every emitted flower grade (`FLOWER_GRADES` = a/b/c/cull) is present in
  `GRADE_DISCOUNTS`; no parallel flower table exists (`rg` over `src/farmbench` finds
  only the canonical table and the forwarding alias in `market-sale-paths.ts`).
- `qualityAdjustedPriceCents(price, grade)` is the single price haircut helper; its
  `gradeDiscountRate` reads `GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT (0.05)`.
- `GRADE_MULTIPLIERS` is derived from the same table, and `gradeMultiplier` sends unknown
  grades to `1 - 0.05 = 0.95`, i.e. a discount, never neutral/premium.
- `honeyGrade` uses a parallel, honey-specific B/C/processing ladder
  (`apiary-quality.ts`) — a product-specific analogue, not a duplicate of the grain table.

## Caveat

`cull` is a shared generic key also used by the shared `UNSOUND_LOT_GRADES` set
(`food-safety.ts:561-571`), which treats `cull` as unfit for human consumption. That
collides with the flower `cull` finale and makes the `0.65` haircut unreachable through
`flower_cull` (Stage 7, finding H1). Flower provenance is distinguishable at the lot
(`isFlowerLot` / `storageQuality.handlingClass === 'ornamental'`) but the shared grade
set does not consult it.
