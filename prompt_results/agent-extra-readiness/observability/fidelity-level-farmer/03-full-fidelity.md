# Stage 3 - Full fidelity

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `applyObservability` returns the input directly for `full` (observability.ts:189-190): same reference, no copy, no field touched.
- `applyAgentObservability` likewise returns the value unchanged at `full` (observability.ts:353).
- The provider session default is `full` (`resolveRunSettings` falls back to `full`), so a run without an explicit level is byte-identical to the raw `buildObservation` output.
- This is what keeps golden hashes stable when fidelity machinery is added.

## What is broken or missing

- Because `full` is an identity, no `observability` metadata is attached; an agent cannot tell "full" from "not projected" (there is nothing to tell, but the absence is also the default for legacy paths).

## Fix

- None required for correctness; optionally attach a `{level: 'full'}` marker only in session context, never in raw engine reads.
