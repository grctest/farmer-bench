# Stage 1 — Orientation

**Prompt stage:** read the persistence docs; does the agent see the store's current schema version and the latest supported version?

**Verdict: MISSING for the agent, and the operator readout that exists is tautological.** Findings: [FB-SV-02](findings-and-fixes.md#fb-sv-02--medium-the-only-schema-version-readout-is-unreachable-for-exactly-the-stores-that-are-not-current-so-it-always-reports-10--10), [FB-SV-04](findings-and-fixes.md#fb-sv-04--medium-versiontsschema_version-is-a-published-constant-with-no-live-caller-and-public-apimd-claims-it-gates-store-migrations-while-the-stores-truth-is-migrationsat-1version-10).

## What the docs promise

- `lat.md/persistence-formats.md#Migrations module` (lines 59-67): one forward-only table, v1..v10, "the array index *is* the schema version recorded in `PRAGMA user_version`", readers gate legacy behaviour on `readSchemaVersion`.
- `lat.md/persistence-formats.md#Snapshot storage module` (lines 69-75): `parseSnapshotRow` verifies stored hashes on read; `readSchemaVersion` gates the legacy full scan.
- `lat.md/persistence.md#Run store` (lines 11-17): `openRunStore` opens a versioned store with forward migrations and read-only support; read-only handles "assert the current schema through `PRAGMA user_version`".
- `lat.md/public-api.md#Versioning` (lines 27-33): `version.ts#SCHEMA_VERSION` "versions persisted artifact shapes" and "The schema version gates migrations".

## Evidence traced

**The store does expose both values.** `RunStore`/`RunStoreReader` declare `readSchemaVersion()` and `expectedSchemaVersion()` (`src/farmbench/persistence/run-store.ts`, 236-239; implementations 828-834). `readSchemaVersion` reads `PRAGMA user_version` (`src/farmbench/persistence/snapshot-storage.ts`, 23-27); `expectedSchemaVersion` returns `MIGRATIONS.at(-1)?.version ?? 0` (currently 10).

**The agent tool surface does not expose either value.** The closest tool is `get_run_config` (`src/farmbench/tools/registry/foundation.ts`, 203-210), which reports difficulty/observability/perturbation provenance only. A search of `src/farmbench/tools` for `readSchemaVersion` or `user_version` yields nothing; the `schemaVersion` fields there belong to tool descriptors (`TOOL_SCHEMA_VERSION`), not to the store. The values are reachable only through the Elysia HTTP route `GET /api/runs/:runRef/integrity` (`src/_elysia/app/src/routes/runs.ts`, 735-808; fields at 784-786), rendered by `src/_astro/src/islands/RunDetail.tsx` (887-912).

**That readout cannot report anything but "current".** The route calls `openRun` (`runs.ts`, 129-136) → `inspectRun` (`src/farmbench/persistence/run-manager.ts`, 175-193) → `openRunStore(..., { readonly: true })`, whose `assertCurrentSchema` (`run-store.ts`, 895-908) throws for both a legacy (`< latest`) and a future (`> latest`) version. Only when the store is exactly at the latest version is `RunIntegrityView` built, so `schemaVersion` and `latestSchemaVersion` are always `10`/`10`. The UI's mismatch branch (`RunDetail.tsx`, 906-911: "A save from a newer schema is refused rather than read with guessed fields") is unreachable; a non-current store surfaces as a `BAD_REQUEST` error instead.

**The published constant points the wrong way.** `src/farmbench/version.ts` line 8 exports `SCHEMA_VERSION = 1` with the comment "Current persisted-state schema version for migration gating", re-exported by `src/farmbench/public/ops-config.ts` line 9. Nothing reads it for gating; the store's authority is `MIGRATIONS.at(-1)?.version` (10) at `run-store.ts` 833, 886 and 897. `lat.md/public-api.md` line 33 attributes migration gating to it.

## What works

- The store object carries both numbers, and the latest version is derived from one source (`MIGRATIONS`).
- A season created in a fresh run directory is always fully migrated, so an agent never has to reason about the version to play (see stage 3 and stage 7).

## What is broken or missing for an AI agent

- No in-session orientation: an agent cannot ask "what schema is this store, and what does this build support?" through any tool.
- The operator-facing answer is circular: stores that are not current are rejected before the version can be displayed, so the badge and its warning can never show a mismatch.
- The public `SCHEMA_VERSION = 1` contradicts the store's actual latest version (10) and is documented as the migration gate.

## Fixes

1. Add a version-tolerant read-only inspect path (raw `Database` + `PRAGMA user_version`, compared with `MIGRATIONS.at(-1)?.version`) and use it for the integrity route's version fields before any strict `inspectRun`.
2. Expose the same pair to the agent, either on an existing read tool or as a small `get_persistence_status` tool.
3. Separate the version domains: rename/redocument `version.ts#SCHEMA_VERSION` and derive a distinct `STORE_SCHEMA_VERSION` from `MIGRATIONS`; fix `lat.md/public-api.md` line 33.
