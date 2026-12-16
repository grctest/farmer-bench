# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- The prompt window is machine-readable: `estimatedChars`, `maxPromptChars`,
  `overflow`, `trimmedSections`, dropped alert ids/tools (prompt.ts:920-945),
  so `transcript.json` can carry exactly what was cut.
- `ScriptedProvider` is deterministic and records requests
  (`src/farmbench/providers/scripted.ts`), so a busy-day scenario can be replayed without a model.
- The design is testable offline: construct the observation and call
  `buildDayPrompt` with a small `maxPromptChars`.

## What is broken or missing

- No committed busy-late-season probe captures `transcript.json` and asserts that
  the only approaching deadline and its enabling tool survive, and that
  `trimmedSections` matches the cuts. The persona's requested evidence does not
  exist.
- The notice loss is not recorded, so such a probe could pass while the
  actionable notice was dropped.

## Fix

- Add a unit test that builds an observation with >25 notices (one actionable), >25 alerts (one deadline-bearing), a long transcript and postings, calls
  `buildDayPrompt` with a tight budget, and asserts: the deadline and its tool are
  in the prompt; the actionable notice is either present or its id is recorded as dropped; `trimmedSections` lists only applied steps.
