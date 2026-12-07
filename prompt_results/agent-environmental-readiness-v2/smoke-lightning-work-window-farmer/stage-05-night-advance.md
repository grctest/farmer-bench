# Stage 5 - Night advance

Does the window and its alerts advance correctly each night so restrictions
track the season?

## What works

- `advanceWorkWindowNight` is called from the Night domain pass with the active
  events and completed tick (`src/farmbench/engine/labor-system.ts:506-509`).
- It caches the **upcoming** day (day+1, rolling to year+1 day 1 at the
  boundary), which is correct because the clock has already advanced when
  systems run (`src/farmbench/engine/work-windows.ts:148-161`).
- Alerts are rebuilt from the cached day each observation
  (`src/farmbench/engine/observe-views.ts:3418`), so they track the cache.

## What is broken or missing

- The cached day is a single value with no history, so an agent cannot tell
  whether a restriction is newly opened or has persisted, and no "window
  reopened" notice is emitted. The marginal band (35-54) produces no alert at
  all, so the agent is never warned before a closure.
- If the seam is absent the Night pass is a no-op (`work-windows.ts:155`), and
  every downstream read silently falls back to neutral/zero rather than
  reporting that work-window tracking is off.

## Fix

- Persist the previous day alongside `today` and emit a `workwindow:reopened`
  or `workwindow:marginal` notice on transitions.
- Have the neutral read publish an explicit `enabled: false` flag so an agent
  can distinguish "open" from "not tracked".
