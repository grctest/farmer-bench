# Stage 7 — NAV comparability

Question: earlier audits found different standard hashes with identical NAV; verify whether equal NAV can still hide hash drift.

## Source evidence

Yes, structurally:

1. **Inert spatial flags**: `runConfig.spatial.gridEnabled`/`zonesEnabled` are hashed (part of `FarmState.runConfig`) but read by no physics. Changing one changes `stateHash` while `scoreFarmRun` prices the same farm. Chain: `resolveRunConfig` → `applyRunConfigToState` (`run-config.ts:472`) → `canonicalHash`; `gridTickEnabled` ignores the flags (`grid-tick.ts:344-350`).
2. **Session entry stamp**: `createSession` adds `marketRhythm` to a copy of state (`dispatcher.ts#createSession`), changing the hash while NAV is unchanged; documented in `lat.md/design-decisions.md#Immutable state`.
3. **NAV is computed from the state, not the hash**: `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) calls `computeNav`/`computeDetailedNav`; `stateHash` is a separate serialization. There is no gate that requires equal NAV ⇒ equal hash.
4. **Advisory buckets**: optional NAV fields are signed and neutral when absent (`lat.md/scoring.md#Optional NAV buckets and settlement posting`), so two states can price identically while differing in stored metadata.

## What is missing

- A comparability gate that pins hash equality for equal-config runs, or that excludes inert fields from the hashed config.
- Any runtime comparison was out of scope here.

## Assessment

Equal NAV can hide hash drift. The specific mechanisms are inert hashed flags and the documented session stamp, not a scoring bug.

Runtime behavior: **not re-probed**.
