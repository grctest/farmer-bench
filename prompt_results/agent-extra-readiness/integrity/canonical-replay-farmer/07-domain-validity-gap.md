# Stage 7 — Domain-validity gap — **closed**

Can a hash-valid but domain-invalid state still pass verification?

**Now-fixed (`source-verified`).** `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` calls `assertStateInvariants(state)` at `:83-90` before any hash comparison (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`). A domain-invalid state therefore returns `false` even if its hash matches the manifest. The prior audit's F1 is resolved by commit `b22a8a34`.

**Residual (`source-verified`, Low).** The check is in `verifyRunManifest` only; `parseSnapshotRow` (`snapshot-storage.ts:328-350`) independently calls `assertStateInvariants` too, so replay reads are consistent — but a caller that computes `canonicalHash` alone still has no domain gate. `canonicalHash` is a pure serializer by design (`lat.md/provenance-integrity.md#Canonical hashing`), so this is a documented precondition, not a defect on a live path.

**Fix.** None required for the resolved finding; if an explicit contract is wanted, rename the API to `verifyManifestHashes` and document the invariant precondition separately.
