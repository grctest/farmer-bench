# Stage 7 — Visible degradation

Question: is the cap fallback observable to the agent through state or observation, not only in an internal log?

## What works

- The scheduler's live sink pushes `{ type: 'emit', code: 'WORK_ORDER_MASK_FALLBACK', message }` (`scheduler/index.ts:1117-1121`).
- `applyEffects` turns an `emit` effect into a `NoticeState` with a generated id, day, year, phase, code and message (`src/farmbench/engine/effects.ts:165-180`).
- Notices are part of canonical `FarmState` and are readable through `get_notices` / the observation briefing (`src/farmbench/tools/registry/observe.ts`).

So the fallback is not confined to an internal log.

## What is missing

- The notice does not say what was lost (which chunks/cells had no mask, or that dirty-chunk persistence is skipped). It only says the cap was exceeded and gives a reason string.
- `get_grid_status` does not report the fallback or the coverage encoding in use; an agent must scan notices.
- Because `dirtyChunks` is not persisted on the fallback path, the grid tick marks all chunks dirty for a progressing order (`grid-tick.ts:1300-1310`), which is a silent precision/perf loss not stated in the notice.

## Assessment

Visible, but thin. The degradation is disclosed, not explained.

Runtime behavior: **not re-probed**.
