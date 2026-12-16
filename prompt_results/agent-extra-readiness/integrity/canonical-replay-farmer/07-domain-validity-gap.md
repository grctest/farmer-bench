# Stage 7 — Domain-validity gap

Question: does a state that is hash-valid but domain-invalid still pass verification?

## What works

- `verifyRunManifest` runs the invariant hub before comparing hashes (`run-manifest.ts` lines 96–108), so a domain-invalid state returns false even if its hash matches a tampered manifest.
- `parseSnapshotRow` re-runs the hub on every persisted read (`snapshot-storage.ts` lines 330–360), and the `verify-run` CLI additionally calls the hub on the loaded state (`cli/commands/verify-run.ts` lines 20–35).
- The archive layer independently hashes the artifact tree, so a rewritten manifest plus state still fails the archive root.

## What is broken or missing

- The gap is closed on the verified paths; only a consumer that compares hashes without calling the hub (e.g. a hand-written script) could be fooled. No live path does.

## Evidence

- Source-verified: `run-manifest.ts`; `snapshot-storage.ts`; `verify-run.ts`.
