# Reachability and replay evidence

## Intent

`lat.md/providers.md#Agent observability`: "On overflow
`truncatePromptToFloor` retains dropped critical alerts with enabling tools,
and `PromptWindow` publishes their deduplicated ids as
`droppedCriticalEnablingTools`, so a dropped count cannot hide an unreachable
remedy." `lat.md/runner-internals.md#Turn transcripts` says a bounded,
auditable transcript entry is kept per attempt so a truncated view can be
replayed.

## Reachability

- The floor payload (`src/farmbench/providers/prompt.ts:441-479`) contains:
  `criticalAlerts` (max 8, with `enablingTool`, `deadlineDay`, `data`),
  `droppedCritical` (max 8 of the same shape), `criticalEnablingTools` (dedup,
  capped at 25), a `spillover` instruction naming ids/cause/deadline/enabling
  tool, `deadlines` (max 8), `droppedWarnings` (max 8) and `nearestDeadlines`
  (max 8).
- `criticalEnablingTools` unions the enabling tools of *all* critical alerts in
  the ranked observation with those of the dropped criticals
  (`prompt.ts:419-428`), so it does not depend on the 8-id display caps.
- Runtime probe at the 4,000-char floor (seed 1): the payload contained
  `{"id":"reserve:feed:H-001","severity":"high",...,"enablingTool":"manage_livestock"}`
  and `"criticalEnablingTools":["manage_livestock"]` - a real high-severity
  alert and its remedy survived the cut, while the tools line did not
  (`runtime-probed`).

## What is recorded for replay

`TranscriptEntry` (`src/farmbench/providers/session.ts:89-150`) carries
`promptFingerprint`, `promptChars`, `trimmedSections`,
`droppedCriticalAlertIds`, `budgetChars`, `maxPromptChars`, `toolSchemaChars`,
`outputReserveChars`, `truncated`, `alertsDropped`, `criticalAlertsDropped`,
`droppedDeadlineAlertIds`, `droppedCriticalEnablingTools`, channel, usage,
latency and error code. `promptWindowEvidence` copies them from the
`PromptWindow` (`session.ts:524-557`) and the day loop stores it on every turn
(`session.ts:818`, `832-855` for overflow turns).

Gaps:

- `unobservableCriticalAlerts` is produced by `buildDayPrompt`
  (`prompt.ts:545-561`, `937-939`) for reduced observability (`noisy`,
  `delayed`, `missing`), but it is **not** part of `TranscriptEntry` or
  `promptWindowEvidence`. A replay therefore cannot see which critical alerts
  were removed by the observability transform before the prompt slice.
- `droppedCriticalEnablingTools` is sliced to 8 (`prompt.ts:908-916`) even
  though the floor payload keeps up to 25 (`prompt.ts:423-428`).
- The observation-body cache key (`prompt.ts:597-613`) omits the round
  counters embedded in the observation (`rounds.used/left/max/phase`,
  `src/farmbench/engine/observe.ts` `Observation.rounds`) and any options that
  change the body. Two builds over the same state object with a different round
  count but the same transcript length can reuse a stale body.
- `applyObservability` (`src/farmbench/runner/observability.ts:185-275`)
  is read-only and deterministic; `delayed` withholds current-day
  notices/postings/events and unexpired alerts (`226-230`), `missing` drops
  records from fields, herds, work orders and notices but not alerts
  (`242-274`), and `noisy` may add an ambiguous alert without an enabling tool
  (`162-177`). None of these transforms mutates farm state.

## Assessment

- Buried critical item accompanied by its enabling tool: **holds** on the floor
  path (runtime).
- Dropped counts cannot hide a dropped critical id: **partially** - only 8 ids
  and 8 enabling tools are published; the rest are counted but unnamed.
- Truncated view preserved for replay: **mostly** - the window record is copied
  onto transcript entries, but `unobservableCriticalAlerts` is dropped.
