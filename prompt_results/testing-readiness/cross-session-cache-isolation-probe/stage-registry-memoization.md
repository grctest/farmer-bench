# Stage: registry memoization

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | Tool list / snapshot envelope. |
| Reachable | Yes (source-verified) | [[src/farmbench/runner/dispatcher.ts#availableTools]]. |
| Executed | Not runtime-probed | - |
| Effective | Yes | Caches are per-session or identity-keyed. |
| Observable/recoverable | Yes | `snapshotCacheReverificationCount` under the verify flag. |
| Settled/durable | Not persisted | Rebuilt per session. |
| Repeatable/economical | Yes | Deterministic names. |

## Per-stage trace

- **Tool-schema cache:** [[src/farmbench/runner/dispatcher.ts#availableTools]] reuses `toolNameCache` only when
  `cached.state === session.run.state && cached.phase === phase` and, under `FARMBENCH_VERIFY_CACHE=1`, the stored
  hash matches (lines 1617-1629). It is a field on `ToolSession`, not a module global, so two sessions never share
  it.
- **Snapshot cache:** [[src/farmbench/runner/dispatcher.ts#snapshotCached]] keys on state identity and
  [[src/farmbench/runner/dispatcher.ts#verifySnapshotCache]] drops the cache when the envelope hash drifts.
- **Idempotency:** keyed by `idempotencyKey(session, name, args, callId)` into a per-session `Map`, cleared on
  phase advance (dispatcher lines 1408, 919-983) and on batch rollback.
- **Canonical hashing:** [[src/farmbench/core/canonical.ts#canonicalHash]] is stateless; the cached serializer's
  `WeakMap` is keyed by object identity
  ([[src/farmbench/core/canonical.ts#canonicalStringifyCached]]), so identical content in two sessions lives in
  different objects and cannot cross-contaminate.
- **Catalog memoization:** catalog bundles are reconciled against a stored hash
  ([[src/farmbench/catalog/loader.ts#loadCatalogBundle]]) rather than mutated per session.
- **Persisted state/invariants:** none of these caches enter `FarmState` or a canonical hash.
- **Ledger/NAV:** no interaction.

No shared mutable registry object was found on the session path.
