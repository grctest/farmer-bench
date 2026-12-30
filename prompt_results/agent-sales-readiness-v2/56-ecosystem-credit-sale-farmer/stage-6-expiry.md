# Stage 6 — Expiry

## Scope

Are stale ecosystem records actually retired with economic effect through
`expireEcosystemRecords` / `expireEcosystemRecordsForState`?

## What works (mechanism)

- `ecosystemRecordExpired` marks a record expired when
  `yearIndex > endsYearIndex` or (`yearIndex === endsYearIndex && day >= endsDay`)
  (`ecosystem-markets.ts:945`).
- `expireEcosystemRecords` transitions `enrolled`/`pending`/`verified` records
  to `expired`.
- `expireEcosystemRecordsForState` (`:973`) adds the economic effect: a newly
  expired `verified` record that is unsettled gets an `Auto-settle ecosystem
  credits` ledger entry (cash debit / other_income credit), a settlement
  marker, and an `ECOSYSTEM_CREDITS_SETTLED` notice; otherwise an
  `ECOSYSTEM_RECORD_EXPIRED` notice.
- The night path is live: `sweepComplianceFilings` (`compliance.ts:346`)
  → `settlementSweepsNight` (`finance/lending-night.ts:167`), and the finance
  lifecycle independently runs `advanceFinancialLifecycles`
  (`financial-lifecycle.ts:246-326`).

## The blocker: expiry cannot occur inside a 365-day season

`ecosystemEnrollmentRecord` (`ecosystem-markets.ts:210-238`) sets:

- `contractYears = ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (1) for the season
  tool, and
- `endsYearIndex = input.yearIndex + contractYears` (via `addYears`).

An enrollment on day 1 of year 0 therefore ends at **year 1, day 1**. The
official season horizon is `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR` (365) in
`src/farmbench/season/manager.ts:9` — the last simulated day is year 0 day 365,
so `expireEcosystemRecordsForState` never sees `yearIndex === 1`.

### Probe evidence (seed 1)

- After forcing the clock to the last season tick (`clockAtTick(1459)`) and
  running the real `endPhase` night systems (`AFTER_SEASON_LAST_TICK`):
  clock became `{yearIndex: 1, day: 1, phase: 'morning'}` (after rollover), but
  `ECO-0-1-3` is still `status: 'verified'`, `navEcosystem = 3150`, and no
  `Auto-settle` ledger posting exists.
- Only after forcing the clock into year 1 and running one more night tick
  (`AFTER_YEAR1_DAY1_TICK`) did the record become
  `status: 'expired'`, `note: 'credits settled'`, `settledYearIndex: 1`,
  `settledDay: 2`, and the ledger gained
  `Auto-settle ecosystem credits ECO-0-1-3` for 3,150c.

So in a normal 365-day season the "one-season contract so settlement is
reachable in a season" promise is only true for the **manual**
`settle_ecosystem_credits` call. The automatic expiry/settlement path is a
multi-year-only mechanic in practice.

## Additional observations

- Expiry does not remove records; it relabels them `expired` and keeps the
  audit trail. NAV (`ecosystemNavCents`) already zeroes out for expired records.
- The `ecosystem_contract_end` alert (`observe-alerts.ts:1257`) is a
  named-deadline alert at `endsYearIndex/endsDay`, which for a year-0
  enrollment lies beyond the 60-day named-deadline horizon, so it also never
  fires in a one-season run.

## Evidence

- `lat.md/marketing-channels.md#Ecosystem markets` — "catalog contract term can be shortened to ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS (one year) so settlement is reachable in a season."
- `src/farmbench/engine/ecosystem-markets.ts:945` (`expireEcosystemRecords`), `:973` (`expireEcosystemRecordsForState`), `:210` (`ecosystemEnrollmentRecord`), `:104` (`ecosystemShortTermProgram`)
- `src/farmbench/season/manager.ts:9` (`SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR`)
- `src/farmbench/season/attempt.ts:490` (`targetAbsoluteDay = startAbsoluteDay + days`)
- `runtime-probed`: `VERIFY_AUTO_TARGET`, `AFTER_SEASON_LAST_TICK`, `AFTER_YEAR1_DAY1_TICK`, `AFTER_EXTRA_NIGHT`

## How to fix

- For the short-term option, end the contract at the end of the current crop
  year (e.g. `endsYearIndex: yearIndex, endsDay: 365`) instead of adding a
  whole crop year; or add an explicit end-of-season rollover settlement in
  `financialLifecyclesNight` that treats `endsYearIndex === clock.yearIndex + 1`
  as due at the final season tick.
- Add a regression test asserting an in-season one-year enrollment auto-settles
  within the 365-day horizon.
