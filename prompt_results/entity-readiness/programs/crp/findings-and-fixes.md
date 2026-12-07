# Findings and fixes - CRP

Severity counts: Critical 0, High 1, Medium 3, Low 3.

## CR-P1-01 - Enrolment records no contract term or end date
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/leases.ts:2029`, `2057-2063`; published term `src/farmbench/engine/calibrated-finance.ts:363-364`; `tools/registry/observe.ts:1391-1394`.
- **Why it matters:** CRP is advertised as a 10-15 year commitment, but the persisted state is only `crp:<parcelId>`; no start/end year, no expiry, no contract id. The documented capability (multi-year commitment, expiration) is not implemented, and `get_programs` reports a term the state does not carry.
- **Fix:** persist a CRP contract record (parcelId, start year/day, term years, rate) and expire it in the Night sweep; derive `get_programs` term from the record.
- **Positive regression:** enrolling in year 1 yields an end year 10 years later and the parcel pays in years 1..10.
- **Negative regression:** after the end year the parcel no longer pays and is shown as expired.

## CR-P1-02 - No signup-window enforcement at enrolment
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/leases.ts:1967-2097`; gate helper `src/farmbench/engine/programs.ts:698-728`.
- **Why it matters:** `enroll_crp` never checks `fsaSignupOpen`/`programSignupOpen`, so a parcel can be enrolled in any phase/day; the `SIGNUP_WINDOW_CLOSED` gate is unreachable because no `gates` object is passed.
- **Fix:** call `crpEnrollmentGateCode` with the real signup and report state and return `SIGNUP_WINDOW_CLOSED` non-destructively.
- **Positive regression:** enrolling inside day 259-345 succeeds.
- **Negative regression:** enrolling outside the window is rejected with `SIGNUP_WINDOW_CLOSED` and no state change.

## CR-P1-03 - Owned-parcel CRP cover is not blocked from planting
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:1254-1268`; `src/farmbench/tools/registry/leases.ts:2064-2082`; `src/farmbench/engine/finance/transfers-night.ts:299-307`, `343-403`.
- **Why it matters:** the crop-development block applies only to fields under a lease conservation restriction. An owned parcel enrolled in CRP gets no restriction, so it can be planted and is only fined/unenrolled retroactively at Night, contrary to the tool's "blocks cash-crop planting while enrolled".
- **Fix:** create an equivalent conservation restriction/field lock for owned CRP parcels (or check `crp:<parcelId>` in the planting path), not only leases.
- **Positive regression:** planting on any CRP parcel (owned or leased) is refused.
- **Negative regression:** planting on an unenrolled parcel is unaffected.

## CR-P1-04 - `crpEnrollmentEffects` result is advisory only
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/leases.ts:2085-2095`.
- **Why it matters:** the handler computes plantable/insurance/rent effects but only returns them in the response; they do not mutate state. The helper looks live (it has a caller) but has no consequence.
- **Fix:** apply the effects to the parcel/lease state (or document them as advisory in the tool description and remove the misleading "effects" framing).
- **Positive regression:** enrolling removes the acreage from the plantable/rent obligation as reported.
- **Negative regression:** unenrolling restores the prior obligation.

## CR-P1-05 - Annual cap overflow pays some parcels silently
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance/transfers-night.ts:404-409`.
- **Why it matters:** when `remainingCapCents` reaches 0, later parcels get `amount <= 0` and are skipped with no notice; the year marker is still stamped so they never catch up.
- **Fix:** emit a `CRP_CAP_REACHED` notice listing unpaid parcels and carry the remainder or document the loss.
- **Positive regression:** under the cap every enrolled parcel is paid.
- **Negative regression:** over the cap, skipped parcels are named in a notice.

## CR-P1-06 - CRP rental alert points at the wrong tool
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:909-911`.
- **Why it matters:** the rental deadline's enabling tool is `enroll_crp`, which is the enrollment tool, not a payment/read tool; an enrolled agent is already past that step.
- **Fix:** point at `get_programs` (readout) or a dedicated payment-status tool.
- **Positive regression:** an enrolled agent sees the correct next tool.
- **Negative regression:** a non-enrolled agent still sees `enroll_crp`.

## CR-P1-07 - Prompt premise "no production caller" is stale
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** prompt section 3 stage 4/6 vs `src/farmbench/tools/registry/leases.ts:2089`.
- **Why it matters:** `crpEnrollmentEffects` does have a production caller; the audit brief's stale-reference rule applies. Docs that say it is unwired are out of date.
- **Fix:** update the prompt/design doc to describe the advisory-caller reality (CR-P1-04), not "no caller".
- **Positive regression:** doc matches source.
- **Negative regression:** n/a (documentation).
