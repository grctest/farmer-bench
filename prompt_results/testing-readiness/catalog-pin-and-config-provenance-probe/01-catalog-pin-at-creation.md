# 01 - Catalog pin at creation

Prompt criterion 1: `createRun` records the catalog hash and refuses a
mismatched hash at open.

## Source path

- `src/farmbench/engine/facade.ts#createRun` (146-228) loads (or accepts) one
  `LoadedCatalogBundle`, resolves the run config, builds the opening state from
  that catalog, validates it (`assertStateInvariants`,
  `assertNoCatalogReferences`, `assertDomainCapabilities`) and returns
  `{ seed, catalogHash: catalog.hash, catalog, state }` (221-227).
- `#restoreRun` (260-288) refuses before cloning:
  `if (options.catalogHash !== catalog.hash) throw new TypeError('run snapshot
  catalog hash does not match loaded catalog')` (262-266).
- `src/farmbench/runner/dispatcher.ts#createSession` (409-417) calls
  `assertCatalogHashMatches` (394-405), which throws when a run's recorded hash
  differs from the loaded catalog. Replay/resume rebuilds a session straight
  from persisted state and never passes through `restoreRun`, so this is the
  enforcement point for `farmbench replay`.
- `src/farmbench/cli/commands/replay.ts` loads the catalog (221, 357) and builds
  the session with `catalogHash: run.meta.catalogHash` (222-232, 358-368).

## Manifest verification

`persistence/run-manifest.ts#writeRunManifest` (83-104) stores `runId`,
`stateHash: canonicalHash(state)`, `catalogHash`, a clock-derived `createdAt`
and the four run-mode fields. `#verifyRunManifest` (107-165) returns true only
when the run id, recomputed state hash and catalog hash match, and the recorded
run-mode provenance matches the state.

## Runtime probe (`/tmp/opencode/probe56.ts`, seed 1)

| Check | Result |
|---|---|
| `run.catalogHash === catalog.hash` | true |
| `restoreRun` with the same hash | same state hash |
| `restoreRun` with `deadbeef` | `TypeError: run snapshot catalog hash does not match loaded catalog` |
| `createSession` with `deadbeef` | `TypeError: run catalog hash deadbeef does not match loaded catalog ...` |
| manifest verify with pinned catalog | true |
| manifest verify with swapped catalog | false |

No guard was weakened and no catalog data was edited.
