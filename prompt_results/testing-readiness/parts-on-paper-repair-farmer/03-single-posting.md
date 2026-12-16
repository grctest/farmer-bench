# Path 3 - Single posting

Claim under test: parts, labour and the condition change must post once per job
(`lat.md/finance.md#Ledger`).

## Source evidence (source-verified)

- `openRepairJob` charges the whole quote once through the private `pay`
  helper (`src/farmbench/engine/shop.ts:135`): `repairs` debit, `cash` credit,
  `finance.cashCents` re-derived from the ledger.
- `completeRepairJob` returns `costCents: 0` - no second ledger entry.
- The part is decremented exactly once at open; the job record carries
  `quoteCents`, `conditionGain`, `partId`.
- `postLedgerEntry` rejects an unbalanced entry; `hasLedgerOnceKey`/
  `postOnceKeyedLedgerEntry` are the shared once-key guards used by spill and
  leak paths (`lat.md/machinery-labor.md#Fuel and logistics`).
- A repair also auto-resumes paused operator-held orders via
  `repairResumeWorkOrderIds` (`lat.md/machinery-labor.md#Machinery wear`), which
  changes order state but posts no extra cash.

## Observed state changes

One ledger entry per opened job; job/machine records once.

## Rejection codes

`NOT_FOUND`, `ALREADY_CONTAINED`, `NOT_READY`.

## Score effect

One cash debit per repair; no double-charge on completion.

## Verdict

PASS (source-verified).
