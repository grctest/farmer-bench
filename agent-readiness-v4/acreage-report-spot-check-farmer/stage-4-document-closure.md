# Stage 4 — Document closure (acreage reporting, v4)

The missing public writer now exists.

**Works (FIXED AR-04).** `close_program_documents` is registered at `src/farmbench/tools/registry/programs.ts:927-960`; the seed-1 probe confirmed it is exposed. It resolves `requiredDocuments` from a known program definition or explicit input, walks `references` for transitive closure, and records a closure marker only when every document is on file. `programDocumentClosure` (`src/farmbench/engine/programs.ts:525-540`) is no longer engine-only.

**Residual.** Payment paths still do not gate on the closure marker; the stage is executable and verifiable but closure does not release funds by itself. Source-verified, runtime not re-probed for closure→payment behavior.
