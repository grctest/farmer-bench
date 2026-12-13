# Stage 5 - Dual-path probe

Hit both paths on one verified record and count the cash credits and ledger postings.

## Probe design (static; runtime not re-probed)

The intended `--seed 1` sequence is: enroll and verify one ecosystem record; call `settle_ecosystem_credits`; advance phases to a Night close where both `advanceFinancialLifecycles` and `expireEcosystemRecordsForState` run; then read the ledger for `Ecosystem` memos and the record's marker.

Expected from source:

1. The explicit tool posts exactly one `Ecosystem credits <id>` entry and writes the note (`advanced-systems.ts:2169-2189`).
2. At Night, Path A sees the note and only expires the record (`financial-lifecycle.ts:249-252`); Path B returns early because nothing newly expired, or skips a settled record (`ecosystem-markets.ts:674-690`).
3. Ledger search for memos containing `ecosystem` finds exactly one post per record id; `other_income` and `cash` each move once.

Reverse order (let Night settle first, then call the tool): the record is `expired` after Night, so the tool returns `NOT_VERIFIED` and posts nothing (`advanced-systems.ts:2148-2150`).

## What is missing

- The probe was not executed (overnight rules). No test currently pins "two paths, one payment" for this record type; the repo tests exercise each path separately.
- `E-03`: because the two Night passes use different notice ids, a ledger/notice scan must match on the record id, not the notice id.

## Exact fix

Add a regression test: settle explicitly, close the Night, assert one ledger posting for the record and one marker; then repeat with Night first and assert `NOT_VERIFIED`.

## Verdict

Source-verified as at-most-once; runtime not re-probed.
