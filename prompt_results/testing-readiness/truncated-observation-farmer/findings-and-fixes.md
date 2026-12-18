# Findings and fixes - truncated-observation farmer

Severity-ranked. No guard weakened, no fixture regenerated, no golden file
edited. Evidence classes: `source-verified`, `runtime-probed`, `historical`.

## F1 - MEDIUM: the 25-notice prompt cap keeps an id-sorted tail, not actionable/newest notices

- **Evidence:** `runtime-probed` + `source-verified`.
- **Where:** `src/farmbench/providers/prompt.ts#buildDayPrompt` trim step
  `notices` (`prompt.ts:702-708`, `value.notices.slice(-25)`); upstream
  `src/farmbench/engine/observe-views.ts#buildObservationTail` ends the notice
  assembly with `.sort(byId)` (`observe-views.ts:5230-5233`) after deliberately
  keeping actionable notices first (`5200-5229`).
- **Why it matters:** the engine's 100-notice slice is actionable-first, but
  the id sort erases that order and the prompt keeps the 25 *highest ids*.
  Notices have no severity field (`observe.ts:2044-2056`), so actionability is
  the only priority signal available, and it is ignored. On the probe day 65
  actionable notices were published but only 12 survived the prompt slice; 53
  were dropped. `lat.md/providers.md#Agent observability` says the prompt cap
  keeps the "newest 25", which id order does not guarantee either. The
  enabling tool may still be listed (the names slice uses the un-trimmed
  observation), so the agent can see a tool with no notice explaining why.
- **Fix:** in the `notices` trim step, sort by
  `(enablingTool === undefined ? 1 : 0, -day, id)` before slicing, or keep all
  actionable notices plus the newest passive ones up to 25; keep `byId` only
  for the final published array. Add `droppedNoticeIds` to `PromptWindow` and
  `TranscriptEntry` so a replay can audit the cut.
- **Regression scenario:** positive - a day with 60 actionable and 60 passive
  notices retains every actionable notice's text or its tool in the prompt;
  negative - a passive notice with the lexicographically highest id must not
  evict an older actionable notice.

## F2 - LOW: the character-floor cut slices the tool list mid-name

- **Evidence:** `runtime-probed`.
- **Where:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor`
  (`prompt.ts:480-483`, `head = prompt.slice(0, budget - needed)`), called from
  `buildDayPrompt` (`prompt.ts:886-905`).
- **Why it matters:** at a 4,000-char floor on seed 1 the retained head ends
  with `..., verify_field, f` - a partial tool name - and the
  `Available tools:` line has no closing period. A text-only agent can neither
  use the fragment nor know which tools were omitted; the marker explains
  truncation but the line is syntactically broken. The critical payload repeats
  enabling tools, so critical reachability survives, but ordinary discovery does
  not.
- **Fix:** cut at a section/line boundary (e.g., truncate the observation body
  first, then template lines), or reserve room for a complete
  `Available tools:` line and end it with `...`, or render the tools list last
  among the non-critical sections so it is dropped whole rather than sliced.
- **Regression scenario:** positive - at every budget from 4,000 to 12,000 the
  prompt either contains a complete tools line or no tools line, never a
  partial name; negative - the current `verify_field, f` output must not recur.

## F3 - LOW: `unobservableCriticalAlerts` is computed but not persisted for replay

- **Evidence:** `source-verified` (`prompt.ts:86-92`, `545-561`, `937-939`;
  `session.ts:89-150`, `524-557`).
- **Where:** `src/farmbench/providers/prompt.ts#PromptWindow.unobservableCriticalAlerts`
  has no counterpart in `src/farmbench/providers/session.ts#TranscriptEntry` or
  `#promptWindowEvidence`.
- **Why it matters:** under `noisy`/`delayed`/`missing` observability the prompt
  records critical alerts removed before the slice with
  `presentInPrompt: false`. That accountability record reaches a direct caller
  of `buildDayPrompt` but is lost when the turn is written to the transcript, so
  a replay or audit cannot reconstruct which warnings the fidelity level hid.
- **Fix:** add `unobservableCriticalAlerts` to `promptWindowEvidence` and
  `TranscriptEntry` (bounded to 8 as today), and surface it in the day-log
  schema used by replay.
- **Regression scenario:** positive - a `missing`-observability day with a
  dropped critical alert replays with the same `presentInPrompt:false` list;
  negative - a full-observability day must carry no such field.

## F4 - LOW: the observation-body cache key omits round counters

- **Evidence:** `source-verified` (`prompt.ts:597-613` vs
  `observe.ts#observationCacheKey` and `Observation.rounds`).
- **Where:** `src/farmbench/providers/prompt.ts#buildDayPrompt`
  (`observationCacheKey`).
- **Why it matters:** the cached body is `JSON.stringify(displayAreaFields(view,
  perturbation))`, and `view` embeds `rounds.used/left/max/phase` from the
  session at build time. The key covers observability, perturbation, transcript
  lengths and an optional content hash - not the round counters. Two builds in
  the same phase over the same state object with unchanged transcript lengths
  but different round counters can reuse a body rendered with stale `rounds`
  values. The growing tool transcript usually masks this, which is why it is
  Low.
- **Fix:** include the round counters in `observationCacheKey`, or key on
  `canonicalHash({view, perturbation})` unconditionally.
- **Regression scenario:** positive - building twice with different
  `session.roundsUsed` yields different `rounds` in the prompt body; negative -
  identical inputs still hit the cache (same output hash).

## F5 - INFO: `droppedCriticalEnablingTools` is capped at 8 while the floor payload keeps 25

- **Evidence:** `source-verified` (`prompt.ts:423-428`, `908-916`;
  `session.ts:111`).
- **Why it matters:** `lat.md/providers.md#Agent observability` promises the
  deduplicated enabling-tool ids of dropped criticals. Past eight distinct
  tools the window record loses the rest even though the prompt payload itself
  kept up to 25.
- **Fix:** align both caps on `MAX_PROMPT_ALERTS`, or document the 8-id
  disclosure bound in the doc and the type.
- **Regression scenario:** positive - ten distinct dropped critical tools are
  all present in `window.droppedCriticalEnablingTools`; negative - duplicates
  still collapse to one id.

## Checks that held

- Critical/high alerts are ranked ahead of every lower severity before the
  25-alert cap (`runtime-probed` with 60 high alerts).
- The 8-alert deadline floor appends deadline-bearing alerts beyond the cap
  (`source-verified`, not runtime-probed: the probe day had no
  deadline-bearing alerts).
- `visibleToolNames` admits only `availableTools(session)` and puts alert-named
  tools first; all 61 unique high-alert tools were listed inside the 200-name
  cap (`runtime-probed`).
- The floor payload keeps a critical alert and its enabling tool at the 4,000
  char floor (`runtime-probed`).
- Truncation never sends an over-budget prompt silently: `overflow` is reported
  and the session ends the day as `context_overflow`
  (`source-verified`, `session.ts:822-868`).
- Window evidence is copied onto transcript entries for replay
  (`source-verified`, `session.ts:524-557`, `818`).
