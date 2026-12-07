# Stage 8 - Evidence and settlement

Does a fixed-seed year plus `tests/unit/persistence/run-store.test.ts` show migration-before-read enforced, or can a row slip through?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | open gate |
| Reachable | Yes | source-verified | store API |
| Executed | Yes in tests | committed-artifact | `run-store.test.ts:30,114,282,295` |
| Effective | Mostly | source-verified | row parser lacks version check |
| Settled/durable | Yes | source-verified | transactional migrations |

## Stage trace

- Tests: `migrates an unversioned store and backfills normalized snapshot rows` (`run-store.test.ts:30`), per-version migration loop (`114`), `rejects databases created by a newer schema version` (`282`), `does not migrate older stores during read-only access` (`295`).
- Integration: `tests/unit/persistence/integrity.test.ts` opens readonly stores (e.g. line 270).
- Settlement: `PRAGMA journal_mode = WAL`, `synchronous = FULL` (`run-store.ts:308-309`).
- Source symbol: `src/farmbench/persistence/run-store.ts#openRunStore`.
- Evidence class: source-verified + committed-artifact.

## Assessment

The core guarantee - unsupported versions rejected, forward-only migration before any read or commit - holds for the public store, with committed tests covering legacy, per-version, future, and read-only cases. The residual gap is the version-unaware row parser (FB11-M1). Verdict: Partially functional. Runtime not re-probed.
