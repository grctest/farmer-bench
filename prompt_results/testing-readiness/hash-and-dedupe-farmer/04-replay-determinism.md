# Path 4 — Replay determinism

## Scope

Replaying the deduplicated run must reproduce identical hashes.

## Design basis

- `lat.md/simulation.md#Determinism` — draws are seed-addressed; canonical JSON with
  UTF-16 key ordering makes state identity stable across locales and processes.
- `lat.md/persistence.md#Run store` — `commitPhase` writes day-log, snapshot, transcript and
  grid rows in one transaction; snapshot reads re-verify `state_hash`.
- `lat.md/provenance-integrity.md#Determinism and canonical shape` — scored canonical hashes
  exclude wall-clock timing and diagnostics; state identity is recomputed, not cached.

## Source anchors (`source-verified`)

- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (line 354) — recomputes
  the state digest on read; a mismatch raises `STATE_HASH_MISMATCH`.
- `src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl` — returns the newest or
  oldest verified state.
- `src/farmbench/core/canonical.ts#canonicalHash` — domain-prefixed, cache-free digest.
- `src/farmbench/engine/facade.ts#createRun` — deterministic opening state per seed.

## Observed state changes (`runtime-probed`, seed 1)

| Scenario | Result |
|---|---|
| Commit state at tick 7 twice (dedupe path) then `readLatestSnapshot` | restored state present |
| `stateHash(restored) === stateHash(replayState)` | `true` |
| `createRun({ seed: '1' })` twice | identical opening `stateHash` (`779448e9…f7b1517`) |
| Deduplicated tick-5 snapshot commit repeated | one row, both reads identical |

## Rejection codes

- `STATE_HASH_MISMATCH` / `INVALID_PERSISTED_DATA` are the defined failures for a
  replay frame whose bytes do not match its stored digest or shape; not triggered by a
  deduplicated commit.

## Score effects

None: replay reads the same verified snapshots the score is derived from; no NAV or score
difference was observed.

## Verdict for this path

**Pass** — replay of the deduplicated run reproduces identical state hashes, and a
repeated fixed-seed run reproduces the opening hash.
