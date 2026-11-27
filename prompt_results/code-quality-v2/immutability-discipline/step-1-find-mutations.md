# Step 1 — Find mutations

Locate assignments into state objects, `push`/`splice` on state arrays, and direct writes to nested domain records.

## Runtime-probed scan

`grep -rnE "state\.[A-Za-z]+\.push\(|state\.[A-Za-z]+\.splice\(|next\.[A-Za-z]+\.push\(|current\.[A-Za-z]+\.push\(" src/farmbench --include=*.ts` → **0 hits**. This is a heuristic scan, not a type-aware analysis; it covers the direct forms named in the prompt but cannot prove the absence of aliasing through an intermediate variable.

## Source-verified tick-boundary pattern

`src/farmbench/engine/tick.ts:95-105` constructs a new state object rather than mutating the input:

```
let current: FarmState = {
  ...state,
  clock: advancePhase(state.clock),
};
for (const system of systems) {
  current = system.run(current, systemContext);
}
```

`assertStateInvariants(current)` runs after the systems by default (`:102-104`), implementing the "single fail-fast gate at tick boundary" in `lat.md/invariants.md:3-7`. `src/farmbench/engine/state/types.ts#FarmState` is `FarmCore & Partial<ExtendedFarmSystems>` (`lat.md/state-model.md:5`), so new domains are additive optional seams.

## In-place writes that are intentional and out of scope

- `src/farmbench/runner/session-snapshot.ts:136,141,147` mutates **session** state (`session.transcript.length`, `gridWorld.store`, `rollupCache.entries`) during batch rollback — not `FarmState`. It restores from a snapshot captured at `:67-99`.
- `src/farmbench/core/errors.ts:197-203` `appendHarnessFault` mutates a fault array — evidence, not farm state.
- `src/farmbench/core/fallback-warnings.ts:24-26` pushes into an `AsyncLocalStorage` warning sink — evidence, not farm state.

No `FarmState` mutation was observed in these paths.

## Proposed changes

None required by this step. See F1/F2 in [findings-and-fixes.md](findings-and-fixes.md) for cache-seam hardening.
