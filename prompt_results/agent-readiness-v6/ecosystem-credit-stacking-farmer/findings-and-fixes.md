# Findings and fixes - ecosystem-credit-stacking-farmer

All findings are **source-verified** against current source (no runtime probe
authorized).

## Summary

Critical 0 - High 0 - Medium 2 - Low 2

| ID | Rank | Title |
|---|---|---|
| EC-01 | Medium | Annual enrollment skips the duplicate/stacking guards the season path enforces |
| EC-02 | Medium | Practice evidence is not year-bound |
| EC-03 | Low | Stacking conflict keys on start year only, so overlapping multi-year records can double-claim a field-year |
| EC-04 | Low | Cancelling a non-verified enrollment returns OK but cancels nothing |

## EC-01 (Medium): annual enrollment skips the duplicate/stacking guards the season path enforces

- **Evidence:** source-verified. `enroll_ecosystem_market`
  (`src/farmbench/tools/registry/advanced-systems.ts:1920`) checks field/practice
  eligibility only; it never calls `ecosystemEnrollmentDuplicate`,
  `ecosystemStackingConflict` or a record-id uniqueness check before posting the
  registry fee. `enroll_ecosystem_market_season`
  (`src/farmbench/tools/registry/programs.ts:1560-1600`) checks record-id
  uniqueness, `ALREADY_ENROLLED` and `PROGRAM_CONFLICT` before charging.
- **Where:** `advanced-systems.ts` `enroll_ecosystem_market` invoke.
- **Why:** an agent using the annual path can pay a registry fee for a duplicate or
  conflicting record and only be rejected at verification, with no refund; two
  public enrollment paths behave differently for the same state.
- **Fix:** move the shared guard (record-id uniqueness, `ecosystemEnrollmentDuplicate`,
  `ecosystemStackingConflict`) into `ecosystemEnrollmentRecord` or a shared
  `assertEcosystemEnrollmentAllowed(state, program, fieldId, practice, yearIndex)`
  called by both tools before the ledger posting.
- **Positive regression:** a second annual enrollment for the same program/field/year
  returns `ALREADY_ENROLLED` and posts no fee; a second program on the same field/year
  returns `PROGRAM_CONFLICT`.
- **Negative regression:** a new program on a different field, or the same program in
  the next year, still enrolls and posts exactly one fee.

## EC-02 (Medium): practice evidence is not year-bound

- **Evidence:** source-verified. `ecosystemEvidenceValid`
  (`src/farmbench/engine/ecosystem-markets.ts:201`) accepts operations-log rows matching
  `filedByAgent`, `action` and `targetId`, but never compares their `yearIndex`/`day`
  with the record or verification year; `evaluatePracticeEvidence`
  (`src/farmbench/engine/verification.ts:604`) filters on field and action only.
- **Where:** `ecosystem-markets.ts#ecosystemEvidenceValid`,
  `verification.ts#evaluatePracticeEvidence`.
- **Why:** a plant/fertilize action filed in year 0 can substantiate the annual
  verification of the same record in year 1+, so a practice need not be repeated in
  the year it is claimed.
- **Fix:** pass the claimed program-year into `ecosystemEvidenceValid` and require
  each matching log row's `yearIndex` to equal it (or fall inside the record's year
  window); publish the year on the evidence row result.
- **Positive regression:** a record verified for year 1 with only year-0 log actions
  is rejected with `stale_practice_evidence`.
- **Negative regression:** a year-1 log action verifies year 1 once, and the same row
  cannot verify year 2.

## EC-03 (Low): stacking conflict keys on start year only

- **Evidence:** source-verified. `ecosystemStackingConflict` compares
  `record.startedYearIndex === yearIndex` for active records
  (`ecosystem-markets.ts:288`). A record started in year 0 with a 5-year contract is
  not seen when a second program starts on the same field in year 1, so both can verify
  in year 1.
- **Where:** `ecosystem-markets.ts#ecosystemStackingConflict`.
- **Why:** in multi-year runs the same field-year could be paid by two programs. It
  cannot happen inside the fixed 365-day horizon because all records start in year 0.
- **Fix:** treat a record as occupying its field while `startedYearIndex <= yearIndex
  <= endsYearIndex` (status active), rather than only the start year.
- **Positive regression:** a year-1 enrollment on a field with an active 5-year year-0
  record is rejected `PROGRAM_CONFLICT`.
- **Negative regression:** the same field re-enrolls after the first record expires.

## EC-04 (Low): cancelling a non-verified enrollment returns OK but cancels nothing

- **Evidence:** source-verified. `cancelEcosystemEnrollmentRecord` keeps the record's
  status unless the clawback status is `cancelled`, and `ecosystemPermanenceClawback`
  returns status `verified` for a non-verified record; the tool then returns
  `OK` with `cancelled: false` (`programs.ts:1691-1780`).
- **Where:** `programs.ts` cancel handler; `ecosystem-markets.ts#cancelEcosystemEnrollmentRecord`.
- **Why:** an agent trying to release an enrolled (not yet verified) record sees OK but
  the record stays active and keeps occupying the field-year.
- **Fix:** for a non-verified record either cancel it (status `cancelled`, release the
  field-year) or return a specific `NOT_CANCELLABLE_AFTER_VERIFICATION` code instead
  of OK.
- **Positive regression:** cancelling an enrolled record sets status `cancelled` and
  frees the field-year for a new enrollment.
- **Negative regression:** cancelling a verified record still posts the clawback and
  marks it cancelled.

## Prior finding re-checked (resolved)

- **F101-01 resolved:** `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`
  (`src/farmbench/catalog/ecosystem-markets.ts`) now maps the three catalog practices
  to distinct action sets (`['plant']`, `['fertilize']`, `['plant','terminate']`), so
  one filed action cannot earn all three credits.
