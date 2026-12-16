# Stage 5 — Manifest sealing

Question: trace `verifyRunManifest`; does it actually verify the sealed artifact against the recorded hash?

## What works

- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` first runs `assertStateInvariants(state)` and returns `false` on a `TypeError`/`INVALID_PERSISTED_DATA`; it then reads `manifest.json` through `decodeJsonArtifact`, recomputes `canonicalHash(state)` and compares it with the recorded `stateHash`, checks `catalogHash` and `runId`, and re-checks provenance fields (source-verified, lines 96–150).
- A malformed manifest returns false; I/O errors surface. `verify-run` also verifies the archive manifest and exits 1 on failure.

## What is broken or missing

- Nothing; both hash and domain validity are checked, so the suspected "hash-valid but domain-invalid passes" seam is not confirmed on this path.

## Evidence

- Source-verified: `run-manifest.ts` lines 96–150; `cli/commands/verify-run.ts`.
