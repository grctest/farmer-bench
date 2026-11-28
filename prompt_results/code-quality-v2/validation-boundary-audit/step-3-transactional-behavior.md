# Step 3 — Verify transactional behavior

Batch rollback now leaves no successful envelope or idempotency entry behind.

## Evidence

- **source-verified:** `src/farmbench/runner/dispatcher.ts:1656-1689` snapshots the session, invokes calls sequentially, and restores the snapshot on the first failure; `:1715-1718` caches idempotency entries only when `failedIndex === -1`.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:1727-1739` rewrites already-collected envelopes from a failed batch to `ok: false`, `status: 'rejected'`, `code: 'VALIDATION_ERROR'`, with `data.reason: 'ROLLED_BACK'` and `rolledBack: true`. The previous "returns ok:true envelopes for reverted calls" finding is **resolved in source**.
- **source-verified:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` restores the full mutable session, so state is clean after a failed batch.

## Proposed work

None required for rollback correctness. Optional: register a dedicated `BATCH_ROLLED_BACK` code if callers must distinguish a rollback from an ordinary validation rejection (error-model E2); that needs operator sign-off because it changes agent-visible status mapping.
