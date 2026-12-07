# Stages 1-2: Identity and terms, eligibility and enrolment

CRP must be identified as a conservation enrolment on program-eligible parcels, use the parcel eligibility flag and `crp:*` conflict rules, and reject `crp_planting` violations through a real tool - without applying the ARC/PLC AGI ceiling or payment limit.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Public tool/action | `enroll_crp` (`domain: leases`, `action: enroll_crp`, `phase: M/A/E`) | `src/farmbench/tools/registry/leases.ts:1961-1966` | source-verified |
| Registration | one `enroll_crp` entry in `leasesToolEntries`; unique-name assertion at registry build | `tools/registry/leases.ts:1958-2099`; `tools/registry.ts:643-651` | source-verified |
| Availability | phase `M/A/E`; no extra `available`/`prerequisite` for `enroll_crp` | `tools/registry.ts:747-776` | source-verified |
| Handler | `enroll_crp` invoke | `tools/registry/leases.ts:1967-2097` | source-verified |
| Parcel eligibility flag | `catalogParcel.features.includes('program_eligible')` | `tools/registry/leases.ts:1980-1985` | source-verified |
| Tenure gate | owned, or leased with active matching `leaseId` | `tools/registry/leases.ts:1986-1990` | source-verified |
| Rejection code | `VALIDATION_ERROR` with `rejectionCode: PARCEL_NOT_PROGRAM_ELIGIBLE` | `tools/registry/leases.ts:1991-2004` | source-verified |
| Conflict rules | `programStackingConflict` includes `crp:arc`, `crp:plc`, `eqip:crp` | `engine/programs.ts:94-104`, used `tools/registry/leases.ts:2044-2055` | source-verified |
| Duplicate guard | `ALREADY_ENROLLED` when `crp:<parcelId>` exists | `tools/registry/leases.ts:2029-2037` | source-verified |
| `crp_planting` check | conservation gate in FSA eligibility; Night breach check | `engine/programs.ts:1059-1061`; `engine/finance/transfers-night.ts:299-307` | source-verified |
| AGI/payment limit | not applied to CRP enrolment | `tools/registry/leases.ts:1967-2097` | source-verified |
| `apply_grant` CRP route | returns `UNSUPPORTED` with `enrollingTool: enroll_crp` | `tools/registry/programs.ts:274-298` | source-verified |

## Trace
An agent calls `enroll_crp` with `parcelId` (and `leaseId` for leased land). The handler resolves the held parcel and catalog parcel, requires `program_eligible` plus a valid tenure, requires a timely current-year acreage report (`tools/registry/leases.ts:2006-2027`, `MISSING_ACREAGE_REPORT` with `enablingTool: file_acreage_report`), then checks duplicates and stacking conflicts before appending `crp:<parcelId>`. For a leased parcel it stamps `conservationRestriction: { code: CRP_COVER, clawbackCents: 25000 }` on the lease (`leases.ts:2064-2082`). The response includes `annualPaymentCents` and `enrollmentEffects`.

Generic `apply_grant` cannot enroll CRP; it redirects to `enroll_crp` and lists eligible parcels.

## Gate classification
- Exposed: **pass** (single entry, correct domain/phase).
- Reachable: **pass** for an owned program-eligible parcel with a timely report; a leased parcel additionally needs an active lease.
- Executed: **pass** (state mutation and rejection paths in the real handler).
- Effective: **partial** - `crp_planting` is not rejected at enrolment; it is only detected later at Night (see stage 3).
