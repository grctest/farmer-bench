# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show invariants holding, or are fractional-kg lots and t/cwt conversions recorded breaking it?

## What works

- Committed test specifications cover the invariants and the money/unit helpers (`lat.md/tests/unit-core.md`, `lat.md/tests/unit-engine.md`), and the hub's rejection message names the exact offending label and value, which is excellent evidence when it fires.

## What is broken or missing

- No committed artifact records a run that exercised fractional-mass inventory through the hub, so the contradiction is unresolved by evidence.
- A runtime probe was attempted here but the Bun runtime is not installed in this environment (`bun: command not found`), so no execution was possible. The source-verified contradiction stands as the deliverable.

## Evidence

- Source-verified; attempted runtime probe unavailable (environment).
