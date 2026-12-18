# Cross-enterprise rollback probe - testing-readiness record

Prompt: `prompts/testing_prompts/54-cross-enterprise-rollback-probe.md`.

Lens: a batch mints an output in one enterprise and fails before a dependent
enterprise consumes it. Persona: an agent driving two enterprises in one batch
on fixed seed `1`; no live model provider was invoked.

**Verdict: FAIL on the prompt's atomic-undo criterion / PASS WITH NOTES on the
shipped per-call contract.** `invokeBatch` snapshots the session but never
restores it: calls apply independently in order, and a rejected call does not
undo earlier calls. That is the current product decision
(`CHANGELOG.md`: "Batched tool calls now apply independently in order"),
documented correctly in `lat.md/tools.md#Dispatcher sessions` but still
contradicted by `lat.md/runner-internals.md#Session snapshots and perturbation`.
Per-handler atomicity, ordered visibility and invariant safety do hold.

**Technical result:** no batch-level rollback path exists in production;
`restoreSessionMutable` has no caller outside a unit test. A failed batch
leaves a structurally valid state, so the invariant hub cannot detect the
half-settled batch.

**Economic result:** on seed 1, a batch `[borrow_operating_line(100000),
plant_field(invalid)]` left cash `10,100,000c` and debt `100,000c`; repeating the
borrow with a fresh `callId` left `10,200,000c` / `200,000c`. A fresh-key retry
of a partially failed batch double-applies.

## Documents

| # | Failure point | Document | Headline |
|---|---|---|---|
| 1 | Batch semantics | [01-batch-semantics.md](01-batch-semantics.md) | Snapshot is used for bookkeeping only; no restore on failure. |
| 2 | Handler atomicity and snapshot seams | [02-handler-atomicity.md](02-handler-atomicity.md) | One handler is atomic; the snapshot misses several mutable seams. |
| 3 | Retry and NAV | [03-retry-and-nav.md](03-retry-and-nav.md) | Fresh-key retry re-executes; NAV moves with the partial batch. |

## Evidence labels

- **source-verified** - `src/farmbench/runner/dispatcher.ts#invokeBatch`,
  `#invokeToolDispatch`, `#invokeToolCore`;
  `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` /
  `#restoreSessionMutable`; `src/farmbench/engine/tick.ts#runTick`;
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`;
  `src/farmbench/engine/scoring.ts#computeNav`;
  `src/farmbench/core/canonical.ts#canonicalHash`.
- **committed-artifact** - `CHANGELOG.md` (batch-semantics entry),
  `lat.md/tools.md#Dispatcher sessions`,
  `lat.md/runner-internals.md#Session snapshots and perturbation`.
- **runtime-probed** - play CLI on seed 1 (batch mint + failure, fresh-key
  retry); see [verification.md](verification.md).

See [findings-and-fixes.md](findings-and-fixes.md).
