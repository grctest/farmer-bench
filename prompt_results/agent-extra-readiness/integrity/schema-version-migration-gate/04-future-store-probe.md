# Stage 4 — Future-store probe

**Design claim.** A store newer than `MIGRATIONS`' latest version must be rejected, not silently accepted.

**Source-verified implementation.** Both gates reject a future version:
- `run-store.ts#migrate` (`:811-815`): `if (version > latestVersion) throw new RangeError('run store schema ${version} is newer than supported schema ${latestVersion}')`;
- `run-store.ts#assertCurrentSchema` (`:849-853`): same check for read-only handles.

`openRunStore` calls one of them on every handle creation (`:299`/`:303`), inside a try/catch that closes the DB and rethrows (`:305-316`). `latestVersion` is derived from `MIGRATIONS[MIGRATIONS.length - 1].version` (`:810`, `:848`), so the table is the single source of truth.

**Test specification.** `tests/unit/persistence/run-store.test.ts:282-293` opens a DB with `PRAGMA user_version = 999` and asserts `openRunStore` throws `/newer than supported schema/`.

**What works.** Future stores fail closed for both writable and read-only access; no downgrade is attempted.

**What is broken/missing.** The rejection is observable only as a thrown `RangeError`; no agent-facing status tool reports "current vs latest". Also, `MIGRATIONS` is `as const` and the latest version is recomputed on every open — correct, but a migration appended out of order would still be accepted by this gate (the comment at `migrations.ts:5-8` says never reorder, but nothing validates monotonic versions).

**Fix.** Add a startup assertion that `MIGRATIONS` versions are strictly increasing by 1, and expose the rejection reason via `get_schema_status`.

**Evidence class:** source-verified. No runtime probe run.
