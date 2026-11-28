# Step 4 — Preserve ordering

Persistence, archive and evidence writes remain sequenced; no concurrency was introduced by this audit.

## Evidence

- **source-verified:** `lat.md/persistence-formats.md` and `lat.md/provenance-integrity.md` document atomic writes, exclusive writer locks and archive chains. `src/farmbench/persistence/run-store.ts#openRunStore` and `src/farmbench/persistence/archive.ts#writeRunArchiveManifest` are the commit/archive seams.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:1656-1689` processes batch calls sequentially, taking one snapshot and restoring it on the first failure; commit order and round charging are unchanged.
- **source-verified:** `src/farmbench/season/orchestration.ts#orchestrateSeason` preflights providers, runs attempts under a concurrency cap, and writes sealed manifests (`lat.md/architecture.md`).

## Proposed work

None. Do not parallelize commit/evidence writes or change retry semantics to silence a warning.
