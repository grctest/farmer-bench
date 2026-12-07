# Stage 4 - Scratchpad lifecycle

Does the scratchpad clear only at the correct day boundary, get snapshotted when stamped, and does `update_memory` alone not count as reflection?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `clearRunScratchpad` (`src/farmbench/runner/phase-advance.ts:42-63`) |
| Reachable | yes | phase advance |
| Executed | yes | called only when `dayChanged && closesWithoutReflection` (`phase-advance.ts:118-132`) |
| Effective | yes | clears text; snapshots when `archivedAt` given (`src/farmbench/engine/memory.ts:648-675`) |
| Observable | yes | snapshot appears in archive as `notes`/`scratchpad`; overflow counted |
| Settled/durable | yes | archive persists with state |
| Repeatable | yes | deterministic |

## Trace

- Day boundary: `dayChanged` compares year/day before and after `endPhase` (`phase-advance.ts:118-120`).
- No-reflection close: `triggerTool === 'end_day'` or night close with both `reflectionRequested` and `reflectionEligible` false (`phase-advance.ts:121-125`).
- Stamp: `clearScratchpad(memory, { yearIndex, day })` (`phase-advance.ts:48-51`).
- `update_memory` is excluded from `recordReflectionActivity`, so a note does not count as reflection (`lat.md/agent-memory.md:25`; `src/farmbench/runner/reflection.ts`).
- Docs: `lat.md/agent-memory.md:21-25`.
- Evidence class: source-verified.

## What works

Clearing is gated on a real day change and a non-reflective close; the old text is archived, not lost. A configured `retainChars` keeps a tail while the full text is archived (`phase-advance.ts:52-60`).
