# Stage 9 — Prepared statement cache

## Documented contract

`lat.md/persistence-formats.md#Prepared statement cache` says `StatementCache` caches SQL text → prepared statement for one `Database`; `statementsFor` scopes a cache to a `Database` via a `WeakMap`; `closeStatementCache` finalizes statements before the connection closes; a cache is never shared across databases; `close()` swallows individual finalize errors but still clears the map.

## What works

- `src/farmbench/persistence/statement-cache.ts#StatementCache` prepares on first use, `close()` finalizes each statement in a try/catch and clears; `statementsFor` uses a `WeakMap<Database, StatementCache>`; `closeStatementCache` closes and deletes the entry.
- `openRunStore`'s error path calls `closeStatementCache(db)` before `db.close()`.
- Hot paths (snapshot writes, ledger/event inserts, transcript appends, day logs) use the cache.

## Broken or missing

- No defect found. No statement handle can be shared across stores because the cache is keyed by the `Database` object identity.

## Fix

- None required.
