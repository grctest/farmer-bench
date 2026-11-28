# Stage 2 — Version read

Does `readSchemaVersion` return the authoritative `PRAGMA user_version` on every path?

**What works (`source-verified`).** `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` (`:23-27`) reads `PRAGMA user_version` through the shared statement cache. It has exactly four live callers: `run-store.ts:809` (`migrate`), `:847` (`assertCurrentSchema`), `snapshot-storage.ts:149` (`hasWatermarks`) and `:163` (`hasRowHashes`).

**What is broken/missing (`source-verified`).** Every snapshot read path other than `migrate`/`assertCurrentSchema` is version-blind; no agent-facing tool exposes the value. See F3/F5.

**Fix.** Add `assertCurrentSchema(db)` at low-level parser entry points (skippable during migration) and expose `{storeVersion, latestSupported, stateSchemaVersion}` via a read-only tool. See F3/F5 in `findings-and-fixes.md`.
