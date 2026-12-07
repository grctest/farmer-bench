# Stage: no history rewrite and state invariants

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | Ledger/snapshots via canonical state. |
| Reachable | Yes (source-verified) | `assertStateInvariants` runs at tick boundaries. |
| Executed | Not runtime-probed | - |
| Effective | Partially | Prior ledger/notices are append-only; the filing row is not. |
| Observable/recoverable | Yes | Snapshot hash mismatch raises `PersistedDataError`. |
| Settled/durable | Yes | Content-addressed ledger/event rows survive truncation. |
| Repeatable/economical | Yes | - |

## Per-stage trace

- **Canonical hashing is stateless (good):** [[src/farmbench/core/canonical.ts#canonicalHash]] has no cache; the
  cached variant ([[src/farmbench/core/canonical.ts#canonicalStringifyCached]]) uses a `WeakMap` keyed by object
  identity, and the engine's immutable-state contract keeps that safe. Under `FARMBENCH_VERIFY_CACHE=1` a mutated
  cached subtree throws [[src/farmbench/core/canonical.ts#CanonicalCacheMutationError]] (lines 120-131).
- **Prior rows are not rewritten (good):** a late claim appends a ledger posting and a scheduled item; it does not
  edit prior ledger lines. Snapshot integrity re-verifies the stored hash
  ([[src/farmbench/persistence/persisted-json.ts#parsePersistedState]]).
- **The filing row IS rewritten (gap):** [[src/farmbench/engine/disaster-aid.ts#recordAidFiling]] replaces the
  existing event+year filing. Earlier *snapshots* stay byte-identical, but the current-state filing is not
  append-only, so a backdated re-file changes what a later claim reads.
- **Invariant hub gap:** [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] validates many seams but
  none for `extendedSystems.aidFilings`; a grep for `aidFilings` finds it only in `engine/disaster-aid.ts`. The
  file header states that adding an optional state seam requires a matching invariant or a documented exemption
  (lines 8-10), so this is a missing guard rather than an intentional one. A malformed filing (negative acres,
  out-of-range loss day, duplicate event+year) would not be rejected at the tick boundary.
- **Scheduled item gap:** [[src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems]] does not validate
  `grant_payment` items, so an `AID-*` payment with a bad due day or amount is not caught.
- **Events invariant:** [[src/farmbench/engine/state/invariants.ts#assertEvents]] checks event time windows but not
  `yearIndex` consistency with `startTick`, which is what the cross-year filing gap leans on.
