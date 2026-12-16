# Concurrent-rollback snapshot farmer — agent-readiness audit

Lens: a failing transactional batch under two contending provider sessions must restore every mutable seam exactly. Persona: an agent running at a fixed seed, forcing a batch to fail mid-way and comparing restored state with the pre-batch snapshot.

**Verdict: READY-WITH-GAPS.** `snapshotSessionMutable`/`restoreSessionMutable` cover the run object, round and reflection counters, monotonic failure/lock sets, idempotency, transcript lengths, a deep-cloned grid, the rollup cache and the store checkpoint, and durable rows are truncated back. Gaps: the run is captured by reference (safe only under immutability), and retained content-addressed ledger/event rows make the durable evidence a superset of the restored state after a rollback.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Limits and guard telemetry are disclosed; no session-limit readout for rollback risk. |
| 2 | Mutable seam coverage | [02-mutable-seam-coverage.md](02-mutable-seam-coverage.md) | All listed seams are in the snapshot type. |
| 3 | Monotonic counters | [03-monotonic-counters.md](03-monotonic-counters.md) | Failure counts and locks are merged, never reduced. |
| 4 | Grid and cache | [04-grid-and-cache.md](04-grid-and-cache.md) | Grid entries deep-cloned; rollup entries cleared. |
| 5 | Evidence | [05-evidence.md](05-evidence.md) | Source-verified; no runtime probe (Bun absent). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
