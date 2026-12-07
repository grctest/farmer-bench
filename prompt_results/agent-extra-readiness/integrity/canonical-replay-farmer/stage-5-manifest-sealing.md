# Stage 5 - Manifest sealing

Trace `verifyRunManifest`; does it actually verify the sealed artifact against the recorded hash?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `run-manifest.ts:77` |
| Reachable | Yes | source-verified | `public/persistence.ts:37` |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Yes | source-verified | hash + catalog + provenance + invariants |
| Observable/recoverable | Yes | source-verified | boolean, throws on I/O errors |

## Stage trace

- Tool/schema: persistence helper.
- Registration/availability: exported publicly.
- Handler: `verifyRunManifest(dir, runId, state, catalogHash)`.
- Checks: `assertStateInvariants(state)` first (`run-manifest.ts:84`); manifest shape (`101`); `runId` (`114`); `stateHash === canonicalHash(state)` (`115`); `catalogHash` (`116`); provenance (`104-117`).
- Engine mutation: none.
- Persisted state/invariants: reads `manifest.json`.
- Observation/alert: false on tamper/missing; operational I/O errors rethrow (`119-134`).
- Source symbol: `src/farmbench/persistence/run-manifest.ts#verifyRunManifest`.
- Evidence class: source-verified.

## Assessment

Fully functional for the manifest: it verifies hash, catalog, provenance and domain invariants, and it distinguishes tampering from operational failure. The suspected "only checks the hash" seam is not present here.
