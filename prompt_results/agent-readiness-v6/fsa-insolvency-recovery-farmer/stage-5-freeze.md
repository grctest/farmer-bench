# Stage 5 - Freeze

Verdict: **Fully functional** for mutation freeze; reads stay open by design.

Goal: every tool after the terminal condition returns a bankruptcy code and no further mutation occurs.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Guard | `isTerminatedCallBlocked` (`src/farmbench/runner/invoke-guards.ts:17`) applied in `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1286`) and in the available-tool filter (`:1724`) | source-verified |
| Behaviour | mutations are refused with the bankruptcy code; `reflect` and `get_*` reads remain allowed so audits keep working (per `lat.md/simulation.md#Phase clock` and `runner-internals.md#Guards`) | source-verified |
| No mutation | handler is never invoked for a blocked call; state unchanged | source-verified |
| Repeatability | a second attempt starts fresh from the canonical opening; a bankrupt run cannot be revived | source-verified |
| Double recovery | once key in the season manifest; the read-only tool recomputes but posts nothing | source-verified |

## Gate Results

All applicable gates pass: one shared terminated-run predicate, no post-terminal mutation, no second recovery.

No findings at this stage.
