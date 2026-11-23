# Stage 1 — Orientation

## Question

Does an agent see the store's current schema version and the latest supported version before it reads or commits a snapshot?

## Intended contract (docs)

`lat.md/persistence-formats.md#Migrations module` (lines 37–41) says schema migrations live in one forward-only table, names `[[src/farmbench/persistence/migrations.ts#MIGRATIONS]]` as the ordered list and `[[src/farmbench/persistence/run-store.ts#openRunStore]]` as the applier, and instructs "Keep migration order stable and add new versions at the end." `lat.md/persistence-formats.md#Snapshot storage module` (line 47) names `readSchemaVersion` as the gate on the legacy full scan. `lat.md/public-api.md#Versioning` (lines 19–23) says `SCHEMA_VERSION` "versions persisted artifact shapes." Together these imply the agent can learn both the current and the latest supported version.

## What works

- The migration table is a complete, closed, ordered enumeration: `src/farmbench/persistence/migrations.ts#MIGRATIONS:12-192` lists versions `1..9` with no gaps or reorders; `probe-store-gate.ts` reported `migrationVersions: [1,2,3,4,5,6,7,8,9]`, `migrationLatest: 9`.
- A fresh writable store reports the latest version: `probe-store-gate.ts` reported `freshUserVersion: 9`.
- Version constants do exist and are exported: `src/farmbench/version.ts#VERSION/SCHEMA_VERSION:4-8` and `src/farmbench/public/ops-config.ts:9` re-export `ENGINE_VERSION, SCHEMA_VERSION, VERSION`.

## What is broken or missing for an AI agent

- **No agent-facing version read.** A grep of `src/farmbench/tools/**` for `user_version|MIGRATIONS|schema.?version|latestVersion` returned no files. There is no `get_store_schema`, no version field in `[[src/farmbench/engine/observe.ts#buildObservation]]`, and no CLI subcommand that prints the store version. The agent cannot see either number through its tool surface.
- **The public version constant disagrees with the real gate.** `src/farmbench/version.ts#SCHEMA_VERSION:8` is `1`; the migration source of truth is `MIGRATIONS[MIGRATIONS.length-1].version = 9`. Probe field `singleSourceOfTruthMatchesPublicConstant: false`. An agent reading the public API is told the persisted schema is version 1 while the store actually requires version 9.
- **Three unrelated "schema version" notions are not disambiguated.** `SCHEMA_VERSION = 1` (public, advisory, no gating caller), `FarmState.schemaVersion = 1` (`src/farmbench/engine/state/types.ts#FarmState:359`, gated by `assertStateInvariants`), and DB `PRAGMA user_version` `1..9` (the actual migration gate). The docs call each a "schema version" without distinguishing them.
- **`migrate` and `assertCurrentSchema` are not published.** Both are private functions in `src/farmbench/persistence/run-store.ts:799` and `:837`; `src/farmbench/public/persistence.ts:40-44` exports only `openRunStore`, `RunStore`, and `RunStoreReader`. The section-4 reference to `run-store.ts#migrate` is an internal symbol with no external call path.

## Fix

1. Add a read-only `get_store_schema` tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning `{ currentUserVersion, latestSupportedVersion, migrations: MIGRATIONS.map(m => m.version) }`, sourced from `readSchemaVersion` and the `MIGRATIONS` tail.
2. Add a compact `persistence` view to `buildObservation` carrying the same two numbers so a text-only agent can reason about compatibility before a read or commit.
3. Replace `SCHEMA_VERSION = 1` with a value derived from `MIGRATIONS` (or rename it to STATE_SCHEMA_VERSION and document that it is the FarmState shape, not the DB schema), and re-export the DB latest version from `src/farmbench/public/persistence.ts`.

## Evidence citations

`src/farmbench/persistence/migrations.ts#MIGRATIONS:12-192`; `src/farmbench/persistence/run-store.ts:799,837`; `src/farmbench/version.ts#SCHEMA_VERSION:8`; `src/farmbench/public/persistence.ts:40-44`; `src/farmbench/engine/state/types.ts#FarmState:359`; tools grep for `user_version|MIGRATIONS`; `--seed 1` probe fields `migrationVersions`, `migrationLatest`, `publicSchemasVersion`, `singleSourceOfTruthMatchesPublicConstant`, `freshUserVersion`.
