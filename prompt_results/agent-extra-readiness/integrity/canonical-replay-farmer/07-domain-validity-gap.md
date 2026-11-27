# Stage 7 — Domain-validity gap

**Design claim.** `lat.md/validity.md`: verification failures surface explicitly; the prompt's suspected seam is that a hash-valid but domain-invalid state may still pass verification.

**Source-verified finding.** `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (`:76-120`) verifies shape (`isRunManifest`, `:29-48`), `runId`, `stateHash === canonicalHash(state)` (`:102`), `catalogHash` (`:103`), and provenance fields (`:91-99`). It does **not** call `assertStateInvariants`, `assertDomainCapabilities` or `parsePersistedState`. A state object that violates domain invariants (e.g. duplicate field ids, negative cash, broken reconciliation) but whose bytes match the manifest hash would be accepted by this helper.

**Why the shipped path is still safe.** The only live caller, `cli/commands/verify-run.ts`, calls `assertStateInvariants(run.state)` at `:28` **before** `verifyRunManifest` at `:37`, and the state came from `store.readRun` → `readLatestSnapshotImpl` → `parseSnapshotRow`, which itself calls `assertStateInvariants` (`snapshot-storage.ts:343-348`). So a domain-invalid state cannot reach the helper through the CLI. `tests/unit/persistence/integrity.test.ts:97-150` source-specifies the invariant-on-read rejection.

**Residual risk.** `verifyRunManifest` is re-exported through `src/farmbench/public/persistence.ts:37`, so an external caller can invoke it directly with a hand-built state and skip the invariant gate. The helper's contract says "verifies the manifest matches the current state" — not "and that the state is valid" — so this is an API-level gap rather than a live benchmark exploit.

**Fix.** Add `assertStateInvariants(state)` at the top of `verifyRunManifest` (catch and return `false` on `TypeError`/`PersistedDataError`, rethrow I/O errors as today), or rename the helper to `verifyManifestHashes` and require callers to validate state first.

**Evidence class:** source-verified. No runtime probe run.
