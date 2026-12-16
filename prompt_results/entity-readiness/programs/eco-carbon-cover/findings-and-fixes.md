# Findings and fixes: `eco-carbon-cover`

Evidence: source-verified. No runtime probe was run.

## F-01 (Critical) Caller-supplied duplicate record id crashes the next invariant sweep

- Where: `src/farmbench/tools/registry/advanced-systems.ts:2036-2039` (`recordId` from args); `src/farmbench/engine/state/invariants-advanced-systems.ts:933-936` (duplicate id is a `TypeError`).
- Why it matters: a second enrollment with an existing id persists, then the next validated tick throws a harness fault.
- Fix: in `enroll_ecosystem_market`, reject an id already present in `records` with `DUPLICATE_RECORD_ID` before posting the fee, or ignore caller ids entirely and always derive `ECO-<year>-<day>-<n>`.
- Positive regression: a caller id that is unique is accepted and the tick remains valid.
- Negative regression: a caller id equal to an existing record returns `DUPLICATE_RECORD_ID`, posts no fee and appends nothing.

## F-02 (High) No duplicate/stacking guard at enrollment

- Where: `advanced-systems.ts:2036-2112`; unused helpers `ecosystemEnrollmentDuplicate` (`ecosystem-markets.ts:302`) and `ecosystemStackingConflict` (`:288`).
- Why it matters: several active records can claim one field-year, which stage 4 turns into double payment.
- Fix: call both helpers before appending and refuse with their record id.
- Positive regression: a first enrollment on a free field-year succeeds.
- Negative regression: a second active enrollment on the same field-year is refused.

## F-03 (High) Cancelled/expired records can be re-verified and settled

- Where: `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` (`:478-550`); `advanced-systems.ts:2145-2200`.
- Why it matters: a cancelled record (which may already have been clawed back) can return to `verified` and be paid again.
- Fix: refuse unless `record.status` is `enrolled` or `pending`, returning `INVALID_RECORD_STATUS`.
- Positive regression: an enrolled record verifies normally.
- Negative regression: a cancelled record returns `INVALID_RECORD_STATUS` and stays cancelled.

## F-04 (Medium) Caller-declared measurement uncertainty

- Where: `advanced-systems.ts:2051-2059` (enrollment), `ecosystem-markets.ts:612` (verification).
- Why it matters: uncertainty reduces credits (`ecosystemCreditUnits`, `:129-149`); a caller can claim zero uncertainty.
- Fix: derive uncertainty from the program measurement kind and evidence quality (the advisory floor is the model to extend) and echo caller values as ignored.
- Positive regression: a model-measured program applies its published default uncertainty.
- Negative regression: passing `measurementUncertaintyPct: 0` does not change the applied value.

## F-05 (High) Acre-year paid once per record, not once per field-year

- Where: `ecosystemSettlementOnceKey` (`ecosystem-markets.ts:418-422`); conflict keyed on `startedYearIndex` (`:288-299`).
- Why it matters: two records on one field from different start years can each verify and settle in the same crop year.
- Fix: key settlement and verification on `fieldId:yearIndex` (a persisted paid-year marker) in addition to the record id.
- Positive regression: one field-year settles once.
- Negative regression: a second record on the same field-year is refused or settles zero.

## F-06 (Medium) One-season contract collapses the permanence requirement

- Where: `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:189`), `ecosystemEnrollmentRecordForSeason` (`:465-472`), `ecosystemPermanenceClawback` (`:842-855`).
- Why it matters: `min(permanence_years, contractYears)` lets a 1-year contract escape a 10-year permanence obligation.
- Fix: keep `record.permanenceYears = program.permanence_years` and use the contract term only for expiry.
- Positive regression: cancel one year into a 10-year permanence program pays the 2× clawback.
- Negative regression: cancel after the permanence period pays zero.

## F-07 (Medium) NAV double-counts the registry fee and can diverge from settlement

- Where: `ecosystemNavCents` (`ecosystem-markets.ts:820-830`); fallback in `scoring.ts:284-299`.
- Why it matters: the fee already reduced cash when paid; subtracting it again understates NAV. Using the catalog price while settlement may use the stored quote makes NAV and cash disagree.
- Fix: value verified credits at `ecosystemSettlementCents(record, program)` without re-subtracting the paid fee, and test the typed settlement marker in the fallback.
- Positive regression: NAV equals the amount the settle tool will pay.
- Negative regression: a settled record contributes zero NAV on both paths.
