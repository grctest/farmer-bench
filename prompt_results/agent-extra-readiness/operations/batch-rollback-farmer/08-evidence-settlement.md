# Stage 8 — Evidence and settlement

Question: does the before/after intra-batch comparison show the snapshot's guarantees holding in state, or is rollback partial?

## Verdict

**Rollback is absent in the live path**, so the intra-batch comparison would show every earlier
mutation surviving a later failure. The snapshot/restore machinery itself is complete for the seams it
captures, but it is never invoked by `invokeBatch`.

## What works

- **source-verified** the batch produces a deterministic per-call result list and charges one round
  (`dispatcher.ts#invokeBatch:1808-1857`), so the batch envelope is auditable.
- **source-verified** failure envelopes carry `stateHash`/`navCents` and, for no-op refusals,
  `stateHashBefore`/`navCentsBefore` (`ToolEnvelopeBase:319-339`, `invokeToolInternal:988-993`), giving
  a wire-level witness that a rejected call did not change state.
- **committed-artifact** the snapshot/restore pair is unit-tested directly
  (`tests/unit/zz-todo-v3-contracts.test.ts:230-255`), and there is a committed dashboard/protocol
  vocabulary for rollback evidence (`rolledBack`, `failedIndex` in `protocol.ts:4809`,
  `sessions/manager.ts:1029-1055`, `src/_astro/src/game/integrity-plan.ts:416`). No test was run here.

## Gaps

- `rolledBack` and `failedIndex` are declared in `ToolFailureData`
  (`dispatcher.ts:369-370`) but **never assigned anywhere in `src/farmbench`** — the only occurrence is
  the type declaration. The dashboard reads fields that the live dispatcher never sets, so an agent
  or operator sees `undefined` and cannot tell whether a batch rolled back. This is a dead/advisory
  seam under the prompt's rule.
- No read exposes a single before/after pair of the seams the snapshot captures (stage 1), and the
  persisted grid snapshot read is not the in-memory grid the batch mutates (stage 6).
- **Docs contradict docs.** Working-tree `lat.md/tools.md:21,23` now correctly says no batch-level
  rollback and that `restoreSessionMutable` is unused; unchanged `lat.md/tools.md:3` still says tools
  run "through transactional dispatcher sessions"; unchanged `lat.md/runner-internals.md:41-45` still
  says the pair "implement[s] transactional batches" and "Batch rollback snapshots every mutable
  seam". An agent reading the design docs is actively misled about which contract is live.
- Historical leads in `ux_playwright/specs/testing_prompts/` (e.g. `54-cross-enterprise-rollback-probe.e2e.ts`
  claiming "invokeBatch restores state…", and `07-dispatcher-phase-stress-farmer.e2e.ts:199` expecting
  a break-on-first-failure) conflict with current source; they are stale and must not be treated as
  evidence of current behavior.

## Fix

- Implement the documented atomic rollback (stages 2, 4, 5) and populate `rolledBack`/`failedIndex` on
  the returned envelopes so the witness strip has real data. Alternatively, if independent
  application is the chosen contract, delete the dead fields and align both lat.md docs, and state
  plainly that a rejected batch is not atomic.
- Add a dispatcher-level `--seed 1` probe (not run here) comparing `run.state`, grid store,
  transcript length, idempotency map and persisted watermark immediately before and after a failed
  batch, with monotonic failure/lock counters excepted.

## Evidence

source-verified; committed-artifact; working-tree; historical e2e specs as leads only. No runtime probe.
