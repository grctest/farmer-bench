# Stage 4 — Future-store probe

## Question

Opening a store newer than `MIGRATIONS`' latest version — is it rejected rather than silently accepted, on both writable and read-only paths?

## Intended contract (docs)

`lat.md/persistence-formats.md#Migrations module` (line 39): migrations are "one forward-only table, separate from store reads and writes." The section-4 lens asks whether `MIGRATIONS`' latest version is the single source of truth for "supported." `tests/unit/persistence/run-store.test.ts:282-293` sets `PRAGMA user_version = 999` and expects a throw matching `/newer than supported schema/`.

## What works

- **Both writable and read-only opens reject a future version with a clear error.** `probe-store-gate.ts` set `PRAGMA user_version = 999` and observed `writableError: "run store schema 999 is newer than supported schema 9"` and `readonlyError: "run store schema 999 is newer than supported schema 9"`.
- **The rejection is at the authoritative boundary.** `migrate` (`run-store.ts:802-806`) and `assertCurrentSchema` (`:840-844`) both compare `readSchemaVersion(db)` to `MIGRATIONS[MIGRATIONS.length-1].version` and throw a `RangeError` before any migration or read is attempted. `bun test` confirmed the test at `run-store.test.ts:282-293` passes (21 pass / 0 fail).
- **The latest version is computed from the table, not a stale constant.** Both gates use the `MIGRATIONS` tail (`run-store.ts:801,839`), so adding a version to the table automatically moves the support boundary.

## What is broken or missing for an AI agent

- **Rejection is not durable across the session.** Once a store has been opened at a supported version, a later change of `user_version` to a future value is not re-checked: `probe-read-bypass.ts` showed `readRun` and `commitPhase` both succeeding after writing `999` through `store.db`. So "a future store is rejected" is true only at open, not "before any snapshot read or commit" as the lens requires (see stages 2 and 7).
- **The public version constant gives the wrong boundary.** `SCHEMA_VERSION = 1` (`version.ts:8`) is re-exported on the ops surface (`public/ops-config.ts:9`) but the actual boundary is 9. An agent consulting the public constant would believe versions 2..9 are "future" and unsupported. Probe: `publicSchemasVersion: 1`, `migrationLatest: 9`, `singleSourceOfTruthMatchesPublicConstant: false`.
- **No typed error code.** The rejection is an untyped `RangeError` string; an agent cannot branch on a stable code (contrast `PersistedDataError.code` used elsewhere, `persisted-json.ts:15-26`).

## Fix

1. Introduce a typed `UnsupportedSchemaError` carrying `{ observed, latest }` and throw it from both `migrate` and `assertCurrentSchema`; re-check it per operation (stage 2 fix).
2. Derive `SCHEMA_VERSION` from `MIGRATIONS` (or rename the FarmState constant) so the public boundary is 9, and re-export `latestSupportedSchemaVersion()` from `public/persistence.ts`.
3. Add a regression test that a future version written *after* open also blocks the next `readRun` and `commitPhase`.

## Evidence citations

`src/farmbench/persistence/run-store.ts#migrate:799-834`, `#assertCurrentSchema:837-850`, `MIGRATIONS` import `:17`; `src/farmbench/persistence/migrations.ts#MIGRATIONS:12-192`; `src/farmbench/version.ts#SCHEMA_VERSION:8`; `src/farmbench/public/ops-config.ts:9`; `tests/unit/persistence/run-store.test.ts:282-293`; `--seed 1` probe fields `writableError`, `readonlyError`, `publicSchemasVersion`, `migrationLatest`, `versionAfterFutureWrite`, `readWhileFuture`, `commitWhileFuture`.
