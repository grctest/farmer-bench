# Stage 5 — Manifest sealing

Does `verifyRunManifest` actually verify the sealed artifact against the recorded hash — and does it check domain validity?

## Intent

`lat.md/persistence.md#Manifests and archives` says `verifyRunManifest` "re-checks state and catalog hashes plus provenance on read"; `lat.md/provenance-integrity.md#Manifest and result sealing` says manifests carry content hashes and provenance fingerprints; `lat.md/cli-and-operations.md#Verification depth` claims `verify-run` checks domain invariants in addition to hashes and manifests; `lat.md/validity.md#Independent verifiers` says a missing verifier result fails closed.

## What works

- `src/farmbench/persistence/run-manifest.ts#writeRunManifest:52-73` seals `{runId, stateHash: canonicalHash(state), catalogHash, createdAt, rulesetId, difficulty, observabilityLevel, perturbationProfile}` atomically via `writeFileAtomic`.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest:76-105` checks `runId`, `stateHash === canonicalHash(state)`, `catalogHash`, and the four provenance fields; shape-checks with `isRunManifest` and re-decodes via `decodeJsonArtifact`. Tampered/missing JSON returns `false`; permission/I/O errors surface (`run-manifest.ts:106-119`).
- The CLI wrapper `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:28` does call `assertStateInvariants(run.state)` before `verifyRunManifest` (line 37) and `verifyRunArchiveManifest` (line 43), so the documented "verification depth" holds **for the CLI command only**.
- `src/farmbench/persistence/archive.ts#buildRunArchive:130-151` hashes every non-transient file in the run directory into a `rootHash` via `canonicalHash`, and `writeRunArchiveManifest` seals it (`archive.ts:205-215`).

## What is broken or missing

- **The public helper verifies the hash but not the domain.** `verifyRunManifest` has no `assertStateInvariants` import or call. It is exported on the public surface (`src/farmbench/public/persistence.ts:37`) and `api-manifest.json:967`, so any consumer can seal and verify a domain-invalid state. **Probe A (seed 1):** took the opening state, set `finance.cashCents = -1`, sealed with `writeRunManifest`, then `assertStateInvariants` threw `ledger cash must equal the finance cash balance` while `verifyRunManifest` returned `true`. This is exactly the suspected hash-valid/domain-invalid seam ([07-domain-validity-gap.md](07-domain-validity-gap.md)).
- **Sealed manifest is not byte-reproducible.** `createdAt: new Date().toISOString()` (`run-manifest.ts:63`) is wall-clock. **Probe C:** sealing the same seed-1 state twice gave identical `stateHash` (`7952f8be…`) but different manifest bytes (`...24.159Z` vs `...24.185Z`). Because the archive hashes every file including `manifest.json`, `rootHash` inherits the same non-reproducibility — contradicting the "re-derived from bytes" framing in `lat.md/provenance-integrity.md` and the "wall-clock excluded" claim in `lat.md/design-decisions.md#Determinism first`.
- **The manifest is unreachable from `farmbench run`.** `archive-run <dir>` requires a scored run directory (`src/farmbench/cli/commands/archive-run.ts:24-32`); `farmbench run` writes no directory (finding F1). A provider-free `mock` season fails report build before a complete sealed manifest can be produced (finding F5).

## Fix

1. Move domain validation into the seal/verify helper: import `assertStateInvariants` in `run-manifest.ts` and call it in both `writeRunManifest` (fail before sealing an invalid state) and `verifyRunManifest` (return `false` on invariant failure); keep `runVerifyRun`'s call as defence-in-depth. Add a regression test mirroring probe A.
2. Derive `createdAt` from run metadata that is itself sealed, or store it outside the hashed core so two identical runs produce byte-identical manifests; if wall-clock must stay for provenance, document explicitly that manifests are provenance-bound, not byte-reproducible, and exclude `createdAt` from `archive.rootHash`.
3. Wire `writeRunManifest`/`writeRunArchiveManifest` into the `farmbench run` path (or add `--persist`) so a fixed-seed season actually produces a seal that can be compared across re-runs.

See findings F3, F4, F5 in [findings-and-fixes.md](findings-and-fixes.md).
