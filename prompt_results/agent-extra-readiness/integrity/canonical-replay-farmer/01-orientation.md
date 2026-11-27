# Stage 1 — Orientation

**Design claim.** `lat.md/provenance-integrity.md#Canonical hashing`: canonical JSON + SHA-256 gives stable identity independent of key order; `lat.md/runner-internals.md#Replay timelines and perturbation`: replay frames expose committed state for inspection. The agent should see the canonical hash before and after actions.

**Source-verified surface.**
- `engine/facade.ts#snapshot` (`:385-393`) returns `{clock, stateHash, navCents, navBasis}` where `stateHash` comes from `#stateHash` (`:397-399`) → `canonicalHashCached`. `navSnapshot` (`:372-383`) adds the bankruptcy basis. These are facade/API-only.
- `buildObservation` (`engine/observe.ts:2280`) has no `stateHash` field (grep of `observe.ts` finds `stateHash` only in a comment at `:2463` context, not as a field); `finance` carries `navCents` only (`:2458-2468`).
- No registered `get_state_integrity` tool exists in `tools/registry/**`. The CLI `verify-run`/`timeline` commands do expose manifest/replay data, but those are outside the dispatcher tool surface.
- Enabling tools resolve through `tools/input-schema-fallbacks.ts`; notices carry `enablingTool` hints, so the agent can act.

**What works.** The agent can see NAV (with basis) and all operational state; the canonical hash is computable in-process.

**What is broken/missing.** The persona cannot observe or compare canonical hashes between phases, so it cannot verify "bit-identical" from tool calls alone.

**Fix.** Add a read-only `get_state_integrity` tool returning `snapshot(run).stateHash`, `navBasis`, and the replay frame hash for the current tick; add `stateHash` to `Observation`.

**Evidence class:** source-verified. No runtime probe run.
