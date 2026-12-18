# Stage 5 — Persisted read boundary: is a reloaded snapshot checked before the agent can act on it?

Prompt stage: §3.5 "Persisted read boundary — does a reloaded snapshot get checked before the agent can act on it?"

## Contract as documented

- `lat.md/persistence.md` (:9): "Verification happens on read, not on write alone: a changed state cannot match its stored digest, a changed ledger or event row cannot match its per-row hash, and the opening state is kept in its own table so retention cannot rewrite the scoring baseline."
- `lat.md/persistence-formats.md` (:37, :75): snapshot readers apply `assertStateInvariants`; `parseSnapshotRow` re-verifies the hash and the hub on every read, wrapping failures in `PersistedDataError`.
- `lat.md/error-model.md#Validation boundaries` (:41): `parsePersistedState` checks the load-bearing shape and raises `PersistedDataError` with `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH` or `ROW_HASH_MISMATCH`.

## The actual read paths

`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (:338-360):

```ts
const state = parsePersistedState(decodeJsonArtifact(row.state_json, 'state snapshot'));
const recomputed = sha256HexUtf8(canonicalStringify(state));
if (stored !== null && stored !== recomputed) throw new PersistedDataError('STATE_HASH_MISMATCH', ...);
try { assertStateInvariants(state); }
catch (error) { throw new PersistedDataError('INVALID_PERSISTED_DATA', errorMessage(error)); }
```

Live callers of `parseSnapshotRow`:

- `readSnapshotImpl` / `readLatestSnapshotImpl` (`snapshot-storage.ts`, :363-387) -> `RunStore.readLatestSnapshot` (`run-store.ts`, :589-592) -> Elysia resume (`src/_elysia/app/src/sessions/manager.ts`, :688-689, :1692-1697), `readRun` (`run-store.ts`, :396), verify routes (`src/_elysia/app/src/routes/runs.ts`, :153, :759, :862), `verify-run` (`src/farmbench/cli/commands/verify-run.ts`, :22).
- `readSnapshotStates` (`run-store.ts`, :607-632) for replay paging.
- `readOpeningStateImpl` (`run-store.ts`, :958-971) -> `readOpeningState` -> dashboard resume (:1697) and `scoreRunAtStop` (:430).
- `backfillOpeningStates` / `backfillStateHashes` migrations (`run-store.ts`, :1006, :1040) use the same `parsePersistedState` + `assertLegacyInvariants` pair before writing a hash.

Ledger and event rows have their own digest check (`parseHashedRow`, `snapshot-storage.ts`, :238-258) and grid rows check `record_hash` (`grid-snapshots.ts`, :101-113).

The manifest path is also hub-checked: `verifyRunManifest` (`run-manifest.ts`, :107-124) calls `assertStateInvariants(state)` before comparing hashes, and the CLI (`verify-run.ts`, :28-42) and API (`runs.ts`, :876-895) both run it.

## What works

- Every `FarmState` read from a snapshot, opening row or replay page goes through `parseSnapshotRow`, hence through the full hub. There is no raw `JSON.parse(...) as FarmState` read path in `src/` that I found.
- Hash verification is layered: state digest, per-row ledger/event digests, grid record digests, manifest digest.
- A tampered or domain-invalid row fails closed with a typed `PersistedDataError` before any caller (dashboard resume, replay, verify) can act on it.
- `restoreRun` (`src/farmbench/engine/facade.ts`, :260-288), when used, adds catalog-hash matching, `assertNoCatalogReferences` and `assertDomainCapabilities` on top of the hub.

## What is broken or missing for an AI agent

1. **The write boundary is unguarded (HUB-05).** `writeSnapshotImpl` (`snapshot-storage.ts`, :62-107) and `commitPhaseImpl` (`run-store.ts`, :1275-1307) never run the hub. In `snapshotMode: 'phase'` (`run-store.ts` default :308; dashboard :1371-1372, :1512-1513) every day-phase commit stores a state that only passed `assertSummaryInvariants`. The read gate then turns a recoverable invalid state into an unreadable run. This is the intended "verify on read" design, but it means the fail-fast point is after the damage is persisted.
2. **`restoreRun` has no live caller (HUB-06).** `grep -r "restoreRun(" src/` finds only its definition. The dashboard resume path builds `FarmRun` by hand (`manager.ts`, :1725-1732) from `readLatestSnapshot` (hub-validated) but skips `assertNoCatalogReferences` and `assertDomainCapabilities`. `applyFieldZones` (`facade.ts`, :355-386), the other facade boundary that runs the hub plus catalog and capability checks, likewise has no caller; the zone tool path (`src/farmbench/tools/registry/advanced-systems.ts`, :2743) goes through the dispatcher instead, which covers the hub but not `assertDomainCapabilities`.
3. **The terminal state is written and sealed without a read-time check in the season path (HUB-01).** `executeAttemptInner` scores the in-memory state at `attempt.ts:632`, then writes the exact terminal snapshot (:739-743), the manifest (:764-769) and the archive. No hub runs between scoring and sealing. The dashboard path is better: `scoreRunAtStop` re-reads through `parseSnapshotRow` (`run-store.ts`, :430-431). A season attempt that ends mid-day (round budget, provider failure, interruption) can therefore seal a score computed from a state that never passed the full hub.
4. **Grid truth on resume is restored without the checksum the replay path verifies (HUB-10).** `createSession` restores persisted grid records at `dispatcher.ts:431-434` via `restoreFieldGrid`; `assertRestoredGridChecksum` (`grid-snapshots.ts`, :163-202) is only called from `restoreGridSnapshotsForReplay` (:228-267), used by the replay CLI (`cli/commands/replay.ts`, :356). Row hashes are still verified on read, so this is a defence-in-depth gap, not a tamper hole.
5. **The strict mode of `parsePersistedState` has no production caller (HUB-09).** All five call sites use the default (`snapshot-storage.ts:342`, `run-store.ts:1006,1040,1105`, `invariants-standing-reload.ts:23`). The hub is stronger anyway, so this is a dead option rather than a weak boundary.

## Fixes

- Run `assertStateInvariants(state)` inside `writeSnapshotImpl` (or at least in `commitPhaseImpl` and `writeSnapshot`) before serializing; on failure, abort the commit and surface a harness fault. This makes a corrupt state fail at the boundary that produced it instead of at the next resume.
- Call `restoreRun` from `HumanSession.restore` (or add the two missing guards there) so the documented restore boundary is the one actually used.
- Before `scoreFarmRun` in `executeAttemptInner`, run `assertStateInvariants(session.run.state)` and fail the attempt as a harness error if it throws; the same check belongs immediately before the terminal `writeSnapshot`.
- Verify `checksumV2` when restoring grid snapshots into a session, not only in replay.
- Remove the `strict` option of `parsePersistedState` or use it in the migration/backfill paths where the hub is not yet available.
