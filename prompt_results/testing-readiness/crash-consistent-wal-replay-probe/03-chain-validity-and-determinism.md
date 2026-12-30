# 03 — Chain validity and replay determinism after recovery

**Evidence class:** `runtime-probed`

Covers prompt requirements 4 (chain validity) and 5 (replay determinism).

## Chain validity

After recovering the scenario-A directory (resume from tick 2 → tick 4):

| Layer | Check | Result |
|---|---|---|
| Snapshot state hashes | `store.readSnapshotStates(runId)` re-hashes every row through `parseSnapshotRow` | **5/5 valid** (ticks 0, 1, 2, 3, 4) |
| Snapshot hash family crosswalk | `stateIdentity(resumedState)` | raw `738fb18e…` matches the newest row's `state_hash`; canonical `23f7d9e4…` matches `stateHash()` |
| Ledger / event row hashes | `readLedgerEvidence` / `readEventEvidence` re-verify `row_hash` | **valid** (19 ledger rows) |
| Run manifest | `writeRunManifest` + `verifyRunManifest(dir, runId, state, catalogHash)` | **true** |
| Archive manifest | `writeRunArchiveManifest` + `verifyRunArchiveManifest` | **true** (rootHash `5ac7acbe…`) |
| Domain invariants | `assertStateInvariants` on every snapshot read | **pass** |
| Tamper — snapshot payload | mutate `finance.cashCents` by +1 | rejected: **`STATE_HASH_MISMATCH`** |
| Tamper — ledger row | mutate a posting payload without updating `row_hash` | rejected: **`ROW_HASH_MISMATCH`** |
| CLI verification | `bun src/farmbench/cli.ts verify-run <dir>` | `{"ok": true, "archiveVerified": true}`, exit 0 |

This matches `lat.md/provenance-integrity.md#Snapshot integrity` and
`lat.md/persistence-formats.md#Persisted JSON` (hash re-validation on read, no
trusted cached digest).

## Replay determinism

Three independent seed-1 runs at tick 4:

| Run | Canonical state hash |
|---|---|
| Recovered after scenario-A SIGKILL | `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |
| Clean uninterrupted run (same session path) | `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |
| Fresh seed-1 run from scratch | `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |

Posting ids and event ids are identical across all three; `scoreFarmRun`
results are byte-equal (`scoresEqual: true`).

### CLI resume check

```
bun src/farmbench/cli.ts replay <recoveredDir> --resume --until-day 2 --strict
→ resumeTick 3, verifiedTick 4, advancedPhases 1,
  restoredChecksum == resumedChecksum == "c0730ab2",
  resumedStateHash == uninterruptedStateHash == 23f7d9e4…, equal: true, exit 0
```

### Why the hashes agree

- `runTick` runs the same `CANONICAL_SYSTEM_ORDER` and exact expected system set
  (`lat.md/simulation.md#Tick ordering`).
- RNG is seed-addressed and stateless (`lat.md/simulation.md#Determinism`).
- Grid truth is restored from the snapshot-bound `grid_snapshot` record
  (`lat.md/persistence-formats.md#Grid snapshots`); `restoredChecksum` equals
  `resumedChecksum` (`c0730ab2`).
- `canonicalHash` orders keys by UTF-16 code units, avoiding locale drift
  (`lat.md/simulation.md#Determinism`, `src/farmbench/core/canonical.ts`).

## Residual caveat

Determinism is what makes the no-journal recovery safe. Any future
non-deterministic or side-effecting Night step would break this guarantee
without any journal to replay; ranked as F1/F2 in
[findings-and-fixes.md](findings-and-fixes.md).
