# Stage 5 — Manifest sealing

**Design claim.** `lat.md/persistence.md#Manifests and archives`: `verifyRunManifest` re-checks state and catalog hashes plus provenance on read; `lat.md/provenance-integrity.md#Manifest and result sealing`: matching hashes are required.

**Source-verified implementation.** `src/farmbench/persistence/run-manifest.ts`:
- `writeRunManifest` (`:52-73`) writes `{runId, stateHash: canonicalHash(state), catalogHash, createdAt, rulesetId, difficulty, observabilityLevel, perturbationProfile}` via `writeFileAtomic` (atomic rename, `persistence-formats.md#Atomic writes`).
- `verifyRunManifest` (`:76-120`): decodes JSON, shape-checks with `isRunManifest` (`:29-48`), re-derives `runProvenanceFromState(state)` and compares optional provenance fields (`:90-99`), then returns true only if `runId`, `stateHash === canonicalHash(state)`, `catalogHash` and provenance all match (`:100-105`). Missing/malformed JSON returns false; I/O errors are rethrown (`:106-118`).

**Live caller.** `cli/commands/verify-run.ts:37-42`, inside `withSingleRun(..., {readonly:true})`, after `assertStateInvariants(run.state)` at `:28`.

**What works.** The seal cannot be transplanted between runs (runId + provenance check), and a manifest edit is detected by the hash comparison. `tests/unit/persistence/run-manifest.test.ts:18` source-specifies verify/tamper behaviour.

**What is broken/missing.** `verifyRunManifest` does **not** call `assertStateInvariants` itself. See [07-domain-validity-gap.md](07-domain-validity-gap.md). Also, `createdAt` is written with `new Date().toISOString()` (`:63`), but it is not part of verification and does not affect scored hashes — consistent with `provenance-integrity.md:7` (wall-clock excluded from scored hashes).

**Evidence class:** source-verified. No runtime probe run.
