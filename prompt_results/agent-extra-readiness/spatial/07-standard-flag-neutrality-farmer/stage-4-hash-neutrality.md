# Stage 4 — Hash neutrality

Question: compare stateHash with and without explicit standard flags; does a flag alone change the hash?

## Source reasoning

`stateHash` is `canonicalHash(state)` (`src/farmbench/engine/facade.ts#stateHash` → `src/farmbench/core/canonical.ts#canonicalHash`), and `runConfig` is part of `FarmState` (`advanced-systems-state.ts:40`, stamped at `run-config.ts:472`). Therefore:

- Passing `{cellM:1, zonesEnabled:true, gridEnabled:true}` (or `{cellM:1}`) produces the same `spatial` object as passing nothing (stage 3), so the hash is unchanged.
- Passing `{gridEnabled:false}` or `{zonesEnabled:false}` changes `runConfig.spatial`, hence changes `stateHash`, even though nothing reads those fields (stage 5). This is a flag-only hash change.
- `cellM: 5/10` changes both the hash and the grid geometry/physics, so it is not a "flag alone".

## Entry-path caveat

`createSession` calls `enableMarketRhythm` on a copy of the opening state (`src/farmbench/runner/dispatcher.ts#createSession`), adding `marketRhythm: { appliedReports: [] }` when absent. `lat.md/design-decisions.md#Immutable state` documents that "the session-backed standard state hashes differently from a raw `createRun` state". So the same farm can have two hashes with identical NAV depending on whether it went through a session. That is the historical "different standard hashes with identical NAV" shape, and it is independent of spatial flags.

## Assessment

An explicit *equal* flag is hash-neutral. An explicit *different* inert flag changes the hash without changing physics. The session entry path also changes the hash with no NAV change.

Runtime behavior: **not re-probed** (no hash comparison was executed).
