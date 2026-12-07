# Stage 6: Cell fingerprint

Compare `hashF32` digests from `referenceNightClose` across the two paths.

| Gate | Status |
| --- | --- |
| Exposed | Yes (`hashF32`) |
| Reachable | Yes |
| Executed | Only on the final scalar |
| Effective | Partially |
| Observable | Yes |
| Settled | n/a |
| Repeatable | Yes |

## Trace

- Tool/schema: engine helper.
- Registration/availability: `hashF32` (`kernels.ts:82`).
- Handler: FNV-1a over each value's exact float64 bytes.
- Usage: `hashF32([syncClose.value])` and `hashF32([shardedClose.value])`
  (`performance.ts:434`, `:448`). Only the single reduced scalar is hashed, not the cell
  rasters or partial vectors.
- Engine mutation: none.
- Scheduler/Night caller: profile only.
- Persisted state/invariants: none.
- Observation/alert: digests appear in parity failure text (`performance.ts:634`).
- Ledger/NAV: none.
- Source symbol: `kernels.ts:82`, `performance.ts:434`.
- Evidence class: source-verified.

A scalar digest can prove "the totals differ" but cannot localize which shard or cell
diverged, and it is not a per-cell fingerprint. Recorded with SP-02.
