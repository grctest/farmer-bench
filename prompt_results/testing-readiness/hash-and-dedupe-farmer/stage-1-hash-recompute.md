# Stage 1 - Recompute on mutation

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `stateHash` is a public facade export (`src/farmbench/engine/facade.ts:447`). |
| Reachable | Yes | `snapshot` calls it (`facade.ts:439`); persistence calls `writeSnapshotImpl`. |
| Executed | Not re-probed | Runtime not re-probed; source path traced. |
| Effective | Yes | `stateHash` calls uncached `canonicalHash` (`facade.ts:448`). |
| Observable/recoverable | Yes | A mismatch surfaces as `STATE_HASH_MISMATCH` through `PersistedDataError`. |
| Settled/durable | Yes | Hash and JSON are written in one snapshot row. |
| Repeatable/economical | Yes | One serialization feeds JSON and digest in `writeSnapshotImpl`. |

## Trace

- Tool/schema: no agent tool; internal facade export.
- Registration/availability: exported from `engine/facade.ts`; documented at `lat.md/design-decisions.md:35`.
- Handler: `stateHash(state)` -> `canonicalHash(state)` (`facade.ts:447-448`).
- Engine mutation: none; read-only.
- Scheduler/Night caller: snapshot writes happen through `commitPhase` -> `writeSnapshotImpl` (`src/farmbench/persistence/run-store.ts:345`, `:493`, `:1202`).
- Persisted state/invariants: `writeSnapshotImpl` uses `canonicalStringify(state)` (uncached) and `sha256HexUtf8` (`src/farmbench/persistence/snapshot-storage.ts:69-73`), so an in-place mutation cannot yield a cached digest.
- Observation/alert: hash mismatch on read is wrapped as `PersistedDataError`.
- Ledger/NAV: no direct effect.
- Source symbol: `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/core/canonical.ts#canonicalHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.
- Evidence class: source-verified.

## Result

Pass. The hash is recomputed from current state on both the facade and persistence paths. `canonicalHashCached` (`src/farmbench/core/canonical.ts:72`) is documented as cached, but it has no live caller in `src/farmbench` (only its definition matches). The design-decisions doc correctly explains that `stateHash` deliberately uses the uncached path; `lat.md/persistence.md:33` still claims the opposite (see finding F-50-1).
