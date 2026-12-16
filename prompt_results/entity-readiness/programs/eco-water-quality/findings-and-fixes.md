# Findings and fixes: `eco-water-quality`

Evidence: source-verified. No runtime probe was run.

## F-01 (High) In-season tool converts the 3-year contract to 1 year

- Where: `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (`:1512-1660`); `src/farmbench/engine/ecosystem-markets.ts#ecosystemShortTermProgram` (`:68-75`), `#ecosystemEnrollmentRecordForSeason` (`:465-472`).
- Why it matters: the catalog contract and permanence term are 3 years, but this tool persists 1 year, so permanence (`min(3,1)`) and clawback obligations are gutted.
- Fix: keep the catalog term on the record and shorten only the settlement/expiry window (e.g. a separate `settlementWindowYears`), or label the record `shortTerm: true` and keep `permanenceYears` from the program.
- Positive regression: a season enrollment records `contractYears: 3` and `permanenceYears: 3`.
- Negative regression: cancelling after one year still pays the 2× permanence clawback.

## F-02 (High) Unrestricted enrollment tool lacks id/duplicate guards

- Where: `src/farmbench/tools/registry/advanced-systems.ts#enroll_ecosystem_market` (`:2036-2112`).
- Why it matters: a duplicate caller `recordId` violates the state invariant on the next tick (harness fault), and repeated records stack on one field-year.
- Fix: reject an existing id and call `ecosystemEnrollmentDuplicate`/`ecosystemStackingConflict` before appending, as the season tool already does (`programs.ts:1575-1619`).
- Positive regression: a unique id on a free field-year succeeds.
- Negative regression: duplicate id or field-year is refused with no fee posted.

## F-03 (High) Cancelled/expired records can be re-verified

- Where: `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` (`:478-550`).
- Fix: refuse unless status is `enrolled` or `pending`.
- Positive regression: an enrolled record verifies.
- Negative regression: a cancelled record returns `INVALID_RECORD_STATUS` and stays cancelled.

## F-04 (Medium) Caller-declared measurement uncertainty

- Where: `advanced-systems.ts:2051-2059`; `ecosystem-markets.ts:612`.
- Fix: derive uncertainty from the measurement kind and evidence; echo caller values as ignored.
- Positive regression: a soil-test program applies its published default uncertainty.
- Negative regression: a zero caller value does not change the applied uncertainty.

## F-05 (High) Acre-year can be paid twice through two records

- Where: `ecosystemSettlementOnceKey` (`ecosystem-markets.ts:418-422`); `ecosystemStackingConflict` (`:288-299`).
- Fix: add a persisted `fieldId:yearIndex` paid marker checked by both settlement paths.
- Positive regression: one payment per field-year.
- Negative regression: a second record on the same field-year settles zero.

## F-06 (Medium) Permanence diluted by the contract term

- Where: `ecosystem-markets.ts:189`; `ecosystemPermanenceClawback` (`:842-855`).
- Fix: persist the program permanence term independently of the contract term.
- Positive regression: an early exit inside 3 years pays the 2× clawback.
- Negative regression: exit after 3 years pays zero.

## F-07 (Medium) NAV double-counts the registry fee and may diverge from settlement

- Where: `ecosystem-markets.ts#ecosystemNavCents` (`:821-830`); `src/farmbench/engine/scoring.ts:284-299`.
- Fix: price NAV at the settlement amount without re-subtracting the paid fee, and test the typed marker in the fallback.
- Positive regression: NAV equals the amount the settle tool pays.
- Negative regression: a settled record contributes zero on both paths.
