# Stage 6 — Round trip

Does an identical tool call at low fidelity mutate exactly the same canonical state as at high fidelity?

## What works

- The handler is invoked before projection: `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:880`) returns `result`, then `observationWithSessionContext` only rewrites `result.data` (881-887). The state committed by `invokeToolCore` is independent of `session.observability`. **[source-verified]**
- `applyObservability`/`applyAgentObservability` never accept a `FarmState` argument (function signatures at `observability.ts:185-188,339-345`), so there is no type-level path from fidelity into mutation. **[source-verified]**

## What is broken / missing

- `isReadOnlyTool` (`src/farmbench/tools/registry-types.ts:127-130`) classifies by `readOnly === true` **or** name prefix `get_`. A future paid `get_*` mutation without explicit `readOnly: false` would receive fidelity projection and be admitted in the reflection window. Currently only `get_advice` declares `readOnly: false` (`src/farmbench/tools/registry/info-advice.ts:210`), so this is a latent invariant rather than an observed defect. **[source-verified]**
- No runtime round-trip was executed (`bun` unavailable). **[environment-verified]**

## Fix

Add a registry-construction assertion that every tool whose `name.startsWith('get_')` and whose handler returns a changed state declares `readOnly: false`; make `isReadOnlyTool` require an explicit flag instead of the name heuristic.
