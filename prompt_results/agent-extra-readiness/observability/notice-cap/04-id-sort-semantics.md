# Stage 4 - Id-sort semantics

Question: is the truncated slice sorted by id so the agent's view is stable
across phases?

**Result: the sorting is stable; the prompt's use of it is not honest.**
The engine sorts the bounded slice by UTF-16 code units, which is deterministic
across machines and phases. But notice ids are heterogeneous event strings, not
zero-padded sequence numbers, so id order is neither chronological nor
priority-ordered - and the provider prompt keeps only the *last 25* of that
order.

## The sort authority

- `src/farmbench/engine/observe-alerts.ts#byId` (lines 4717-4727) is
  `compareCodeUnits(left.id, right.id)`; the docstring states it reaches
  observation JSON, prompts and transcript hashes, so it must not be
  locale-sensitive.
- `src/farmbench/engine/observe-views.ts#buildObservationTail` applies
  `.sort(byId)` to the capped notice list (line 5233).
- `src/farmbench/core/canonical.ts#compareCodeUnits` is the same comparator used
  by canonical JSON, so the order is reproducible and hash-stable.

Stability across phases is therefore guaranteed: the same set of ids always
sorts the same way.

## Why the order carries no meaning

Notice ids are minted by many unrelated producers (stage 2). Sorting them as
strings groups by prefix and by digit text, not by time. Concrete
consequences, computed with the same comparator over representative ids from
the source:

```
 1 NOTICE-BURST-PIPE-F-001-0
 2 NOTICE-COOP-CALL-PAID-10      <- newer than -2, sorts first
 3 NOTICE-COOP-CALL-PAID-2
 4 NOTICE-MARKET-REPORT-crop_progress-0
 5 NOTICE-SPRAY-DRIFT-WO-012-N-002
 6 NOTICE-TILE-BLOWOUT-F-001-0-120
 7 POND-0-1
 8 WEED-SEEDBANK-HIGH-F-001
 9 apiary_hold:B-001
10 dairy:herd:H-001
11 machine:cold-exposure-comparator:0:320:M-001
12 machine:cold-exposure-comparator:0:320:M-002
13 pond:0-1:harvest_ready
14 weed_projection:F-001:seedbank
```

- Every uppercase `NOTICE-*` row sorts before `POND-*`, `WEED-*` and every
  lowercase prefix. A static sweep finds ~165 template-literal `NOTICE-` id
  sites and 14 `uniqueNoticeId('NOTICE-...')` sites in `src/farmbench`, versus a
  handful for each other prefix, so the dominant notice family is exactly the
  one a last-25 slice drops first.
- `NOTICE-COOP-CALL-PAID-10` sorts before `-2`, so the newest suffixed twin is
  the first evicted.
- `machine:cold-exposure-comparator:*` sorts near the end, matching stage 3's
  finding that advisory notices survive.

## H1 - Prompt re-trims the id-sorted list to its last 25, silently

- **Evidence:** `src/farmbench/providers/prompt.ts#buildDayPrompt`'s first
  `TrimStep` is named `notices`:
  `value.notices.length <= 25 ? null : { ...value, notices: value.notices.slice(-25) }`
  (lines 701-708). `value` is `observationForPrompt`, whose `notices` are the
  engine's capped list already sorted by `byId` (stage 3). The step is
  all-or-nothing: one character over budget drops from up to 100 notices to 25,
  and it runs *before* the alert, transcript, posting, event, weather and
  reputation steps (lines 701-871), so notices absorb the entire overflow
  budget first.
- **Live caller chain:** `src/farmbench/providers/session.ts#runProviderDay`
  calls `buildDayPrompt` every round; `buildDayPrompt` calls
  `cachedObservation(session.run.state, ...)`
  (`src/farmbench/engine/observe.ts#cachedObservation`, lines 781-813 for the
  identity/options cache key) and then the trim loop (lines 873-881). The
  trimmed view is what `JSON.stringify` renders into the prompt body
  (lines 614-628).
- **Silence:** the returned `PromptWindow` records only
  `trimmedSections: ['notices', ...]` (line 943). It records dropped alert ids,
  dropped deadline ids and `droppedCriticalEnablingTools` (lines 908-939) but no
  dropped notice ids, no dropped notice enabling tools and no notice drop
  count. `truncatePromptToFloor` likewise preserves only critical alerts and
  deadlines (lines 378-484); notices have no severity so they never enter that
  payload.
- **Doc mismatch:** `lat.md/providers.md` (line 79 and line 81) says "the
  prompt-side cap keeps the newest 25". The code keeps the 25 lexicographically
  greatest ids, which is not "newest" - see the sort table above.
- **Impact:** an actionable notice with the only enabling tool for an event can
  disappear from the model prompt while the agent-side observation still
  reports it as kept (`noticeCount`/`actionableNotices` unchanged). A text-only
  agent cannot know which notices were cut and cannot ask for them by id.
- **Fix:** rank notices before slicing (severity/deadline/actionable, using the
  same derived ranking as stage 6), never trim an actionable notice while a
  passive one remains, record `droppedNoticeIds`, `droppedNoticeEnablingTools`
  and `noticesDroppedByPrompt` on `PromptWindow`, and update the rendered
  observation's `noticesDropped`/`actionableNotices` so the counts match what
  the model sees. If a count cannot be updated, add an explicit
  `noticesTrimmedForPrompt: n` field to the rendered body.

## What works (not a finding)

- `byId` is locale-independent and deterministic, and the engine never returns
  an unsorted notice list.
- The prompt trim preserves order (a slice), so the 25 rows shown stay sorted;
  the defect is which 25, not their order.
