# 04 — Transactional batches and telemetry

**Result: HELD. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/runner-internals.md#Turn transcripts`: attempts are recorded; prompt expects rollback on failure.

## Observed implementation

- `src/farmbench/runner/dispatcher.ts:1606-1697` — `invokeBatch` snapshots session (`:1635`), runs calls sequentially (`:1645-1652`), and on the first failure restores the snapshot and breaks (`:1654-1667`).
- `:1663-1666` — comment states store writes and transcript tail roll back together; ledger/event rows converge on retry.
- `:1678-1696` — cache entries are written only on all-success; telemetry for attempts is available through `sessionOperatorTelemetry` (`:540-560`, tool-call and error-code counts) and `runner/observability.ts`/`runner/timeline.ts`.
- `:1610-1619` — over-large batches rejected whole; `:1620-1634` — phase advancement must be final.

## Assessment

Rollback and attempt telemetry are present. No probe verified store convergence after a mid-batch failure.
