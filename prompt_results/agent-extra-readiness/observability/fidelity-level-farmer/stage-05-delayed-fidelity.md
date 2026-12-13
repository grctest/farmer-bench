# Stage 5 - Delayed fidelity

Do delayed views ever surface a record dated later than the simulated current day?

## Contract

`lat.md/providers.md#Fidelity and perturbation`: `delayed` strips current-day
notices, postings and events and keeps only expired alerts. The audit criterion
is stricter: no record dated *later* than today.

## What the source shows (verified)

Main observation (`src/farmbench/runner/observability.ts:213-240`):

- `notices`: kept only when `notice absolute day < current absolute day`
  (`:218-220`) - current and future notices are both hidden. Correct.
- `activity.postings` and `activity.events`: set to `[]` (`:221-225`) - the
  whole history is removed, not only current-day entries, although the note says
  "Current-day postings and events are withheld until the next day close"
  (`:234-237`).
- `alerts`: kept when `expiresAtTick` is absent **or** `<= tick` (`:226-230`).
  An alert created today with no expiry survives, so "keeps only expired
  alerts" is not what the code does.
- `noticeCount` / `noticesDropped` are not recomputed after the notice filter.

Tool reads (`applyAgentObservability`, `:431-434,470-505`):

- Only keys in `CURRENT_DAY_KEYS` (`:283-289`) are touched, and
  `isCurrentDayRecord` matches `day === currentDay` exactly (`:490-505`).
  Records dated **after** today are kept; a record with `day` equal to today but
  no `yearIndex` is treated as current even if it belongs to another year.
- `isCurrentDayRecord` on an array uses `Array.some` (`:494-496`), so when the
  filtered entries are themselves arrays, an inner array containing any
  current-day record is dropped whole and its earlier records are lost
  (over-deletion). `withoutCurrentDay` also does not recurse into object
  properties whose key is not a `CURRENT_DAY_KEY` (`:482-486`), so nested
  current-day records under other keys survive (under-filtering).

## Defects

- **FL-03 (Medium)** - future-dated records leak, nested current-day children
  delete whole parents, and the year check is ambiguous.
- **FL-04 (Medium)** - all postings/events are cleared (not just today's) and
  `noticeCount` stays at its pre-filter value.

## Verdict

**Not guaranteed.** The main observation hides current and future notices
correctly, but the rest of the projection is neither as-of nor count-consistent.
