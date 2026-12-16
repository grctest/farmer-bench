# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show TTL, caps, holds and ages intact, or do they reset at the boundary?

## What works

- All live paths use absolute-day arithmetic or persisted counters, so the boundary is not a reset for anything reachable today.
- The boundary is a normal clock transition (day 365 → next year day 1), and every calculation is deterministic for replay.

## What is broken or missing

- No committed artifact crosses the boundary with a paused order and asserts its TTL continues; the evidence is source-verified only. A runtime probe was not possible here: the Bun runtime is not installed in this environment.

## Evidence

- Source-verified: `carry-over.ts`, `financial-lifecycle.ts`. Committed-artifact: no cross-boundary probe in `docs/reference`.
