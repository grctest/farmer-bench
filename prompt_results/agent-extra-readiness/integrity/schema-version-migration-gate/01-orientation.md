# Stage 1 — Orientation

`lat.md/persistence-formats.md#Migrations module` says `MIGRATIONS` is the ordered forward-only table (v1→v10) and `lat.md/invariants.md#Invariant hub` assembles state invariants.

**What works (`source-verified`).** `src/farmbench/persistence/migrations.ts#MIGRATIONS` (`:12-205`) is a single ordered list; the array index *is* the `PRAGMA user_version`. `src/farmbench/persistence/run-store.ts#openRunStore` gates on open (`:299-304`: `migrate(db)` for writers, `assertCurrentSchema(db)` for read-only handles).

**What is broken/missing (`source-verified`).** The prompt conflates two version spaces: the SQLite store version (`PRAGMA user_version`, latest 10 via `readSchemaVersion` at `snapshot-storage.ts:23-27`) and the `FarmState` envelope version (`state.schemaVersion === 1`, `invariants.ts:107`, `types.ts:389`). The assembled-state invariant gate cannot reject a legacy/future *store*. See F1.

**Fix.** Correct the docs to distinguish the two version spaces; for defense-in-depth carry `storeSchemaVersion` on `FarmRun` and assert it at settlement. See F1 in `findings-and-fixes.md`.
