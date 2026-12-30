# Record-completion guard

## Scope

Confirm the `ecosystemSettlementMarker` completion marker (typed fields plus note) blocks a second payment.

## Implementation traced

`src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled`:

```ts
return (
  (record.settledYearIndex !== undefined && record.settledDay !== undefined) ||
  (record.note ?? '') === 'credits settled'
);
```

`src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementMarker` returns the record with:

- `note: 'credits settled'`,
- `settledYearIndex: clock.yearIndex`,
- `settledDay: clock.day`.

`src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey` returns `ecosystem:${record.id}:${fieldId}:${year}` and is passed to `postLedgerEntry`, so the ledger itself rejects a duplicate once key.

Guard placement:

- Explicit tool: `ecosystemCreditsSettled(record)` check before program lookup and payment, then `hasLedgerOnceKey(ledger, onceKey)` before posting; marker is written in the returned state with the posting.
- `financial-lifecycle.ts#advanceFinancialLifecycles`: checks `ecosystemCreditsSettled(record)` before payment; if settled, still transitions the record to `expired` without paying.
- `expireEcosystemRecordsForState`: checks `ecosystemCreditsSettled(record)` and `hasLedgerOnceKey` before posting; writes the marker with the posting.
- `verifyEcosystemCreditsFromState`: refuses re-verification with `FIELD_YEAR_SETTLED` when the once key is already on the ledger.

No early-return sits between the posting and the marker write in either path: the marker is part of the same state construction as the ledger and cash update, and the once key is what actually prevents a re-post if a state write were ever lost.

## Probe result

| Attempt | Observation |
|---|---|
| Explicit settle, then forced expiry through both Night passes | One settlement posting; cash unchanged on the Night passes; record marker kept (`note: 'credits settled'`, `settledYearIndex: 0`, `settledDay: 2`); status `expired`. |
| Auto-settlement first, then explicit tool | Auto path wrote the marker and notice; explicit tool returned `NOT_VERIFIED` (record no longer verified). One posting only. |
| Duplicate explicit tool | `ALREADY_SETTLED`; no posting. |
| Duplicate Night pass | `advanceFinancialLifecycles` added 0; ledger balanced. |

## Residual issues

- **Once-key scope:** the doc comment above `ecosystemSettlementOnceKey` says it makes “a field-year's credit payment at-most-once, even when two records claim the same field-year”. The implementation includes `record.id` in the key, so two records would have two different once keys. Public enrollment guards (`ecosystemEnrollmentGuards` / `ecosystemStackingConflict`) normally prevent duplicate active records per field-year, so this is defense-in-depth, not a live double-credit path through the public tools.
- **Scoring fallback:** `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents` uses `(record.note ?? '') === 'credits settled'` instead of `ecosystemCreditsSettled`. The canonical `ecosystemCreditsNavCents` path runs first and does use the shared helper, so this only affects a program-less fallback.
- **Typed-only marker:** a record with `settledYearIndex`/`settledDay` but no note is treated as settled by every settlement guard and by `ecosystemNavCents`; only the above scoring fallback would misread it. All current writers set both forms.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **the completion marker and once key block a second payment; minor documentation/fallback issues noted**
