# Stage 5 - Count integrity

Question: does `noticeCount` report the total while the returned list is
truncated, without claiming an undercount?

**Result: honest at the engine seam, inconsistent after that.** The engine's
counts reconcile exactly. The provider prompt and the observability transforms
then change the list without keeping the counts in step.

## The engine seam (works)

In `src/farmbench/engine/observe-views.ts#buildObservationTail`:

- `allNotices` is the merged persisted + synthetic list (lines 5184-5199).
- `notices` is the capped list (lines 5230-5233).
- `noticeCount: allNotices.length`, `noticesDropped: allNotices.length -
  notices.length`, `actionableNotices: actionableNotices.length` (lines
  6036-6038).

`src/farmbench/engine/observe.ts#buildObservation` copies them onto the
observation (lines 4382-4385), omitting `noticesDropped`/`actionableNotices`
when zero. So at this seam `noticeCount = notices.length + noticesDropped`, and
`actionableNotices` counts the full merged feed, not the visible slice. This is
what `tests/unit/engine/enh-w43-observation-visibility.test.ts` (line 77) and
`tests/unit/engine/wave4-observation-fixes.test.ts` assert. The reported count is
the total; it does not understate the number of dropped notices here.

## M3 - Observability transforms leave the notice counters stale

- **Evidence:** `src/farmbench/runner/observability.ts#applyObservability`:
  - `delayed` filters notices by date (lines 213-220) and leaves `noticeCount`,
    `noticesDropped` and `actionableNotices` untouched (lines 216-239).
  - `missing` drops each record with a 20% draw through
    `withoutRecord` (lines 151-159, 249), then sets only
    `noticeCount: notices.length` (line 265). `noticesDropped` and
    `actionableNotices` keep their pre-transform values.
- **Live caller chain:** `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
  calls `applyObservability` for `get_observation` (lines 91-94), and
  `src/farmbench/providers/prompt.ts#buildDayPrompt` calls it before rendering
  the prompt (lines 540-543). `src/farmbench/runner/observability.ts#applyAgentObservability`
  applies the same projection to other read tools.
- **Impact:** at `missing`, a view can say `noticeCount: 80` and
  `noticesDropped: 50`, implying a total of 130, when the true merged total was
  150. At `delayed`, `noticeCount` counts today's withheld notices while the
  list omits them, and `noticesDropped` no longer accounts for the gap. The
  observability note discloses that records are missing, but the numeric gap
  published beside the list is wrong.
- **Fix:** recompute `noticeCount`, `noticesDropped` and `actionableNotices`
  from the transformed list plus a preserved `noticesHiddenByObservability`
  count, or label the fields `noticeCountBeforeObservability` and
  `noticesDroppedBeforeObservability`; never publish a `noticeCount` that is not
  the total it claims to be.

## H1 (cross-reference) - Prompt trim changes the list without any count

`src/farmbench/providers/prompt.ts#buildDayPrompt` slices notices to 25
(lines 701-708) and leaves `noticeCount`, `noticesDropped` and
`actionableNotices` on the rendered body. With exactly 100 merged notices and
no engine drops, the prompt shows `noticeCount: 100`, no `noticesDropped`, and
25 notice rows. The agent's only documented way to reconcile the list with the
count is `noticesDropped` (`lat.md/tools.md#Observations`), so the remaining 75
are indistinguishable from "not dropped". Detail and fix in
[04-id-sort-semantics.md](04-id-sort-semantics.md).

## L5 - Delta-mode notice arithmetic is lossy at the edges

- **Evidence:** `src/farmbench/engine/observe.ts#observationDelta` (lines
  4723-4813) computes
  `noticeCountDelta = noticesAdded - noticesRemoved + noticesDroppedDelta`
  (lines 4765-4769). `changes.notices.removedIds` comes from
  `optionalChanges('notices', previous.notices, current.notices)`
  (`src/farmbench/engine/observe-alerts.ts#optionalChanges`, line 2826) over the
  *visible* lists.
- **Impact:** since `state.notices` is never pruned, a removed id in a delta is
  always a cap eviction, but the delta presents it exactly like a resolved
  notice. Conversely the `noticesDroppedDelta` field is emitted as `0` when
  both sides are `undefined` even if `noticeCountDelta` is non-zero (lines
  4805-4809), so a reader cannot tell "no drops changed" from "drops not
  reported".
- **Fix:** include `evictedIds` separately from `removedIds`, and omit
  `noticesDroppedDelta` unless both sides are known (or emit it with an
  explicit `basis: 'unknown'`).

## M5 - The oversized tool-result preview preserves alerts but not notices

- **Evidence:** `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
  (lines 246-281) runs after the observation projection. When the result exceeds
  `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES` (512 KiB), it returns
  `{ truncated, bytes, limit, digest, critical?, preview }`.
  `#decisionCriticalPreview` (lines 185-243) extracts only alerts, deadlines,
  `cashFlow` and due herd care - there is no notice branch. The preview is a
  fixed-length prefix of the serialized observation, so nothing guarantees the
  notices array falls inside it, and the critical payload never carries a
  notice or its counts at all.
- **Live caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool`
  (lines 1048-1054) applies this to every `get_observation` result.
- **Impact:** a late-season observation that crosses 512 KiB loses the whole
  notice list, including `noticeCount`/`noticesDropped`, from what the agent
  receives; only a digest of the original is kept.
- **Fix:** add notices (and the three count fields) to
  `decisionCriticalPreview`, prioritised by the same rank as stage 3, with a
  bounded `droppedNoticeIds` list; reserve preview characters for them.

## What works (not findings)

- `get_notices` pages the full `state.notices` (registry/observe.ts, lines
  472-496), so the raw rows are recoverable even when the view is capped.
- `noticeCount` at the engine is the merged total, including synthetic
  cold-exposure rows; the docs (`lat.md/tools.md#Observations`) match that.
