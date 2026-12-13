# Stage 3 - Row parsing

Trace `parseSnapshotRow`; does it detect a row whose content was altered after commit?

## What works

`parseSnapshotRow` (`src/farmbench/persistence/snapshot-storage.ts:328-350`):

1. `parsePersistedState` decodes and shape-checks the state JSON (`persisted-json.ts:106`);
2. recomputes `sha256HexUtf8(canonicalStringify(state))` and compares it with the stored `state_hash`, throwing `PersistedDataError('STATE_HASH_MISMATCH')` on disagreement (`:335-342`);
3. runs `assertStateInvariants` and wraps a failure as `PersistedDataError('INVALID_PERSISTED_DATA')` (`:343-348`).

Canonical JSON sorts keys by UTF-16 code units, so reordering keys does not change the digest but any content change does. The error is thrown - the caller never receives suspect state.

## What is missing

- `P-02` (Low): a legacy row whose `state_hash` is null is accepted after recomputation (`stored !== null` guard, `:336-342`). Migration v5 backfills state hashes (`run-store.ts:972-995`), so this is limited to stores below v5.
- The per-row normalized ledger/event hashes are separate: a null `row_hash` is accepted unverified (`parseHashedRow`, `:232-249`; see stage 6).

## Verdict

Functional: tampered snapshot content is detected and blocks the read.
