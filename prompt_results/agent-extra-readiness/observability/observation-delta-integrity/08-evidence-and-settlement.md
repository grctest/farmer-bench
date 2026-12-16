# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- A probe is straightforward and deterministic: call `get_observation` through the dispatcher, invoke a cash-and-notice action, call again with delta mode, then feed both observations to `observationDelta` offline - all pure functions over state.
- The delta is exact for fields/herds/workOrders/alerts/deadlines/postings/events by id, so a probe can assert set arithmetic on those.
- The first-call and new-day cases are trivially checkable.

## What is broken or missing

- No committed probe exists. `observationDelta` is exercised only through the dispatcher path (plus any unit tests), so the notice-count mismatch (stage 5) and NAV omission (stage 6) are unguarded.
- In `missing` fidelity, the after view can have stale `actionableNotices`, so the delta would inherit the desync; nothing tests it.

## Fix

- Add a unit test with handcrafted observations: (a) same day, one notice added and one dropped -> `noticeCountDelta` reconciles with `changes.notices`; (b) previous has no NAV and current does -> NAV change reported; (c) cash change with one posting -> posting id present; (d) unchanged -> no delta sections; (e) new day -> full view.
