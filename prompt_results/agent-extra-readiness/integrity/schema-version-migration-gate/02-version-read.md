# Version read

## Scope

Trace `readSchemaVersion`; does it return the authoritative `PRAGMA user_version`
on every path?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` (line 23)
  executes `PRAGMA user_version` through the per-database statement cache and
  returns `row.user_version`. It reads the database's own header, so it is
  authoritative rather than a cached or shadowed value.
- Live callers:
  - `persistLedgerAndEvents` (`snapshot-storage.ts:166` `>= 5`,
    `:180` `>= 10`) gates the watermark and row-hash SQL shapes.
  - `migrate` (`run-store.ts:901`), `assertSupportedSchemaVersion`
    (`run-store.ts:940`) and `assertCurrentSchema` (`run-store.ts:951`).
  - `RunStore.readSchemaVersion` (`run-store.ts:883`) exposed to callers.
- `expectedSchemaVersion` (`run-store.ts:887`) derives the latest supported
  version from `MIGRATIONS.at(-1)?.version`, matching the `MIGRATIONS`
  single-source-of-truth requirement. `assertSupportedSchemaVersion` and
  `assertCurrentSchema` likewise read the last migration entry.
- `assertCurrentSchema` requires exact equality (`version < latest` throws
  "must be migrated ... before read-only access"; `version > latest` throws
  "newer than supported schema").

## What is broken or missing

- No defect in `readSchemaVersion` itself.
- Note (design, not a bug): because `readSchemaVersion` opens a fresh
  `PRAGMA user_version` read on every call, it is safe after migration, but no
  snapshot read/commit helper calls it as a guard — see
  [06-snapshot-read.md](06-snapshot-read.md) and F-04.

## Evidence

- `source-verified`: `snapshot-storage.ts:23-27`, `run-store.ts:883-890`,
  `run-store.ts:899-958`.
- `runtime-probed`: Probe A returns `readSchemaVersion=11` /
  `expectedSchemaVersion=11` after a v4 store opens; Probe A's future/read-only
  paths surface the version in the error message.

