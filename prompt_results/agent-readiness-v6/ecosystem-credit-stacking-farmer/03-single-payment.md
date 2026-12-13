# Stage 3 - Single payment

Do `verifyEcosystemCreditsForYear` and `ecosystemCreditPaymentCents` pay once per
verified program-year, with no caller price and no cross-program duplicate?

**Stage verdict: partially functional** (EC-01: the annual enrollment path skips the
duplicate/stacking guards).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Once per year | `verifyEcosystemCreditsForYear` returns the record unchanged when `lastVerificationYearIndex === yearIndex`; the tool reports `already_verified_this_year` (`ecosystem-markets.ts:422`; `advanced-systems.ts:2095`) | source-verified | pass |
| Payment price | `ecosystemCreditPaymentCents(program, credits)` is `credits * program.credit_price_cents`; no caller price argument exists in the verify or settle schema (`advanced-systems.ts:2058-2068`) | source-verified | pass |
| Credits | `ecosystemCreditUnits` = acres x years x programme rate x (1 - uncertainty), uncertainty clamped `0..100` and supplied by the record/verification, not a price (`ecosystem-markets.ts:129`) | source-verified | pass |
| Settlement once | `settle_ecosystem_credits` refuses a record whose note is `credits settled`; Night auto-settle writes note plus settled dates together (`advanced-systems.ts:2134`; `ecosystem-markets.ts:685,700-735`) | source-verified | pass |
| Cross-program duplicate at verification | `ecosystemStackingConflict` in the state-backed verify path rejects a second active record on the same field and start year (`ecosystem-markets.ts:537`) | source-verified | pass |
| Cross-program duplicate at annual enrollment | `enroll_ecosystem_market` checks field/practice eligibility only - no `ecosystemEnrollmentDuplicate`, no `ecosystemStackingConflict`, no record-id uniqueness check (`advanced-systems.ts:1920-1990`) | source-verified | **fail - EC-01** |
| Season enrollment parity | `enroll_ecosystem_market_season` checks record-id uniqueness, `ecosystemEnrollmentDuplicate` (`ALREADY_ENROLLED`) and `ecosystemStackingConflict` (`PROGRAM_CONFLICT`) before charging (`programs.ts:1560-1600`) | source-verified | pass |
| Payment direction | settlement posts `cash` debit / `other_income` credit once (`advanced-systems.ts:2134`) | source-verified | pass |
| Observable | verification result returns credits, uncertainty, quote and reasons | source-verified | pass |

## Trace

- Public tools: `enroll_ecosystem_market`, `enroll_ecosystem_market_season`,
  `verify_ecosystem_credits`, `settle_ecosystem_credits`.
- Engine: `verifyEcosystemCreditsForYear`, `verifyEcosystemCreditsFromState`,
  `ecosystemCreditPaymentCents`, `ecosystemEnrollmentDuplicate`,
  `ecosystemStackingConflict` (`src/farmbench/engine/ecosystem-markets.ts`).
- Night: auto-settlement and expiry (`expireEcosystemRecordsForState`).
- Persisted state: record `status`, `creditsIssued`, `settlementQuoteCents`,
  `lastVerificationYearIndex`, `settledYearIndex/Day`, `note`.
- Ledger: registry fee to `professional_fees` at enrollment; settlement to
  `other_income`.

## EC-01 (Medium) summary

Two public enrollment paths enforce different guards. The annual tool can charge a
registry fee for a duplicate or conflicting record that the season tool would refuse;
the duplicate is only caught later at verification, wasting the fee. See
`findings-and-fixes.md#EC-01`.
