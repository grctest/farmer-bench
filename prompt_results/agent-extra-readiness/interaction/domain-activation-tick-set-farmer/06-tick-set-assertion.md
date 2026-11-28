# Stage 6 — Tick-set assertion

`assertSameSystemSet` must run on live ticks to catch a drifting system set.

## Intent (docs)

`lat.md/simulation.md#...`: "assertSameSystemSet demands an exact name match — no subsets and no extras".

## Source-verified

- `src/farmbench/engine/tick.ts#assertSameSystemSet:113-127` compares name sets and throws `TypeError` on missing/extra systems; it is called from `tick.ts#runTick:88` when `expected` is supplied. **[source-verified]**
- `runner/dispatcher.ts#createSession:427` supplies `expectedSystems`, so every session tick asserts against the captured list. **[source-verified]**

## Verdict

**Works for the live session path.** The assertion is a real gate on real ticks, not an unpublished helper. The only weakness is that the expected list is frozen rather than recomputed (F3).
