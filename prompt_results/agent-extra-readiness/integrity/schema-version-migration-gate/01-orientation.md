# Orientation

## Scope

Read the persistence docs and check whether the agent can see the store's current
schema version and the latest supported version.

## What works

- `lat.md/persistence-formats.md#Migrations module` and `lat.md/persistence.md#Run store`
  document that `MIGRATIONS` is an ordered, forward-only table whose array index
  is the schema version recorded in `PRAGMA user_version`, and that write-side
  `openRunStore` applies missing versions while read-only handles assert the
  current schema.
- `lat.md/persistence-formats.md#Snapshot storage module` documents
  `readSchemaVersion` gating the legacy full scan before v5 added watermarks.
- The stored contract is exposed programmatically on the store facade:
  `src/farmbench/persistence/run-store.ts#RunStore.readSchemaVersion` and
  `RunStore.expectedSchemaVersion` (lines 262 and 264), implemented at lines
  883-890 (`expectedSchemaVersion` returns `MIGRATIONS.at(-1)?.version`).

## What is broken or missing

1. **Docs state the wrong latest version (F-01).** `lat.md/persistence-formats.md:65`
   says "The list currently runs from v1 (base tables) to v10", and
   `lat.md/persistence.md:17` enumerates only v5/v8/v10. The shipped
   `src/farmbench/persistence/migrations.ts#MIGRATIONS` has 11 entries; v11
   (line 206) adds `transcript_entry.deltas_json`. An agent reading only the docs
   would think the supported ceiling is v10 while runtime reports 11.
2. **The AI agent tool surface cannot see the schema version (F-03).**
   `readSchemaVersion`/`expectedSchemaVersion` are surfaced only on the operator
   dashboard integrity view (`src/_elysia/app/src/routes/runs.ts:929-930`) and
   the store API. No tool in the agent `TOOL_REGISTRY` exposes them
   (`rg schemaVersion src/farmbench/tools` returns only the unrelated
   `TOOL_SCHEMA_VERSION` descriptor field). The farming agent therefore cannot
   orient on, or observe a rejection of, the store schema version through its
   public tools.

## Fix

- Update both `lat.md` pages to list v11 (`transcript_entry.deltas_json`), or
  phrase the ceiling as "the last entry of `MIGRATIONS`".
- Add a read-only tool (e.g. `get_store_integrity`) that returns
  `{ schemaVersion, latestSchemaVersion }` from the same store facts used by
  `runs.ts:929-930`.

## Evidence

- `source-verified`: `src/farmbench/persistence/migrations.ts#MIGRATIONS`,
  `src/farmbench/persistence/run-store.ts#RunStore`,
  `src/_elysia/app/src/routes/runs.ts`.
- `runtime-probed`: Probe C reports `schemaVersion: 11`,
  `expectedSchemaVersion: 11` for a `--seed 1` store (see
  [verification.md](verification.md)).

