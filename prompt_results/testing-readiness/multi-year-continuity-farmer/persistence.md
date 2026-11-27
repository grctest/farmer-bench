# Persistence (snapshots, archives, hashes, comparability)

**Classification: GUARDED.** No year-boundary defect found; hashes remain chain-valid and results stay comparable in the 2-year probes.

Intent: `lat.md/persistence.md#Persistence`, `lat.md/provenance-integrity.md#Provenance and integrity`, `lat.md/persistence-formats.md#Persistence formats`, `lat.md/season-workflows.md#Season workflows#Manifests and sealing`.

## What persists vs resets

| Item | Persisted / reset | Evidence |
|---|---|---|
| State hash per tick | Stable, recomputable | `src/farmbench/engine/facade.ts:308#snapshot` → `RunSnapshot.stateHash`. Probe: 2-year no-op final hash `2c1ddde9…` identical on recompute |
| Snapshot integrity on read | Re-verified | `src/farmbench/persistence/snapshot-storage.ts:242#parseSnapshotRow` recomputes canonical hash and rejects mismatch (`PersistedDataError`); stored `state_hash` written at commit (`:76`) |
| Archive root hash | Chain-valid | `src/farmbench/persistence/archive.ts:130#buildRunArchive`, `:142-150` `rootHash = canonicalHash(sorted entries)`; `:513#hasValidRootHash` recomputes on verify |
| Manifest / result seals | Kept across seasons | `src/farmbench/season/manifests.ts#attemptContentHash/#sealManifestContentHashes`; `src/farmbench/runner/results.ts#verifySealedRunResultRecord` |
| Retention (evidence replacement) | Chain-valid, replacement-only | `src/farmbench/validity/retention.ts:23#indexRetainedEvidence` (canonicalHash fingerprint), `:66#assertReplacementOnlyForHarnessError` (same-seed, harness-only) |
| Snapshot retention window | Bounded; opening state preserved separately | `src/farmbench/persistence/run-store.ts:107#PROVIDER_TURN_RETENTION`, `:484#pruneSnapshots`; `attempt.ts:417` sets `snapshotRetention: 730`; opening state stored in `run_opening` (`run-store.ts:857`) so scoring never falls back to a pruned snapshot |
| Multi-year results comparability | Deterministic | 1-year seed-1 hash `1d900fba…`, 2-year seed-1 hash `5019df32…` — stable and distinct; same systems/order enforced by `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER/#assertSameSystemSet` |

## Reality check

- The 2-year run keeps one run/session (`scripted.ts:102`), so all phase commits share one hash chain; no new chain is started at the year boundary.
- `archive.ts` folds SQLite WAL before hashing (`:135-136`) and excludes transient `run.lock` from manifests (`lat.md/persistence-formats.md:29`), so a long run whose lock is released does not invalidate verification.
- `validity/retention.ts` governs evidence *replacement* (harness-error, same-seed), not run-duration retention; it is relevant to comparability but has no year-boundary semantics.
- Possible watch item (not a confirmed defect): provider seasons request `snapshotRetention: 730` (`attempt.ts:417`). A 2-year nightly series is ~730 snapshots and fits; a 3-year series (~1095) prunes older snapshots. Because opening state is stored separately (`run_opening`) and scoring uses opening vs terminal, comparability is preserved; this is classified Guarded with a note, not a finding.

## Runtime evidence

2-year no-op and scripted runs completed with stable hashes; `snapshot(run).stateHash` recomputed identically. Archive/retention behavior verified by code trace (no archive export/verify probe was run in this audit).

## Cross-relevance

`agent-readiness-v2/README.md:19-23` lists persistence/provenance chains among the fixed-and-reverified foundations; no readiness folder records a multi-year hash-chain defect. `lat.md/agent-readiness.md:15` notes cross-persona gaps but not persistence.
