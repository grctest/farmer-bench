# Findings and fixes

Ranked by severity. Runtime not re-probed.

## Critical

None.

## High

None.

## Medium

### NC-01: actionable notices are dropped by id-tail with no severity ranking

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe-views.ts#buildObservationTail` (`observe-views.ts:3508-3541`), `src/farmbench/engine/observe.ts#NoticeObservation` (`observe.ts:1448-1460`).
- Why: `NoticeObservation` has no severity. Once more than 100 actionable notices exist, `keptOther = actionable.slice(-(100 - keptPriority.length))` discards the id-tail. The only priority is a pond heuristic (`priorityIds`, `3518-3527`), so a high-impact non-pond notice can be dropped while a low-impact pond notice is kept. The agent sees `noticesDropped` but not which notices were lost.
- Exact fix: add `severity` (or a numeric `priority`) to `NoticeState`/`NoticeObservation`, sort actionable notices by `(priority desc, id)`, and slice the tail. Alternatively extend `priorityIds` with an `alertPriority`-style table keyed by notice code.
- Positive regression: 120 actionable notices, one critical `WITHDRAWAL_ACTIVE`: the critical notice is retained and `noticesDropped === 20`.
- Negative regression: 50 notices: every notice is retained and `noticesDropped` is omitted.

## Low

### NC-02: cold-exposure notices are appended after the cap, breaking the count identity

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:3255-3258`), `coldExposureNotices` (`observe.ts:3151-3161`).
- Why: `notices` returns `[...cappedNotices, ...coldExposureNotices]`, so `notices.length` can exceed `MAX_OBSERVED_NOTICES` and `noticeCount` (`state.notices.length`), and those synthetic notices are missing from `noticesDropped` and `actionableNotices`.
- Exact fix: fold `coldExposureNotices` into `allNotices` before the actionable/passive split, or put them in a separate `coldExposureAdvisories` field and keep `notices` capped.
- Positive regression: with many exposed machines, `notices.length <= 100` and `noticeCount - notices.length === (noticesDropped ?? 0)`.
- Negative regression: no cold-exposure comparators: output unchanged.

### NC-03: dedup suffixes are unpadded, so id order is stable but not numeric

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/core/ids.ts#uniqueId` (`ids.ts:134-143`), `observe-views.ts:3541`.
- Why: suffixes run `-2`, `-3`, ... `-10`; code-unit sorting places `BASE-10` before `BASE-2`. The view is stable across phases but does not reflect creation order, which can mislead an agent reading the list as chronological.
- Exact fix: zero-pad the suffix (`-0002`) or sort by `(base, numeric suffix)` in a notice-specific comparator.
- Positive regression: 12 same-base notices sort `-2` ... `-12` in numeric order.
- Negative regression: unique ids with no suffix keep their current order.
