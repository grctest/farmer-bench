# Stage 6 - Expiry: are stale records removed with economic effect?

## Intended

`expireEcosystemRecords` should retire records at contract end, with settlement or loss.

## Source

- `ecosystemRecordExpired` (`ecosystem-markets.ts:624-636`) compares `endsYearIndex`/`endsDay` to the clock.
- `expireEcosystemRecords` (`:639-659`) flips enrolled/pending/verified records to `expired`.
- `expireEcosystemRecordsForState` (`:667-759`) is the Night hook: it expires and, for newly expired verified records, pays `settlementQuoteCents` to `cash`/`other_income`, stamps `note` + `settledYearIndex/Day`, and emits `ECOSYSTEM_CREDITS_SETTLED`; otherwise it emits `ECOSYSTEM_RECORD_EXPIRED`.
- `advanceFinancialLifecycles` (`financial-lifecycle.ts:246-300`) performs the same expiry/settlement in the finance Night sweep.

## Assessment

Works: expiry has a real economic effect (final payment) or a real status change with a notice. The two sweeps overlap (see Stage 4) but dedupe. No finding beyond F6.

Runtime: not re-probed.
