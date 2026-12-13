# Stage 3 - Cap mechanics

## Contract

`lat.md/tools.md#Observations`: "Notice volume is capped by one bounded,
actionable-first slice that also includes cold-exposure comparator notices;
`noticeCount` and `noticesDropped` are computed from the same merged list, so
the published notice ids are fully sorted and the cap is never exceeded."

## What works (source-verified)

`MAX_OBSERVED_NOTICES = 100` (`engine/observe-views.ts:31`, re-exported by
`engine/observe.ts:2970`). The selection in
`engine/observe-views.ts#buildObservationTail` (lines 4526-4576) is:

1. `allNotices` = mapped `state.notices` + synthetic cold-exposure notices
   (4493-4541).
2. Split into `actionableNotices` (has `enablingTool`) and `passiveNotices`
   (4542-4550).
3. `priorityIds` = actionable notices whose code starts with `POND_` or whose
   tool is `manage_fish_pond`/`harvest_fish_pond` (4552-4560).
4. `keptPriority` = all priority notices (4562-4564).
5. `keptOther` = non-priority actionable, last `100 - keptPriority.length`
   in append order (4565-4567).
6. `keptActionable = [...keptOther, ...keptPriority].slice(-100)` (4568-4570).
7. Passive notices fill whatever room is left, last-N in append order
   (4571-4575).
8. Final list sorted by id; `noticesDropped = allNotices.length - notices.length`
   (4575-4576).

The cap is never exceeded (step 6 guarantees it), a burst does push older
notices out, and the visible ids are fully sorted (Stage 4).

## What is broken or missing

- **N-01 (High) - the provider prompt re-trims the capped list to its last 25
  id-sorted entries.** `src/farmbench/providers/prompt.ts#buildDayPrompt`'s
  first trim step is
  `value.notices.length <= 25 ? null : {...value, notices: value.notices.slice(-25)}`
  (lines 693-700). It runs whenever the rendered prompt exceeds the budget
  (866-873). Because `notices` is id-sorted, this keeps the lexicographically
  largest 25 ids - it discards the engine's actionable-first priority entirely.
  `noticeCount` and `noticesDropped` are not recomputed, so the prompt can show
  25 notices while `noticesDropped` reports only the engine-cap drops; the
  actual number hidden from the agent is larger. No test covers this trim
  (content search for `trimmedSections`/`slice(-25)` in `tests/` returns
  nothing).
- **N-02 (Medium) - priority protection is pond-only and unbounded.** The only
  protected class is pond notices (`priorityIds`, 4552-4560). If pond notices
  alone reach 100, `keptActionable`'s final slice keeps only pond notices and
  every other actionable notice - including withdrawal, disease or cash-flow
  notices - is dropped. A burst of one protected class can starve all other
  actionable notices. No severity field exists to arbitrate (N-03).
- **N-07 (Low) - fragile slice arithmetic.** When
  `keptPriority.length > MAX_OBSERVED_NOTICES`, `keptOther` uses
  `.slice(-(100 - keptPriority.length))` = `.slice(positive)` and keeps *all
  but the first* items; correctness then depends on the final `.slice(-100)`
  trimming them again (4565-4570). It works today but is easy to break.

## Evidence

| Claim | Source |
| --- | --- |
| Cap = 100 | `observe-views.ts:31` |
| Selection order | `observe-views.ts:4526-4576` |
| Prompt re-trim to 25 | `providers/prompt.ts:693-700,866-873` |
| Pond-only priority | `observe-views.ts:4552-4564` |
| No trim test | content search over `tests/` |

Runtime notice burst: **not re-probed**.
