# Findings and fixes - Weed-program farmer

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 2.

## F-41-1 - Resistance gate is mode-blind, blocking rotation

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision` (`:31-34`), `#sprayThresholdBlock` (`:256-268`); `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:617-726`).
- Why: the gate blocks at the peak resistance across all modes, not the mode
  being applied. Rotation to a clean chemistry is refused, defeating the
  persona's multi-pass resistance path.
- Exact fix: derive the booked product's mode and evaluate that mode's factor;
  keep the peak readout as advisory. Return a coded `RESISTANCE_LIMIT` with an
  enabling non-chemical alternative only when the booked mode is saturated.
- Positive regression: mode A at 0.95 still allows a mode B pass.
- Negative regression: mode A at 0.95 refuses another mode A pass.

## F-41-2 - Completed control never credits the seedbank, and efficacy is ignored

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/agronomy.ts:1425-1436`; `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (`:1249-1266`); `src/farmbench/engine/application-constraints.ts#weedToolDecision` (`:911-966`).
- Why: the Night caller always passes `controlled: false`, so the 0.18
  drawdown is unreachable; a completed pass only sets `escaped = false`. Worse,
  `weedControl` is a boolean, so a 0.55-efficacy weeder pass suppresses escape
  growth exactly like a full hoe pass. The agent cannot measurably reduce the
  bank and cannot tell a weak pass from a strong one in the seedbank.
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
- Exact fix: mark the remediation entry resolved and cite the tag authority.
- Positive regression: next audit does not re-report it.
- Negative regression: no engine change (documentation only).
