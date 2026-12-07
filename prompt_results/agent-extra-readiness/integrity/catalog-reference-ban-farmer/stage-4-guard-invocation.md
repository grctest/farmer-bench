# Stage 4 - Guard invocation

Trace `assertNoCatalogReferences`; is it actually called on commit and reload?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `catalog-reference.ts:83` |
| Reachable | Yes | source-verified | 6 live call sites |
| Executed | Yes on facade paths | source-verified | `facade.ts:219,269,279,307,349`, `dispatcher.ts:385` |
| Effective | Partial | source-verified | absent from persistence write path |
| Settled/durable | No | source-verified | commit boundary does not re-check |

## Live caller chain

| Caller | Purpose |
| --- | --- |
| `engine/facade.ts:219` | run creation |
| `engine/facade.ts:269` | restore before clone |
| `engine/facade.ts:279` | restore after clone |
| `engine/facade.ts:307` | `endPhase` entry |
| `engine/facade.ts:349` | `endPhase` after detach |
| `runner/dispatcher.ts:385` | `createSession` boot |

## Trace

- Tool/schema: no tool; internal guard.
- Registration/availability: exported from the state seam.
- Handler: `sharedCatalogReferences` walks state and catalog by identity/fingerprint, throws on any match.
- Engine mutation: guard is read-only.
- Scheduler/Night caller: reached through `endPhase`.
- Persisted state/invariants: **not** called by `writeSnapshotImpl` (`snapshot-storage.ts:62-107`) or `RunStore.writeSnapshot`/`commitPhase` (`run-store.ts:491-519`).
- Observation/alert: `TypeError` with count.
- Source symbol: `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences`.
- Evidence class: source-verified.

## Assessment

The guard is genuinely live on facade transitions. The design doc (`state-seams#Catalog references`, line 39-41) says it is "enforced at the commit boundary" and "at dispatch"; the dispatcher only calls it at session boot, and the durable commit path never calls it. See FB09-H1 and FB09-L1.
