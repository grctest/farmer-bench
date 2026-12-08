# Findings and fixes

Ranked by severity. Runtime not re-probed.

## Critical

None.

## High

None.

## Medium

### NC-01: actionable notices are dropped by id-tail with no severity ranking

Re-verified: `src/farmbench/engine/observe-views.ts:3508-3542` (priority set `:3518-3527`, `keptOther` tail slice `:3531-3533`, final `byId` sort `:3541`); `NoticeObservation` still has no severity (`engine/observe.ts:1448-1460`) (source-verified).

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe-views.ts#buildObservationTail` (`observe-views.ts:3508-3541`), `src/farmbench/engine/observe.ts#NoticeObservation` (`observe.ts:1448-1460`).
- Why: `NoticeObservation` has no severity. Once more than 100 actionable notices exist, `keptOther = actionable.slice(-(100 - keptPriority.length))` discards the id-tail. The only priority is a pond heuristic (`priorityIds`, `3518-3527`), so a high-impact non-pond notice can be dropped while a low-impact pond notice is kept. The agent sees `noticesDropped` but not which notices were lost.
- Exact fix: add `severity` (or a numeric `priority`) to `NoticeState`/`NoticeObservation`, sort actionable notices by `(priority desc, id)`, and slice the tail. Alternatively extend `priorityIds` with an `alertPriority`-style table keyed by notice code.
- Positive regression: 120 actionable notices, one critical `WITHDRAWAL_ACTIVE`: the critical notice is retained and `noticesDropped === 20`.
- Negative regression: 50 notices: every notice is retained and `noticesDropped` is omitted.

## Low

### NC-02: cold-exposure notices are appended after the cap, breaking the count identity

Re-verified: `notices: [...notices, ...coldExposureNotices]` and `noticeCount: state.notices.length` at `src/farmbench/engine/observe.ts:3255-3258`; `coldExposureNotices` built from comparators at `:3151-3161`; `noticesDropped`/`actionableNotices` are computed from `allNotices` only (`observe-views.ts:3542,4106`) (source-verified).

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:3255-3258`), `coldExposureNotices` (`observe.ts:3151-3161`).
- Why: `notices` returns `[...cappedNotices, ...coldExposureNotices]`, so `notices.length` can exceed `MAX_OBSERVED_NOTICES` and `noticeCount` (`state.notices.length`), and those synthetic notices are missing from `noticesDropped` and `actionableNotices`.
- Exact fix: fold `coldExposureNotices` into `allNotices` before the actionable/passive split, or put them in a separate `coldExposureAdvisories` field and keep `notices` capped.
- Positive regression: with many exposed machines, `notices.length <= 100` and `noticeCount - notices.length === (noticesDropped ?? 0)`.
- Negative regression: no cold-exposure comparators: output unchanged.

### NC-03: dedup suffixes are unpadded, so id order is stable but not numeric

Re-verified: `uniqueId` starts at suffix 2 with no padding (`src/farmbench/core/ids.ts:134-143`), `uniqueNoticeId` delegates (`:198-203`), and `byId` is code-unit comparison (`engine/observe-alerts.ts:3525-3535`) (source-verified).

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/core/ids.ts#uniqueId` (`ids.ts:134-143`), `observe-views.ts:3541`.
- Why: suffixes run `-2`, `-3`, ... `-10`; code-unit sorting places `BASE-10` before `BASE-2`. The view is stable across phases but does not reflect creation order, which can mislead an agent reading the list as chronological.
- Exact fix: zero-pad the suffix (`-0002`) or sort by `(base, numeric suffix)` in a notice-specific comparator.
- Positive regression: 12 same-base notices sort `-2` ... `-12` in numeric order.
- Negative regression: unique ids with no suffix keep their current order.

## New findings (enhancement pass)

### NEW-01: `actionableNotices` is a pre-cap total, so it can exceed the visible notice list

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe-views.ts:3508-3510,4106`; `src/farmbench/engine/observe.ts:2017,3258`
- Why: `actionableNotices` is `actionableNotices.length` computed from all persisted notices before the 100-notice cap, while `notices` is capped. When the cap binds, an agent can see `actionableNotices: 120` next to a 100-entry `notices` list and `noticesDropped: 20` with no way to tell how many actionable notices survived or whether the dropped ones carried enabling tools. The field doc ("Count of notices carrying an enabling read/action tool") does not say it is a pre-cap total.
- Fix: publish both a total and a retained count (e.g. `actionableNotices` = retained, `actionableNoticesTotal` = pre-cap), or add `actionableDropped`. Keep `noticesDropped` semantics unchanged.
- Positive regression: 120 actionable + 5 passive notices: `actionableNotices` equals the number of actionable entries in `notices`, and `actionableNoticesTotal` is 120.
- Negative regression: below the cap both counts equal the number of actionable notices and no extra field changes the existing payload shape.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| NC-01 | Confirmed (source-verified at current lines) |
| NC-02 | Confirmed (source-verified at current lines) |
| NC-03 | Confirmed (source-verified at current lines) |
| NEW-01 | New - Low - pre-cap actionable count has no retained counterpart |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. No proposed fix regresses another consumer: NC-01/NC-02 touch the notice slice only, NC-03 touches id allocation used by other entities - the report's per-notice comparator fix avoids changing global `uniqueId` ordering, and the alternative zero-padding would change ids in every consumer, so the comparator approach is the safer one. Runtime not re-probed.
