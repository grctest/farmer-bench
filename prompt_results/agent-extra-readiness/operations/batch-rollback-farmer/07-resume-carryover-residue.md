# Stage 7 — Resume/carry-over residue

Question: do work-order carry-over fields inside `run.state` survive because `run` is held by reference?

## What works

- **source-verified** `snapshot.run` is `session.run` by reference, and the engine replaces
  `session.run` with new objects (`{ ...run, state: advanced }` in `endPhase`, `advanceSessionPhase`, and
  every tool handler that returns `{ state, ... }`), so a restore to the reference reverts
  `run.state` wholesale, including carry-over fields (`pausedReason`, `pausedDay`,
  `pausedYearIndex`, `overdueBumps`, `resumeConditions`, `resumeAfterTick`, `committedZones`,
  `zoneProgress`).
- **source-verified** the immutable-state rule is an explicit design decision
  (`lat.md/design-decisions.md#Immutable state`), so holding `run` by reference is intentional.

## Gaps

- The reference restore is only sound while every writer is immutable. The grid store is
  mutable and needed a deep clone precisely because of that; any future in-place mutation of
  `run.state` (e.g. a cached memo array) would silently survive. The snapshot does not freeze or
  verify the held `run`, unlike `FARMBENCH_VERIFY_CACHE=1` for canonical caches.
- The carry-over fields are not surfaced by a status read (stage 1), so an agent cannot confirm
  the reversion.

## Fix

- Under a verification flag, deep-freeze `session.run.state` (or hash it before/after) so an
  in-place mutation during a batch is detected instead of silently surviving the rollback.
