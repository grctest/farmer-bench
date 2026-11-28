# Stage 6 — Round trip

**Question:** does an identical tool call at low fidelity mutate exactly the same canonical state as at high fidelity?

## What works

- Fidelity is a prompt/transcript-only option; `invokeTool`/`invokeBatch` receive canonical state and arguments, and mutation results are not passed through `applyAgentObservability` (`src/farmbench/runner/dispatcher-transcript.ts:70`). Canonical hashes and `stateHash` envelopes are therefore level-independent. **[source-verified]**

## What is broken / missing

- **F3 (LOW, residual):** read-only classification relies on a name prefix: `src/farmbench/tools/registry-types.ts#isReadOnlyTool:127-130` returns false for explicit `readOnly: false`, true for explicit `readOnly: true` or `name.startsWith('get_')`. Only a few entries set the override (e.g. `src/farmbench/tools/registry/info-advice.ts`). A future paid `get_*` tool without the flag would be projected and admitted to the reflection window — a latent round-trip hazard. **[source-verified]**
- No runtime round trip was executed (bun unavailable). **[source-verified]**

## How to fix

- Require an explicit `readOnly` boolean on every tool definition (default false) and add a registry-construction assertion; keep the prefix only as a fallback warning.
