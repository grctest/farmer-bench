# Step 2 — Return new state

Verify each state-touching path spreads into new objects / maps into new arrays and leaves the previous state untouched.

## Source-verified patterns

- `src/farmbench/engine/tick.ts:95-98` spreads `state` into `current` and replaces `clock`; each `TickSystem.run` returns a new `FarmState` by contract (`:56-59`).
- `src/farmbench/engine/facade.ts:397-399` `stateHash(state)` calls `canonicalHashCached`, which (`core/canonical.ts:53-55`) deliberately **delegates to `canonicalHash` with no cache** so an in-place mutation cannot leave a stale digest. This is the hash-safety half of `lat.md/design-decisions.md:31-33`.
- `src/farmbench/engine/facade.ts#restoreRun` deep-isolates with `structuredClone` (`lat.md/design-decisions.md:33`), so mutating a returned run cannot alias the caller's snapshot.
- `src/farmbench/runner/session-snapshot.ts:67-99` captures every mutable session seam (run reference, counters, idempotency, transcript length, a cloned grid store, and a store checkpoint); `:102-160` restores them on batch failure. `invokeBatch` in `dispatcher.ts:1635-1667` uses this to roll back a failed batch, and `lat.md/runner-internals.md:43-45` documents the deliberate monotonic treatment of failure counts and locked calls.

## Runtime-probed verification

```
$ bun test tests/unit/engine/state-immutability.test.ts tests/unit/architecture.test.ts
4 pass, 0 fail (3.58s)
```

`tests/unit/engine/state-immutability.test.ts:21-58` includes: "phase ticks never mutate their input state", "restoreRun deep-isolates the snapshot", and "farm state updates use structural sharing, not in-place writes". All three passed.

## Proposed changes

None in the state-transition code. The rollback path's in-place session mutations are intentional and preserve ordering; do not convert them to spreads, as that would change batch semantics.
