# Alert ceiling and severity ranking

## Intent

`lat.md/providers.md#Agent observability` says `buildDayPrompt` "keeps the
highest-severity alerts, deduplicates by id and reports dropped counts", and
that on overflow `truncatePromptToFloor` keeps "a marker plus at most 8 critical
alerts and 8 nearest deadlines, returning `null` only for genuine context
overflow". The prompt's criterion 1 is that no more than the documented number
of critical alerts and deadlines may be dropped.

## Current implementation

- Ranking and de-duplication happen once in `selectPromptAlerts`
  (`src/farmbench/providers/prompt.ts:282-290`): `sortBy(alerts, alertPriority,
  id)` then `uniqueBy(id)`. `alertPriority` ranks critical(0) before high(1), medium(2) and low(3)
  (`src/farmbench/engine/observe-alerts.ts:4674-4684`), and the engine already
  emits alerts in that order (`observe-views.ts:5103-5107`).
- The 25-alert cap is a trim step that only runs when the rendered prompt is
  still over budget (`prompt.ts:709-747`). It keeps the first 25 ranked alerts,
  then appends up to 8 more deadline-bearing alerts from beyond the cap
  (`prompt.ts:718-726`). Dropped counts and the first 8 dropped critical ids and
  deadline ids are recorded on the window (`prompt.ts:728-744`, `927-933`).
- If the trim steps still cannot fit the prompt, `truncatePromptToFloor`
  (`prompt.ts:378-484`) emits a marker plus at most 8 critical alerts, at most
  8 dropped critical alerts, the deduplicated critical enabling tools (capped
  at 25), at most 8 deadlines and at most 8 nearest dropped deadlines.

## Runtime probe (seed 1)

A synthetic noisy day was built by pushing 60 high-severity events onto a real
`createRun({seed:'1'})` state; each event message named a distinct tool from
the tail of the available list.

- `buildObservation` published 83 alerts (60 synthetic high + 23 real).
- `buildDayPrompt(session, 1, 12_000)`:
  - `alertsDropped=58`, `criticalAlertsDropped=36`
  - `droppedCriticalAlertIds` length 8 (cap)
  - `droppedCriticalEnablingTools` length 8 (cap)
- With `minPromptChars: 4000`: prompt 11,999 chars, `truncated=true`,
  `overflow=false`, marker present.

So the ranked cap and the floor payload behave as documented: the highest
severity alerts are kept first, the deadline floor adds 8 beyond the cap, and
the floor payload still names dropped critical causes and remedies. The
audit record is bounded to 8 ids/tools; that is a disclosure limit, not a
silent drop of the prompt payload (see F5 in `findings-and-fixes.md`).

## Assessment

- Severity ordering before the cap: **holds** (source + runtime).
- Duplicate collapse by id, highest severity wins: **holds**
  (`uniqueBy` after severity sort; `mergeAlertsById` upstream).
- Deadline floor of 8: **holds by source** (`prompt.ts:718-726`); the probe did
  not contain deadline-bearing alerts, so this path was not runtime-probed.
- Dropped counts reported on the window: **holds**.
