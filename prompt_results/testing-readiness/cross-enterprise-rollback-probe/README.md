# Cross-enterprise rollback probe - testing-readiness record

Prompt: `prompts/testing_prompts/54-cross-enterprise-rollback-probe.md`.

Lens: a batch mints in one enterprise and fails before a dependent enterprise consumes it; the prompt expects compensating undo of state, ledger, transcript and idempotency keys. Persona: an agent driving two enterprises in one batch; no live provider was invoked.

**Verdict: CONTRACT CHANGED / PASS WITH NOTES.** Batch calls no longer roll back: `invokeBatch` applies each call independently, in order, and never calls `restoreSessionMutable`. This is intentional (`CHANGELOG.md`: "Batched tool calls now apply independently in order ... Comparability: changed (batch semantics)"), but it contradicts `lat.md/tools.md` and `lat.md/runner-internals.md`, which still promise transactional batches. Atomicity that *does* hold is per handler: a throwing or rejected handler commits no state, and ledger postings are inside state.

## Documents

| # | Failure point | Document | Headline |
|---|---|---|---|
| 1 | Batch semantics | [01-batch-semantics.md](01-batch-semantics.md) | Independent apply; snapshot is never restored. |
| 2 | Handler atomicity | [02-handler-atomicity.md](02-handler-atomicity.md) | One handler either returns a full replacement state or none. |
| 3 | Retry and NAV | [03-retry-and-nav.md](03-retry-and-nav.md) | Failed calls are not cached in a batch; retry re-executes once. |

## Evidence labels

- **source-verified** - `src/farmbench/runner/dispatcher.ts#invokeBatch` (1766-1858), `#invokeToolCore` (1084-1524), `session-snapshot.ts`, `src/farmbench/engine/tick.ts`, `state/invariants.ts`, `engine/scoring.ts#computeNav`, `core/canonical.ts#canonicalHash`.
- **historical** - `CHANGELOG.md` batch-semantics entry.
- **runtime-probed** - none: a two-enterprise failing batch needs a full session fixture; the source contract is unambiguous.

See [findings-and-fixes.md](findings-and-fixes.md).
