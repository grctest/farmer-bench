# Stage 5 — Mutation probe

Question: alter a catalog register between sessions and check whether a stored run's behavior changes.

## What works

- A persisted run stores the catalog hash in its manifest/provenance (`RunManifest`, `resultProvenance`), and `src/farmbench/engine/facade.ts#restoreRun` throws `run snapshot catalog hash does not match loaded catalog` when the loaded bundle hash differs (source-verified, lines ~256–262).
- Because state holds ids and scalars, an agent reading a stored record resolves it against the *current* bundle at read time - that is the intended behaviour for a replay with the same catalog, and a changed catalog cannot silently reinterpret the run because restore refuses the mismatch.
- The archive manifest independently hashes the run directory.

## What is broken or missing

- The behavioural part of the probe (run a season with catalog A, edit a register, restore with catalog B) was not executed: no Bun runtime is installed. The hash binding is source-verified.

## Evidence

- Source-verified: `facade.ts#restoreRun`; `run-manifest.ts`; `archive.ts`.
