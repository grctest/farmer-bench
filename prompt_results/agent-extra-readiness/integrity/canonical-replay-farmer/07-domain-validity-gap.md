# 07 — Domain-validity gap: does a hash-valid but domain-invalid state pass?

## Contract / suspected seam

The prompt flagged the hypothesis that "a state that is hash-valid but domain-invalid still passes verification", i.e. that a matching canonical hash alone is accepted without checking state invariants. `lat.md/persistence.md#Manifests and archives` says `verifyRunManifest` re-checks state and catalog hashes; `lat.md/persistence.md#Canonical state and persistence` says `parsePersistedState` re-validates shape and snapshots re-verify hashes on read.

## Source trace

- `canonicalHash` deliberately does not encode invariants — it only serializes. So any structurally canonical state has a valid digest.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` calls `assertStateInvariants(state)` first (`run-manifest.ts:119-127`) and returns `false` on any invariant failure.
- `src/farmbench/persistence/snapshot-storage.ts` verifies the stored raw hash and then calls `assertStateInvariants(state)` (`snapshot-storage.ts:370-381`), mapping failures to `PersistedDataError('INVALID_PERSISTED_DATA', …)`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`:256`) runs all per-domain checks (ledger balance, cash reconciliation, clock, work orders, etc.).

## Probe evidence (`runtime-probed`, seed 1)

Constructed a hash-valid, domain-invalid state by nudging `finance.cashCents + 1` without touching the ledger:

- `canonicalHash(invalidState)` computes successfully and differs from the valid hash → the trap state is hash-valid.
- `assertStateInvariants(invalidState)` throws `"ledger cash must equal the finance cash balance"`.
- `writeRunManifest` with the invalid state then `verifyRunManifest(dir, 'run-inv', invalidState, catalogHash)` → **`false`** (invariant gate wins over the matching hash).
- Injected the same hash-consistent but domain-invalid state as a `state_snapshot` row (correct raw SHA-256), then `readLatestSnapshot` → throws `"ledger cash must equal the finance cash balance"`.

## What works / what is broken

- **The suspected seam is closed** on both the manifest and snapshot read paths: a matching hash is not sufficient; domain invariants are re-checked and failures reject.
- **Minor ergonomics:** `verifyRunManifest` collapses invariant failure into a bare `false` (no reason), so library callers cannot distinguish "hash mismatch" from "domain-invalid". The CLI `verify-run` compensates by running `assertStateInvariants` itself first.

## Fix

None required for correctness. Optional: have `verifyRunManifest` surface a typed reason (e.g. `{ ok: false, reason: 'STATE_INVARIANT_FAILED' }`) or add a `verifyRunManifestDetailed` wrapper so callers and the Elysia route can explain the rejection.

