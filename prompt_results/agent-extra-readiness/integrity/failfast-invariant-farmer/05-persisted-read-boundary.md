# Stage 5 — Persisted read boundary

## Question

Does a reloaded snapshot get checked by the invariant hub before the agent can act on it?

## Intended contract (docs)

`lat.md/invariants.md` (line 5): "Invariants run on every validated tick and on every persisted read, making corruption fail fast." `lat.md/simulation.md#Farm state and invariants` (line 29): "`assertStateInvariants` runs on every tick and snapshot read". `lat.md/persistence-formats.md#Persisted JSON` (lines 19–23): "Persisted payloads are parsed and validated before use, never trusted by shape". `lat.md/persistence.md#Run store` (lines 7–11): snapshots are content-hashed so tampered state fails verification on read. `lat.md/cli-and-operations.md#Verification depth` (lines 37–41) says `verify-run` additionally checks domain invariants.

## Observed result (fixed-seed probe)

A seed-1 opening state was cloned and made domain-invalid only (`finance.cashCents += 1`, so the ledger cash balance no longer reconciles — shape, arrays, enums, and content hash were all still valid):

| Reader / validator | Result |
|---|---|
| `parsePersistedState(corrupt)` | **accepted** (shape-only checks) |
| `assertStateInvariants(corrupt)` | `TypeError: ledger cash must equal the finance cash balance` |
| `parseSnapshotRow({state_json, state_hash})` with a recomputed matching hash | **accepted**, `snapshotReadReturnsCorruptState: true` |
| `restoreRun({state: corrupt, catalogHash, seed:'1'})` | `TypeError: ledger cash must equal the finance cash balance` |

## Interpretation

The live persisted-read chain is `readSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts:269`) / `readLatestSnapshotImpl:261` → `parseSnapshotRow:242` → `parsePersistedState:76` → `sha256HexUtf8(canonicalStringifyCached(state))` hash comparison at lines 249–256. `parsePersistedState` checks only that `clock`, `finance`, `ledger`, and the collections exist with finite numbers/arrays (`persisted-json.ts:76-132`); it never calls the hub. `parseSnapshotRow` checks the stored digest only — a deliberate design documented in its own comment at lines 235–241 ("tamper detection beyond shape lives in the stored `state_hash` check"). A hash-valid but domain-invalid state is therefore returned to callers.

The reader that *does* call the hub, `src/farmbench/engine/facade.ts#restoreRun:195-219` (hub at line 210), has **no production caller**: grep finds it only in `src/farmbench/public/engine.ts:769`, `src/farmbench/public/engine-core.ts:72` (barrel re-exports) and tests. It is exactly the "published helper with no live caller" pattern the audit lens treats as a defect.

`openReplayCursor` / `stepCursor`, `session-commit` watermarks, and the run-store migrations (`run-store.ts:907,936,958`) all use `parsePersistedState`-based parsing, so the same gap applies to replay and migration reads. The one live hub-on-read path is the operator CLI `src/farmbench/cli/commands/verify-run.ts:28`, which an agent playing through tools cannot invoke.

## What works

- Hash tampering is detected: `parseSnapshotRow` recomputes the canonical digest and raises `PersistedDataError('STATE_HASH_MISMATCH')` when it differs (lines 251–255).
- `restoreRun` is a correct, ready-made validating reader (hub + `assertDomainCapabilities` + deep clone + catalog-hash check); it only needs to be wired in.
- `verify-run` already demonstrates that hub-on-read is feasible in the current type system.

## Fix

1. In `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`, call `assertStateInvariants(state)` after `parsePersistedState` and the hash check; convert a thrown `TypeError`/`HarnessError` into `PersistedDataError('INVALID_PERSISTED_DATA', ...)` with the invariant message. Apply the same check at the three `run-store.ts:907,936,958` migration call sites.
2. Alternatively (or additionally), make `readSnapshotImpl`/`replay` go through `facade.ts#restoreRun` so there is one validating read path, and delete the duplicate shape-only parser from the live path.
3. Add a regression test that a row with a correct `state_hash` but a broken ledger cash invariant throws `PersistedDataError`, and update `lat.md/persistence-formats.md#Persisted JSON` / `lat.md/invariants.md` to match the implemented behavior.

## Evidence citations

`lat.md/invariants.md:5`; `lat.md/simulation.md#Farm state and invariants:29`; `lat.md/persistence-formats.md#Persisted JSON:19-23`; `lat.md/persistence.md#Run store:7-11`; `lat.md/cli-and-operations.md#Verification depth:37-41`; `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-132`; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`; `src/farmbench/engine/facade.ts#restoreRun:195-219`; `src/farmbench/cli/commands/verify-run.ts:28`; seed-1 probe fields `persistedRead.*`.
