# Findings and fixes: CRP (`crp`)

Evidence: source-verified. No runtime probe was run.

## F-01 (Medium) Enrollment ignores the signup window

- Where: `src/farmbench/tools/registry/leases.ts#enroll_crp` (`:2131-2260`); dead branch `SIGNUP_WINDOW_CLOSED` in `src/farmbench/engine/programs.ts#crpEnrollmentGateCode` (`:718-726`).
- Why it matters: the handler calls `crpEnrollmentEffects` without gate input, so the published window gate is never enforced. A parcel can be enrolled after the signup window.
- Fix: build `CrpEnrollmentGateInput` in the handler from `programSignupOpen(state.clock.day)`, the catalog feature, and the acreage report flags, and refuse with the gate code before appending `crp:<parcelId>`.
- Positive regression: enroll inside the window succeeds.
- Negative regression: enroll outside the window returns `SIGNUP_WINDOW_CLOSED` with unchanged state and no cash.

## F-02 (Medium) CRP is an indefinite annuity, not a 10–15 year contract

- Where: `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (`:349-460`); `src/farmbench/engine/calibrated-finance.ts:356-364`, `:401-408`.
- Why it matters: `crp:<parcelId>` has no expiry or term record, so the annual rental repeats every year forever even though the published terms are a 10–15 year commitment. Enrollment has no cost or commitment either.
- Fix: persist `crp:<parcelId>:<startYearIndex>` (or a typed enrollment record) and expire it after `crpContractYears()`; publish remaining years in `get_programs`.
- Positive regression: rental pays for the contract years and stops afterwards with an expiry notice.
- Negative regression: a second parcel's contract is unaffected by the first parcel's expiry.

## F-03 (Low) Tool description overstates planting block

- Where: `src/farmbench/tools/registry/leases.ts:2129-2130` ("blocks cash-crop planting") versus `src/farmbench/tools/registry-work-order-planting.ts:845-860` (planting allowed, violation recorded).
- Fix: describe it as "records a `crp_planting` violation and forfeits the rental", matching the source.
- Positive regression: description matches the free-will-plus-penalty behavior.
- Negative regression: a doc test that forbids the word "blocks" for this tool passes.

## F-04 (Low) CRP deadline/readout gaps

- Where: `src/farmbench/tools/registry/observe.ts#get_programs` (`:1369-1400`); `src/farmbench/tools/registry/leases.ts:2171-2191`.
- Why it matters: the acreage report check is not parcel- or crop-scoped, the spot-check tolerance is not applied to CRP, and the rental quote/remaining cap is not published.
- Fix: require a report covering the parcel's crops, apply `acreageSpotCheck` to the parcel's filed versus cover acres, and publish `annualPaymentCents` plus `remainingCapCents` for enrolled parcels.
- Positive regression: a report for an unrelated crop no longer unlocks CRP.
- Negative regression: a valid parcel-crop report still enrolls.

## F-05 (Low) Stale advisory-boundary claim in design text

- Where: `lat.md/information-programs.md#Programs` groups `allocateExtendedPrograms` and `crpEnrollmentEffects` as advisory; only the former is purely advisory (`programs.ts:647-679`), the latter is live via `enroll_crp` (`leases.ts:2253`).
- Fix: attribute the two symbols separately in the doc.
- Positive regression: doc check passes with separate attribution.
- Negative regression: the old combined sentence is rejected by a doc lint.
