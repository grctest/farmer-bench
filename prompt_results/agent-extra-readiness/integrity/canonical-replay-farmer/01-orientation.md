# Stage 1 — Orientation

Question: do observation tools surface the current canonical state hash before and after actions?

## What works

- The dispatcher envelope carries `stateHash` and `navCents` on every tool result (`src/farmbench/runner/dispatcher.ts` envelope fields, documented in `lat.md/public-api.md#Tool envelopes`), so the agent sees the canonical hash after each action.
- `src/farmbench/engine/facade.ts#snapshot` returns `{clock, stateHash, navCents, navBasis}` and caches by state identity (source-verified).
- `get_observation` includes NAV and the round/phase context.

## What is broken or missing

- The opening hash is not shown before the first action in the observation payload; the agent must call a read/phase advance to see it. Minor.

## Evidence

- Source-verified: `facade.ts#snapshot` lines 431–438; `dispatcher.ts` envelope construction.
