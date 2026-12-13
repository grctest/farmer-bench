# Stage 5 - Count integrity

## Contract

`lat.md/tools.md#Observations`: `noticeCount` and `noticesDropped` are computed
from the same merged list, so the reported count is the total and the gap
between total and visible stays honest.

## What works (source-verified)

- `noticeCount: allNotices.length` (`observe-views.ts:5142`) is the full merged
  total, including synthetic cold-exposure notices - it does not understate
  the population.
- `noticesDropped = allNotices.length - notices.length` (4576) is exactly the
  gap between the total and the engine-capped list, and the invariant test
  `tests/unit/engine/enh-w43-observation-visibility.test.ts:73-76` pins
  `notices.length <= MAX_OBSERVED_NOTICES` and
  `noticesDropped === noticeCount - notices.length`.
- `actionableNotices` is separately reported (5144) rather than conflated with
  the total.

## What is broken or missing

- **N-01 (High):** at the prompt surface the list is further cut to 25
  (`providers/prompt.ts:693-700`) but `noticeCount` and `noticesDropped` are
  the pre-trim values copied from the observation. `noticeCount` remains the
  honest total; `noticesDropped` no longer equals
  `noticeCount - visibleNotices`, so the disclosed drop count is smaller than
  the drops the agent is actually experiencing. This is not a claim that
  `noticeCount` understates - it is that `noticesDropped` is stale after the
  prompt trim.
- **N-05 (Low):** `actionableNotices` is the pre-cap count (Stage 4), not the
  number of actionable notices visible.
- **N-04 (Low):** `noticeCount` can double-count a merged id if a synthetic
  comparator id collides with a persisted notice id (no dedup, Stage 2).

## Evidence

| Claim | Source |
| --- | --- |
| Count = merged total | `observe-views.ts:5142` |
| Drop count = total - capped | `observe-views.ts:4576` |
| Test pin | `tests/unit/engine/enh-w43-observation-visibility.test.ts:73-76` |
| Prompt re-trim without recount | `providers/prompt.ts:693-700` |
| Pre-cap actionable count | `observe-views.ts:5144` |

Runtime count reconciliation in a seeded burst: **not re-probed**.
