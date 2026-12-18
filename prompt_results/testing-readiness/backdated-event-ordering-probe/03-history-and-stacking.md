# History and stacking

## What the design promises

- `lat.md/provenance-integrity.md#Canonical hashing`: canonical history is
  deterministic and byte-stable; earlier rows are not reordered or rewritten.
- `lat.md/finance-night.md#Insurance and payroll`: indemnities settle at year end from
  persisted policy and measured shortfall.
- The prompt (§3.4-3.5): earlier snapshots, notices and ledger lines stay
  byte-identical after a late filing, and the same loss cannot collect both full
  insurance and full disaster aid.

## What the code does (source-verified)

- **No snapshot/ledger rewrite.** `recordAidFiling` returns a new state object and
  never mutates the input (`src/farmbench/engine/disaster-aid.ts`, 91-130). The claim
  appends one balanced `receivables`/`gov_payments` posting through `postLedgerEntry`
  (`src/farmbench/tools/registry/disaster-aid.ts`, 257-273), one scheduled
  `grant_payment`, and writes `programsState.applications`/`funds`
  (281-307). `postLedgerEntry` allocates a monotonic `POST-` sequence, so earlier
  postings are not renumbered. Persisted snapshots are immutable rows
  (`lat.md/persistence.md#Run store`).
- **One authority for the current filing.** `assertAidFilings`
  (`src/farmbench/engine/state/invariants-extra.ts`, 828-871, called from
  `src/farmbench/engine/state/invariants.ts`, 176) bounds the array at 24, rejects a
  duplicate `event:year`, an unknown document, a future `yearIndex` and malformed
  days/acres. It does not compare `filedDay` with `lossDay`; a row with `filedDay <
  lossDay` would make `claimNoticeMet` throw at claim time (caught as
  `VALIDATION_ERROR`).
- **Stacking, both directions.** `disasterRecoveryPaidCents` (222-234) adds posted aid
  (`programsState.funds[disaster_recovery:...]`) and settled insurance whose
  `claimLossDay` falls in the same event window (186-212). The aid claim consults it
  (491-504), and `insuranceSettlementNight` now computes the same remaining room and
  pays `min(indemnity, room)` (`src/farmbench/engine/finance/insurance-night.ts`,
  141-181 and 389-395). If aid settles after insurance, the aid claim is reduced; if
  insurance settles after aid, the indemnity is reduced. The prior one-directional gap
  is resolved.
- **Payment lag.** `evaluateDisasterAid` returns
  `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)` (542). The claim
  tool turns that into `dueYearIndex`/`dueDay` (274-276), but because the value is
  already capped the scheduled payment cannot roll into the next year (F4).

## Runtime probe

- `canonicalHash(priorState)` is unchanged after `recordAidFiling`; the new state has
  a different hash.
- `disasterRecoveryPaidCents` with 50,000 cents of posted aid and one 100,000-cent
  settled policy for the same event returns 150,000; a policy settled in another year
  is ignored. The 60-acre cap is 720,000 cents.
- A day-350 claim (loss 340, filed 345) returns `dueDay` 365 instead of 395.

## Verdict

PASS for history integrity and for both stacking directions. The lag truncation is
F4.
