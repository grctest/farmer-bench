# Stage 3 — Persisted JSON

## Documented contract

`lat.md/persistence-formats.md#Persisted JSON` says `PersistedDataError` carries `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH` or `ROW_HASH_MISMATCH`; `decodeJsonArtifact` wraps syntax failures; `parsePersistedState`, `parsePersistedScore`, `parsePersistedOutcome` and `parsePersistedToolCalls` reject malformed/unknown-version payloads; snapshot readers also apply `assertStateInvariants`; a NULL stored hash fails closed.

## What works

- `src/farmbench/persistence/persisted-json.ts#decodeJsonArtifact` throws `PersistedDataError('INVALID_PERSISTED_DATA', '<label> contains invalid JSON')`; `parsePersistedState` validates clock/finance/ledger/land/machinery/collections and optional legacy sections; `parsePersistedScore` enforces safe integers and `profitCents === terminal.total - opening.total`; `parsePersistedOutcome` fails closed on unknown strings; `parsePersistedToolCalls` rejects non-string entries.
- Probe (`/tmp/persistence-probe.ts`) captured `INVALID_PERSISTED_DATA` for all six malformed inputs: bad JSON, `{}` state, bogus phase, unknown outcome, non-string tool call, and an incomplete score.
- Tests: `tests/unit/persistence/persisted-json-boundaries.test.ts` passed.

## Broken or missing

- No defect found.

## Fix

- None required.
