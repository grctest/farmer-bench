# Findings and fixes — batch rollback

Verdict **NOT-READY**: the documented transactional batch does not roll back at all.

## F1 [High] `invokeBatch` never restores on failure

- **Where:** `src/farmbench/runner/dispatcher.ts#invokeBatch` snapshots at dispatcher.ts:1799, then loops every call through `invokeToolInternal` (:1812-1821) and returns all results; `restoreSessionMutable` is imported at :107 but has no call site. Live callers of `invokeBatch`: `providers/session.ts:1184`, `runner/play.ts:227`, `season/human-baseline.ts:225`.
- **Why:** `lat.md/tools.md:21` promises "transactional with rollback" and `:23` promises rollback "on the first failure so a rejected batch leaves no phantom phase". In code a failed call neither aborts the batch nor skips later calls, and earlier mutations stay committed.
- **Fix:** on the first `!result.ok`, call `restoreSessionMutable(session, snapshot)` (after extending the snapshot, F2) and return the results up to and including the failure; or rewrite the docs to the independent-application semantics.
- **Evidence:** source-verified (grep for `restoreSessionMutable` shows only the import and a unit test) + committed-artifact (lat.md/tools.md).

## F2 [Medium] Snapshot omits mutable session seams

- **Where:** `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` (:15-36) omits `callIdFingerprints`, `harnessErrors` and `lastCommitted` (`ToolSession` fields at dispatcher.ts:294,298,302).
- **Why:** even a wired restore would leave call-id conflict fingerprints and harness faults from the rolled-back calls, and `lastCommitted` is only re-set through the checkpoint branch.
- **Fix:** capture and restore them (or declare `harnessErrors` append-only evidence explicitly).
- **Evidence:** source-verified.

## F3 [Medium] No batch call-count cap although the docs claim one

- **Where:** `invokeBatch` (dispatcher.ts:1765) has no length check; `MAX_TOOL_CALLS_PER_ROUND` is referenced in `lat.md/tools.md:23` but exists nowhere in `src/` or `tests/`.
- **Why:** a provider can submit an unbounded batch, each call charging state and transcript work; the documented limit is a dangling reference.
- **Fix:** add `MAX_TOOL_CALLS_PER_ROUND = 12` to `runner/limits.ts` and enforce it, or remove the claim.
- **Evidence:** source-verified (empty grep) + committed-artifact.

## F4 [Low] `run` by reference has no mutation guard

- **Where:** `snapshotSessionMutable` stores `run: session.run` (:71) while `cloneGridStore` deep-clones the mutable grid (:88).
- **Why:** the reference restore is correct only under the immutable-state rule; an in-place writer would survive rollback silently.
- **Fix:** under a verification flag, deep-freeze the run state (as `finalizeRun` does for caches) so an in-place mutation throws during the batch.
- **Evidence:** source-verified + committed-artifact (`lat.md/design-decisions.md#Immutable state`).

## F5 [Low] No rollback observability

- **Where:** `ToolSession`/observation: no read exposes `GridTickSnapshot` dirty chunks, transcript length or carry-over fields for a before/after batch comparison.
- **Fix:** add a bounded session-state read (see `01-orientation.md`).
- **Evidence:** source-verified.

## Verified working

- **source-verified** the snapshot deep-clones grid rasters, dirty bits, thermal arrays and zone caches (session-snapshot.ts:35-64).
- **source-verified** `restoreSessionMutable` restores all captured seams, keeps failure strikes monotonic, truncates the store to the checkpoint and clears the rollup cache (session-snapshot.ts:102-160).
- **committed-artifact** the snapshot/restore pair passes a direct contract test (`tests/unit/zz-todo-v3-contracts.test.ts:230-255`).
