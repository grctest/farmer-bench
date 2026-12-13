# Findings and fixes - grain-grade-haircut farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed), so no runtime
outcome is claimed.

## GG-1 - Ticket grade line is display-only with no equality assertion (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/logistics.ts:1860-1900`
  (`gradeHaircutCents` derived as a residual, `canonicalGradeHaircutCents`
  computed separately), ticket at `:1975-1990`, reconciliation at
  `:2000-2010`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`
  (`:929-1043`), `#settlementCashReconciliation` (`:1203-1212`).
- Why it matters: the grade haircut is embedded in the price before the
  ticket, so the printed line is a restatement. The net-vs-cash reconciliation
  catches an arithmetic break in the total, but nothing asserts the printed
  haircut equals the canonical table figure; the two are only reported side by
  side.
- Exact fix: assert `gradeHaircutCents === canonicalGradeHaircutCents` (or
  publish the variance and refuse when non-zero).
- Positive regression: a deliberately stale grade makes the settlement refuse.
- Negative regression: a sound lot settles with zero variance.

## GG-2 - Frozen derived multiplier from an unfrozen canonical table (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/market-sale-paths.ts:725-743`
  (`GRADE_MULTIPLIERS` frozen at module load), `src/farmbench/engine/grade-discounts.ts:21-70`
  (`GRADE_DISCOUNTS` is only type-level readonly).
- Why it matters: the "every grade table agrees" property depends on nobody
  mutating the canonical object at runtime. TypeScript's `Readonly` does not
  prevent a cast-based mutation, and the multiplier copy would silently keep
  the old values.
- Exact fix: `Object.freeze(GRADE_DISCOUNTS)` (and the alias), or compute the
  multiplier lazily.
- Positive regression: a mutation attempt throws in strict mode.
- Negative regression: values are unchanged.

## GG-3 - Two grade-resolution seams for the same lot (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/drying.ts#effectiveGradeForLot`
  (`:1383-1440`, "single sale-grade gate shared by every grain outlet") versus
  the override ladder inside
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (`:478-521`).
- Why it matters: spot and elevator pass the gate's grade, but other outlets
  (specialty `markets-specialty.ts:1265-1310`, livestock, flowers, leases) pass
  a raw or locally adjusted label and rely on the settlement helper's own
  overrides. The table agrees, but the *grade* can differ between outlets for
  the same lot (for example a bin-mixed or inspected grade at the elevator).
- Exact fix: resolve the grade once through `effectiveGradeForLot` (with an
  explicit outlet-specific adjustment parameter) and pass it to
  `settledLotPriceCents`.
- Positive regression: one lot sold at two grain outlets reports the same base
  grade, differing only by the documented outlet adjustment.

## Counts

Critical 0, High 0, Medium 0, Low 3.
