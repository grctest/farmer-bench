# Path 3 - Single posting

Claim under test: parts, labour and the condition change must post once per job
(`lat.md/finance.md#Ledger`).

## Source evidence (source-verified)

- `openRepairJob` charges the whole quote once through the private `pay` helper
  (`src/farmbench/engine/shop.ts:157-176`): `repairs` debit, `cash` credit, and
  `finance.cashCents` re-derived from the ledger with `accountBalanceCents`.
- `completeRepairJob` returns `costCents: 0` and writes no ledger entry
  (`shop.ts:458-465`).
- The part is decremented exactly once at open; the job record carries
  `quoteCents`, `conditionGain`, `partId`.
- `repairMachine` only writes machine state; a service job also resets
  `lastServiceEngineHours`, `odometerKm` and `maintenanceScheduled`.
- `postLedgerEntry` rejects an unbalanced entry, and the shared once-key guards
  (`hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`) exist for other paths; the
  shop's single open-time call needs no key because a job id is opened once.

## Observed state changes

One ledger entry per opened job; the machine and job records update once.

## Rejection codes

`NOT_FOUND`, `ALREADY_CONTAINED`, `NOT_READY`.

## Score effect

One cash debit per repair; completion cannot double-charge.

## Verdict

PASS (source-verified).
