# Scheduler invariants

The coverage helper rejects invalid runs; the hub does not call it, and RLE-cap fallbacks are not recorded by production callers.

- **S** `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (`:966` call, definition near `:1143`) enforces sorted, non-overlapping, non-empty rectangles and `doneAcres`/`progressPct` bounds. It is called from the scheduler progress path, **not** from `engine/state/invariants.ts`.
- **R** injected unsorted/duplicate runs in a work order: hub `NO GUARD`, direct helper `RangeError: coverage runs must be valid non-empty rectangles` (two variants probed).
- **S** `src/farmbench/engine/scheduler/work-orders.ts#noteMaskFallback` (`:776`) only invokes an optional `onNote` callback; it never calls `src/farmbench/core/fallback-warnings.ts#recordFallbackWarning`. Production callers (`engine/scheduler/index.ts:387`, `tools/registry/scheduler.ts:553–560`) omit `onNote`, so a >100,000-cell mask fallback completes acres-exact work with no warning in state. Finding IP-2 (High): `lat.md/scheduler.md#Coverage encoding and zone commits` and `lat.md/error-model.md#Fallback warnings` promise a logged fallback.
- **S** `lat.md/invariants.md` asserts coverage invariants are enforced; the helper itself is correct, the hub wiring is not.

Verdict: scheduler validity is enforced where progress is computed, but not as a state invariant; RLE degradation is invisible to evidence.
