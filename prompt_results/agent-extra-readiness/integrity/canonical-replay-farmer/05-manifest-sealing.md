# Stage 5 — Manifest sealing — **prior finding resolved**

Does `verifyRunManifest` actually verify the sealed artifact — and now also domain validity?

**What works (`source-verified`, now includes the fix).** `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (`:77-129`) now calls `assertStateInvariants(state)` at `:83-90` (returning `false` for `TypeError`/`PersistedDataError`) **before** comparing `runId`, `canonicalHash(state)`, `catalogHash` and provenance (`:99-114`). This was added in commit `b22a8a34` (2026-11-28). `isRunManifest` (`:29-49`) shape-checks the decoded manifest; tampered/missing JSON returns `false`, while permission/I/O errors surface (`:115-128`). `lat.md/persistence.md#Manifests and archives` documents the read-time re-check.

**Now-fixed item.** The prior audit's F1 ("`verifyRunManifest` does not check domain validity") is **resolved** — removed from the active findings list. The exported API at `src/farmbench/public/persistence.ts` now also inherits the invariant check.

**Residual gap (`source-verified`).** Verification returns a bare boolean and is not exposed as an agent tool (F2).
