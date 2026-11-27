# Stage 1 — Orientation

**Design claim.** `lat.md/persistence-formats.md#Migrations module`: one forward-only table (v1..v10), latest version is the single source of truth; `lat.md/invariants.md#Invariant hub`: assembled state has a `schemaVersion` invariant gate.

**Source-verified inventory.**
- `src/farmbench/persistence/migrations.ts#MIGRATIONS` (`:12-205`) is an ordered 10-entry array: v1 base tables, v2 `run_score`, v3 empty placeholder (heuristic backfill), v4 `transcript_entry`, v5 `state_hash` + watermarks, v6 `provider_turn`, v7 clock columns + index, v8 `run_opening`, v9 `grid_snapshot`, v10 per-row hashes + dedup indexes. Latest = 10. Doc `lat.md/persistence-formats.md:63` matches the source.
- `src/farmbench/engine/state/types.ts:389` declares `FarmState.schemaVersion: 1` — a **different** version from `PRAGMA user_version` (10).
- `src/farmbench/engine/state/invariants.ts:105-106` enforces `state.schemaVersion === 1` with `TypeError('state schemaVersion must be 1')`.
- `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` (`:23-27`) reads `PRAGMA user_version`.

**What works.** Both version numbers are explicit and documented; no ambiguity inside either module.

**What is broken/missing.** The prompt asks whether the assembled state's `schemaVersion` invariant gate rejects a legacy/future store. It does not — those are orthogonal version spaces. The persona also has no tool that surfaces either version, so it cannot see "current schema version and latest supported version" before acting.

**Fix.** Rename the doc reference to make the two version spaces explicit, and add `get_schema_status` returning `{storeVersion: readSchemaVersion(db), latestSupported: MIGRATIONS.at(-1)!.version, stateSchemaVersion: state.schemaVersion}`.

**Evidence class:** source-verified. No runtime probe run.
