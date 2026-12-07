# Stage: pin at creation

## Claim under test

"`createRun` records the catalog hash and refuses a mismatched hash at open."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `CreateRunOptions` carries `catalog` and optional `catalogHash` (`src/farmbench/engine/facade.ts:100-120`). |
| Registration/availability | `createRun` and `restoreRun` exported from `engine/facade.ts`. |
| Handler | `createRun` binds `catalogHash: catalog.hash` (`facade.ts:223`); `restoreRun` compares `options.catalogHash !== catalog.hash` and throws (`facade.ts:262-266`). |
| Engine mutation | Opening state built from the supplied catalog (`facade.ts:190-196`). |
| Scheduler/Night caller | Session path `createSession` receives `run.catalogHash` + `run.catalog` but does not compare them (`src/farmbench/runner/dispatcher.ts:378-424`). |
| Persisted state/invariants | `assertNoCatalogReferences(state, catalog)` at creation/restore (`facade.ts:219`, `269-279`). |
| Observation/alert | `TypeError('run snapshot catalog hash does not match loaded catalog')` on restore. |
| Ledger/NAV | N/A. |
| Source symbol | `src/farmbench/engine/facade.ts#createRun`; `#restoreRun`; `src/farmbench/runner/dispatcher.ts#createSession`. |
| Evidence class | source-verified |

## Trace

1. Creation: pin recorded. ✅
2. Restore: pin enforced. ✅
3. Session creation (used by replay): pin present but not enforced. ❌

## Verdict

**Partially functional.** The pin exists and is enforced at `restoreRun`, but
`createSession` - the entry used by the replay commands - accepts a `catalog` whose hash
need not match `run.catalogHash`.
