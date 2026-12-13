# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that coherence holds, or is the memo never consulted?

## What the source supports (no probe run)

Under `_rerun/RULES.md` this batch is source-only; no smoke run or bench was executed. Runtime behavior is **not re-probed**.

- The agent can observe cache `version`/`bumps` and zone means in `get_grid_status` (`src/farmbench/tools/registry/grid.ts:96-120`) and cache stats in the dispatcher status (`src/farmbench/runner/session-commit.ts:46-58`).
- That evidence does show bumps happen on dirty ticks and on zone commits. It does not show a quality change reaching field quality through the cache, because the field quality path bypasses the cache (`05-field-quality.md`), and it does not show NAV moving, because zoned settlement ignores `gridQuality` (`06-nav.md`).
- The `lod.fieldQDay`/`qDayByZone` figures shown by the tool come from the module-global `lastStats` (`src/farmbench/engine/spatial/grid-tick.ts:287-291`, `1358`; `registry/grid.ts:104-120`), so with multiple sessions the displayed evidence is not attributable to the calling session.
- The cache scope (`world-N`) is process-order dependent (`rollup-cache.ts:56-70`), so the same seed can display different scopes across processes.

## Verdict

**Partial.** A seeded year provides evidence of cache versioning but not of coherence-to-NAV: the memo is telemetry-only, the quality path bypasses it, and the quality telemetry is cross-session.
