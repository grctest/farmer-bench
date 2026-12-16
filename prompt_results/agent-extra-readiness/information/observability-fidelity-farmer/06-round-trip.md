# Stage 6 — Round trip

Question: does an identical tool call at low fidelity mutate exactly the same canonical state as at high fidelity?

## What works

- The handler runs first and its returned state is validated and committed to `nextRun` (`src/farmbench/runner/dispatcher.ts` lines ~1608–1668); only afterwards is `result.data` projected for the envelope (`dispatcher.ts` lines 1047–1061) (source-verified).
- The idempotency key is a content hash of tool name, arguments, phase and round, none of which the observability projection can change; the projection is applied to `data`, not to `args`.
- `applyAgentObservability` returns fresh objects/arrays and never mutates its input (it filters/maps).

## What is broken or missing

- Nothing; the ordering makes a fidelity-dependent mutation structurally impossible on this path.

## Evidence

- Source-verified: `dispatcher.ts` commit and projection ordering.
