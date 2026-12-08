# Findings and fixes - Weed-program farmer

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 2.

## F-41-1 - Resistance gate is mode-blind, blocking rotation

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision` (`:31-34`), `#sprayThresholdBlock` (`:256-268`); `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:617-726`).
- Why: the gate blocks at the peak resistance across all modes, not the mode
  being applied. Rotation to a clean chemistry is refused, defeating the
  persona's multi-pass resistance path.
- Re-verified: `src/farmbench/tools/registry/field-work-resistance.ts:31-34`
  (`sprayResistanceDecision` returns the peak and blocks at 0.9), `:256-268`
  (`RESISTANCE_LIMIT`), `src/farmbench/engine/agronomy.ts:617-726`
  (`fieldMoaResistance` reduces only `peak`). Confirmed High (source-verified).
- Fix assessment: valid as written; the mode-specific gate should reuse
  `resistanceFactorAfterSpray`'s per-mode map rather than the peak scalar.
- Exact fix: derive the booked product's mode and evaluate that mode's factor;
  keep the peak readout as advisory. Return a coded `RESISTANCE_LIMIT` with an
  enabling non-chemical alternative only when the booked mode is saturated.
- Positive regression: mode A at 0.95 still allows a mode B pass.
- Negative regression: mode A at 0.95 refuses another mode A pass.

## F-41-2 (Medium; scope expanded) - Completed control never credits the seedbank, and efficacy is ignored

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/agronomy.ts:1425-1436`; `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (`:1249-1266`); `src/farmbench/engine/application-constraints.ts#weedToolDecision` (`:911-966`).
- Why: the Night caller always passes `controlled: false`, so the 0.18
  drawdown is unreachable; a completed pass only sets `escaped = false`. Worse,
  `weedControl` is a boolean, so a 0.55-efficacy weeder pass suppresses escape
  growth exactly like a full hoe pass. The agent cannot measurably reduce the
  bank and cannot tell a weak pass from a strong one in the seedbank.
- Re-verified: `src/farmbench/engine/agronomy.ts:1425-1436` still passes
  `controlled: false`; `src/farmbench/engine/soil.ts:1249-1266` still has the
  flat 0.18 control term against day-scaled growth/cover; `:911-966` still
  returns a scalar efficacy. Confirmed Medium (source-verified).
- Scope correction: `weedControl` is `weededRecently` (`agronomy.ts:445-469,
  1417-1421`), which counts only completed `weed` operations. A herbicide pass
  has **no** seedbank effect at all (it does not even clear `escaped`), so the
  stage-2 note "a completed herbicide or mechanical pass only flips
  `escaped` to false" is wrong for herbicide. The same root cause covers both:
  control inputs are not wired into the seedbank.
- Fix assessment: valid as written; align the control term to `days` before
  wiring `controlled: true` or a single tick would subtract 0.18.
- Exact fix: count completed material passes per field-tick and call
  `advanceWeedSeedbank` with `controlled: true` (and a day-scaled control term),
  or feed the pass efficacy into a continuous escape share. Align the `days`
  scaling across growth and control terms.
- Positive regression: a season with several full-efficacy passes ends with a
  lower seedbank than an unmanaged control.
- Negative regression: a 0.55-efficacy pass lowers the bank less than a full
  pass, and no pass leaves the growth-only trajectory unchanged.

## F-41-3 - Rotation weed pressure assumes sorted history

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` (`:1715-1736`).
- Why: it uses `records.at(-1)` as "last" and `records.slice(-3)` as "recent"
  without ordering by `yearIndex`. If history is not append-ordered, the
  legume-before credit and the same-crop streak attach to the wrong years.
- Re-verified: `src/farmbench/engine/crop-quality.ts:1715-1736` unchanged.
  Current writers do append chronologically (`field-history.ts:23-35`,
  `field-zones.ts:413-426`; `mergeZonedHistoryToField` sorts at `:432-455`), so
  this is defensive hardening, not a live miscompute. Confirmed Low.
- Exact fix: sort a copy by `yearIndex` before reading.
- Positive regression: shuffled history yields the same pressure as sorted history.
- Negative regression: the sorted case produces the documented value.

## F-41-4 - Stale remediation note: M-41-1 is not reproducible

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (`:770-812`), `#ledgerRecordsWeedOrder` (`:738-746`), `#withWeedOrderTags` (`:748-763`).
- Why: the note says a charge is suppressed when any ledger memo merely
  contains `(<order.id>)`. Current dedupe uses a structured `orderIds` tag
  (`weed-pass-order:<id>`), not memo substring matching, so the described
  collision no longer exists.
- Re-verified: `src/farmbench/engine/agronomy.ts:734-763` (tag helpers),
  `:770-812` (live charge path). The memo helper
  `application-constraints.ts:1598-1610` is exact-match and has no caller.
  Confirmed Low (source-verified).
- Exact fix: mark the remediation entry resolved and cite the tag authority.
- Positive regression: next audit does not re-report it.
- Negative regression: no engine change (documentation only).

## New findings (enhancement pass)

None. The seedbank/herbicide scope gap found during re-verification is recorded
as a scope correction on F-41-2 rather than a separate finding, because it has
the same root cause (control inputs are not wired into `advanceWeedSeedbank`).

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-41-1 | Confirmed (High); fix Valid as written |
| F-41-2 | Corrected (Medium): scope expanded (herbicide passes also uncounted) |
| F-41-3 | Confirmed (Low); defensive only today |
| F-41-4 | Confirmed (Low) |

Totals: 3 confirmed, 1 corrected, 0 invalidated, 0 new. Runtime not re-probed;
all dispositions are source-verified.
