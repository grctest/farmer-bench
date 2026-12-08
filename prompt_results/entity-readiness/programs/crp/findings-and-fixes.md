# Findings and fixes - CRP

Severity counts: Critical 0, High 1, Medium 3, Low 3.

## CR-P1-01 - Enrolment records no contract term or end date
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/leases.ts:2029`, `2057-2083`; published term `src/farmbench/engine/calibrated-finance.ts:362-363`; `tools/registry/observe.ts:1391-1394`.
- **Why it matters:** CRP is advertised as a 10-15 year commitment, but the persisted state is only `crp:<parcelId>`; no start/end year, no expiry, no contract id. The documented capability (multi-year commitment, expiration) is not implemented, and `get_programs` reports a term the state does not carry.
- **Re-verified:** `enroll_crp` appends the bare key `crp:${parcelId}` (`leases.ts:2029`, `:2057-2063`), `get_programs` publishes `contractLengthYears: {min: 10, max: 15}` from `CALIBRATED_PROGRAMS.crp` (`observe.ts:1391-1394`; `calibrated-finance.ts:359-364`), and nothing expires an enrolment (source-verified).
- **Fix:** persist a CRP contract record (parcelId, start year/day, term years, rate) and expire it in the Night sweep; derive `get_programs` term from the record.
- **Positive regression:** enrolling in year 1 yields an end year 10 years later and the parcel pays in years 1..10.
- **Negative regression:** after the end year the parcel no longer pays and is shown as expired.

## CR-P1-02 - No signup-window enforcement at enrolment
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/leases.ts:1967-2097`; gate helper `src/farmbench/engine/programs.ts:720-728`.
- **Why it matters:** `enroll_crp` never checks `fsaSignupOpen`/`programSignupOpen`, so a parcel can be enrolled in any phase/day; the `SIGNUP_WINDOW_CLOSED` gate is unreachable because no `gates` object is passed.
- **Re-verified:** the handler performs eligibility, tenure, a timely-acreage-report check (`leases.ts:2007-2028`) and duplicate/stacking checks, but never calls `fsaSignupOpen`; `crpEnrollmentEffects` is called without `gates` (`:2089-2094`), and `crpEnrollmentGateCode` is only reachable from that helper (`programs.ts:720-743`). The signup window does exist and is used elsewhere (`programs.ts:716`; `observe.ts:1367`) (source-verified).
- **Fix:** call `crpEnrollmentGateCode` with the real signup and report state and return `SIGNUP_WINDOW_CLOSED` non-destructively.
- **Fix assessment:** Valid as written. The eligibility check is also duplicated inline (`leases.ts:1980-1985`) while the exported `crpCatalogParcelEligible` helper has no caller (`programs.ts:278-282`); route the handler through the helper while adding the gate.
- **Positive regression:** enrolling inside day 259-345 succeeds.
- **Negative regression:** enrolling outside the window is rejected with `SIGNUP_WINDOW_CLOSED` and no state change.

## CR-P1-03 - Owned-parcel CRP cover is not blocked from planting
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:1253-1271`; `src/farmbench/tools/registry/leases.ts:2064-2082`; `src/farmbench/engine/finance/transfers-night.ts:299-307`, `343-403`.
- **Why it matters:** the crop-development block applies only to fields under a lease conservation restriction. An owned parcel enrolled in CRP gets no restriction, so it can be planted and is only fined/unenrolled retroactively at Night, contrary to the tool's "blocks cash-crop planting while enrolled".
- **Re-verified:** `enroll_crp` stamps `conservationRestriction: CRP_COVER` only on a signed lease (`leases.ts:2064-2082`); `agronomy.ts` builds `conservationFieldIds` only from leases carrying a conservation restriction (`agronomy.ts:1253-1271`); the Night breach sweep detects any cash-crop stand on the parcel and fines/unenrols (`transfers-night.ts:299-307`, `343-403`) (source-verified).
- **Fix:** create an equivalent conservation restriction/field lock for owned CRP parcels (or check `crp:<parcelId>` in the planting path), not only leases.
- **Positive regression:** planting on any CRP parcel (owned or leased) is refused.
- **Negative regression:** planting on an unenrolled parcel is unaffected.

## CR-P1-04 - `crpEnrollmentEffects` result is advisory only
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/leases.ts:2085-2095`.
- **Why it matters:** the handler computes plantable/insurance/rent effects but only returns them in the response; they do not mutate state. The helper looks live (it has a caller) but has no consequence.
- **Re-verified:** the effects object is only placed in `data` (`leases.ts:2085-2095`); `crpEnrollmentEffects` is a pure function returning acreage figures (`programs.ts:731-761`) (source-verified).
- **Fix:** apply the effects to the parcel/lease state (or document them as advisory in the tool description and remove the misleading "effects" framing).
- **Positive regression:** enrolling removes the acreage from the plantable/rent obligation as reported.
- **Negative regression:** unenrolling restores the prior obligation.

## CR-P1-05 - Annual cap overflow pays some parcels silently
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance/transfers-night.ts:404-409`.
- **Why it matters:** when `remainingCapCents` reaches 0, later parcels get `amount <= 0` and are skipped with no notice; the year marker is still stamped so they never catch up.
- **Re-verified:** `amount = Math.min(remainingCapCents, crpAnnualPaymentCents(...)); if (amount <= 0) continue;` (`transfers-night.ts:404-409`) and the `crp_paid:<year>` marker is stamped regardless at `:448-454` (source-verified).
- **Fix:** emit a `CRP_CAP_REACHED` notice listing unpaid parcels and carry the remainder or document the loss.
- **Positive regression:** under the cap every enrolled parcel is paid.
- **Negative regression:** over the cap, skipped parcels are named in a notice.

## CR-P1-06 - CRP rental alert points at the wrong tool
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:909-911`.
- **Why it matters:** the rental deadline's enabling tool is `enroll_crp`, which is the enrollment tool, not a payment/read tool; an enrolled agent is already past that step.
- **Re-verified:** `dayDeadline('crp:rental', 'crp_rental', crpPaymentDay(), 'enroll_crp')` at `observe-alerts.ts:909-911` (source-verified).
- **Fix:** point at `get_programs` (readout) or a dedicated payment-status tool.
- **Positive regression:** an enrolled agent sees the correct next tool.
- **Negative regression:** a non-enrolled agent still sees `enroll_crp`.

## CR-P1-07 - Prompt premise "no production caller" is stale
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** prompt section 3 stage 4/6 vs `src/farmbench/tools/registry/leases.ts:2089`.
- **Why it matters:** `crpEnrollmentEffects` does have a production caller; the audit brief's stale-reference rule applies. Docs that say it is unwired are out of date.
- **Re-verified:** the caller is at `leases.ts:2089-2094`. The prompt's own "Current implementation notes" now also state the caller exists (`prompts/plan-prompt/program-02-crp-conservation-reserve.md:83`), while its stage 4/6 text still says to record the absence - the prompt is internally inconsistent (source-verified).
- **Fix:** update the prompt/design doc to describe the advisory-caller reality (CR-P1-04), not "no caller".
- **Positive regression:** doc matches source.
- **Negative regression:** n/a (documentation).

## New findings (enhancement pass)

## NEW-01 - `programsState` is not covered by state invariants
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/invariants.ts:117-203`; `src/farmbench/engine/state/types.ts:433`
- **Why:** `assertStateInvariants` calls dozens of domain assertions but none for `state.programsState`. A malformed application key (e.g. an empty or duplicated `crp:` id) or a negative/NaN `funds` value survives every tick and every phase boundary. `crpRentalNight` reads `funds[crp_paid:<year>]` and applications with `startsWith('crp:')`, so corrupt entries change payment behaviour with no early failure.
- **Fix:** add `assertProgramsState` (application keys are non-empty unique strings; `funds` values are finite non-negative safe integers; `crp:` keys have a non-empty parcel suffix) and call it from `assertStateInvariants`.
- **Positive regression:** a well-formed state with one `crp:P-1` application and `crp_paid:0 = 1` passes.
- **Negative regression:** a duplicate `crp:P-1` key or `funds['crp_paid:0'] = -1` throws a `TypeError` naming the field.

## NEW-02 - `get_programs` CRP block omits per-parcel acres, expected payment and un-enrolled eligibility
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observe.ts:1376-1408`
- **Why:** The CRP readout lists only parcel ids, contract length, payment month/day, cap and one deadline. It does not report each enrolled parcel's acres or `crpAnnualPaymentCents`, nor which held `program_eligible` parcels are not yet enrolled. The prompt's stage 7 requires eligibility, enrolled acres and the next enabling tool; an agent must query land records separately to plan a payment or a new enrolment.
- **Fix:** include `acres` and `expectedAnnualPaymentCents` per enrolled parcel, and an `eligibleUnenrolledParcels` list, both derived from `state.land.parcels` and `crpAnnualPaymentCents`.
- **Positive regression:** a 100-acre enrolled parcel reports 100 acres and the mid-band payment, and an eligible unenrolled parcel appears in the eligibility list.
- **Negative regression:** a non-eligible parcel never appears in the eligibility list; the payment figure matches the Night posting basis (`transfers-night.ts:406`).

## Enhancement pass summary

- CR-P1-01: **Confirmed** (High). Term still published but not persisted.
- CR-P1-02: **Confirmed** (Medium). Signup gate still uncalled; acreage timeliness is enforced.
- CR-P1-03: **Confirmed** (Medium). Owned-parcel planting still unrestricted until the Night breach.
- CR-P1-04: **Confirmed** (Medium). Effects still advisory.
- CR-P1-05: **Confirmed** (Low). Silent cap overflow and unconditional year marker.
- CR-P1-06: **Confirmed** (Low). Alert still points at `enroll_crp`.
- CR-P1-07: **Confirmed** (Low). Doc premise stale; the prompt is now internally inconsistent.
- NEW-01: **New** (Low). No invariant over `programsState`.
- NEW-02: **New** (Low). CRP readout missing acres/payment/eligibility.
- Original 7 findings: 7 confirmed, 0 corrected, 0 invalidated. Enhanced counts: Critical 0 - High 1 - Medium 3 - Low 5 (9 findings).
- Evidence classes: source-verified for every disposition. No runtime probe; economic result not established.
