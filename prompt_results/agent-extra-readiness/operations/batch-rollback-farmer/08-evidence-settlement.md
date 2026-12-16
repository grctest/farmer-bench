# Stage 8 — Evidence and settlement

Question: does the before/after intra-batch comparison show the snapshot's guarantees holding in state, or is rollback partial?

## What works

- **source-verified** the snapshot/restore pair is unit-tested for the seams it captures
  (`tests/unit/zz-todo-v3-contracts.test.ts:230-255`).
- **source-verified** the batch keeps a deterministic per-call result list and charges the round budget once per batch (dispatcher.ts:1811-1830), so the batch envelope is auditable.

## Gaps

- **Rollback is entirely absent in the live path**: the intra-batch before/after comparison would show every mutation from earlier calls surviving a later failure, because `restoreSessionMutable` is never called (see stages 4-6). The only test of the restore is a direct unit call, not a failed batch.
- The docs assert the opposite of the code (`lat.md/tools.md:21,23`), so an agent reading the design docs is actively misled about batch atomicity.
- The batch has no call-count cap despite the documented 12-call limit.

## Fix

- Implement the documented rollback and add a dispatcher-level test with a `--seed 1` session: call A mutates a grid cell and a work order, call B fails, then assert the session's `run.state`, grid store, transcript length, idempotency map and persisted watermark equal the pre-batch snapshot (failure-count/locked-call monotonicity excepted).
