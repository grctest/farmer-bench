# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the lifecycle holds, or is it cosmetic?

## What works

- **source-verified** `engine/state/invariants.ts:825-830` validates every persisted order's
  status and operation against the owning constants, and the invariant hub runs on the Night
  close and snapshot reads, so an illegal persisted status fails the run.
- **source-verified** the transition table is exhaustive by type and terminal states have no
  edges, so replay of the same tool sequence is deterministic.
- **source-verified** each phase commit records the order diagnostics
  (`workOrderDiagnostics` in phase-advance.ts) used by the persisted phase record.

## Gaps

- No committed test asserts the domain-error classification of illegal work-order transitions
  (the `TypeError` seam would pass today). The lifecycle is covered by state invariants, not by
  transition-refusal tests.

## Fix

- Add a dispatcher test: illegal `resume` on a complete order and `complete` below 100% both
  return a non-harness domain code, and a terminal order cannot be reserved.
