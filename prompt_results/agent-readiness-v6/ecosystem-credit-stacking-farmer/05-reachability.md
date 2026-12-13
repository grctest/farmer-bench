# Stage 5 - Reachability

Does the public surface expose enrollment and verification with enabling tools and
deadlines, and does a second season re-enroll without carrying payment forward?

**Stage verdict: fully functional with minor gaps** (EC-04).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - annual | `enroll_ecosystem_market` (`advanced-systems.ts:1920`), `verify_ecosystem_credits` (`:2052`), `settle_ecosystem_credits` (`:2134`) | source-verified | pass |
| Exposed - season | `enroll_ecosystem_market_season` (`programs.ts:1511`), `cancel_ecosystem_enrollment` (`:1691`) | source-verified | pass |
| Exposed - reads | `get_ecosystem_markets` publishes records, NAV and pending clawback (`advanced-systems.ts:303-307`) | source-verified | pass |
| Reachable - field/practice | a field and eligible practice are required; `FIELD_REQUIRED`/`FIELD_PRACTICE_INELIGIBLE` name the reason (`ecosystemFieldPracticeEligible`) | source-verified | pass |
| Reachable - cash | registry fee checked (`INSUFFICIENT_FUNDS` with `borrow_operating_line`) | source-verified | pass |
| Reachable - deadline | records carry `endsYearIndex`/`endsDay` and expire at term end; expiry auto-settles verified credits | source-verified | pass |
| Second season | the duplicate guard keys on `startedYearIndex`, so a new year can re-enroll; payment is per record and settled records are marked, so no payment carries forward (`ecosystemEnrollmentDuplicate`, `ecosystemCreditsSettled`) | source-verified | pass |
| Cancel semantics | `cancel_ecosystem_enrollment` on a non-verified record returns `OK` with `cancelled: false` and leaves the record active (`cancelEcosystemEnrollmentRecord`) | source-verified | **EC-04** |
| Observable / recoverable | rejection codes name the record/program/field and reasons; `get_ecosystem_markets` shows status | source-verified | pass |
| Invariants | `assertAdvancedSystemsState` bounds records and ids | source-verified | pass |

## Trace

- Public tools: the five above plus `get_ecosystem_markets`.
- Registration: `advancedSystemsToolEntries` (`advanced-systems.ts`),
  `programsToolEntries` (`programs.ts`).
- Engine: `ecosystemEnrollmentRecord`, `ecosystemEnrollmentRecordForSeason`,
  `ecosystemEnrollmentDuplicate`, `ecosystemStackingConflict`,
  `expireEcosystemRecordsForState` (`src/farmbench/engine/ecosystem-markets.ts`).
- Persisted state: `ecosystemMarkets.records[]`.
- Ledger/NAV: registry fee expense; settlement income; NAV bucket; clawback fines.

## Notes

- The annual and season enrollment tools are separate names in separate registry
  files, so there is no shadow registration, but their guards differ (EC-01).
- No deadline alert for an expiring ecosystem record was traced in this pass; the
  expiry is enforced at Night.
