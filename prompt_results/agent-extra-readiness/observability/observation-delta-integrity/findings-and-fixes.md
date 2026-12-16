# Findings and fixes - observation delta integrity

**Verdict: READY-WITH-GAPS.** Record-level deltas are exact and the full-view
reset is right, but notice counts and NAV can disagree with the change sets.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Notice count delta does not reconcile with notice changes

- Evidence: `src/farmbench/engine/observe.ts#observationDelta` computes
  `noticeCountDelta` from `noticeCount` (observe.ts:4790-4792), which is the
  merged total from `src/farmbench/engine/observe-views.ts` (observe-views.ts:6015),
  while `changes.notices` diffs the capped, id-sorted visible slice
  (observe.ts:4764; cap at 5179-5213).
- Impact: a phantom or suppressed notice change can make the agent act on stale
  or invented state - exactly the risk the lens names.
- Fix: derive the count delta from the visible list, or add a separate
  `noticeTotalDelta`, and document the cap in the delta type.

## Medium

### F2 - NAV change is silent when one side has no NAV

- Evidence: `navCents` emitted only when both sides are numbers
  (observe.ts:4753-4757).
- Impact: absent is indistinguishable from unchanged.
- Fix: emit an explicit unavailable marker, or ensure NAV is always present in
  the baseline (observe.ts:4397-4399).

### F3 - Cash delta has no posting evidence

- Evidence: `financeDelta` from finance fields (observe.ts:4734-4757);
  `changes.postings` covers only the current day's postings
  (observe-views.ts:5232-5248).
- Fix: attach the posting ids that moved cash, or a posting diff.

### F4 - `noticesDroppedDelta` is asymmetric and `noticesDropped` is not a delta

- Evidence: both-sides guard (observe.ts:4793-4802) while `noticesDropped` is
  copied from current (4793-4795); `noticesDropped` is omitted at zero upstream
  (observe.ts:4383).
- Fix: treat absent as zero and emit only the delta.

### F5 - Delta mode is undiscoverable and compares across fidelity changes

- Evidence: no `mode` in the `get_observation` schema
  (`src/farmbench/tools/registry/observe.ts`, observe.ts:316-320); baseline is
  the last projected view per session (dispatcher-transcript.ts:91-98).
- Fix: declare `mode`; reset the baseline when the observability level changes.

## Low

### F6 - No alerts/deadlines count deltas

- Evidence: `changes` has alerts/deadlines but the delta reports only work-order
  and notice counts (observe.ts:4785-4802).
- Fix: add counts or document why not.

### F7 - No committed delta probe

- Evidence: no unit test of `observationDelta` found in the tree (stage 8).
- Fix: add the five-case unit test.

## Verified working (not findings)

- Record diffs are exact by id: added/changed/removedIds
  (observe-alerts.ts:2834-2855).
- Work-order count delta reconciles with the work-order change set by
  construction.
- A new day (or first call) returns the full observation
  (observe.ts:4726-4732).
- An unchanged pair produces no delta sections (observe.ts:4759-4805).
- The dispatcher computes the delta on the same projected view the agent saw
  (dispatcher-transcript.ts:91-98).
