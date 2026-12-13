# Stage 2 - Eligibility and enrolment (`crp`)

The program-eligible parcel flag, held-parcel/lease rule, timely-acreage gate
and stacking conflicts. Evidence setup: seed 42, ruleset `standard`, opening
scenario "standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool/action | `enroll_crp` (`domain: leases`, `phase: M/A/E`) | `src/farmbench/tools/registry/leases.ts:2139-2274` | source-verified |
| Registration | exactly one entry; duplicate names rejected | `leases.ts:2139`; `src/farmbench/tools/registry.ts:855` | source-verified |
| Availability predicate | phase-only; no `available`/`prerequisite` | `registry.ts#availableToolsForState` (`:955-985`) | source-verified |
| Handler eligibility | catalog `program_eligible` AND held AND (owned OR leased with active `leaseId`) | `leases.ts:2147-2161` | source-verified |
| Rejection (not eligible / unknown parcel) | `VALIDATION_ERROR` with `rejectionCode: PARCEL_NOT_PROGRAM_ELIGIBLE` | `leases.ts:2162-2186` | source-verified |
| Timely acreage gate | a current-year report with no day or day <= 137 must exist | `leases.ts:2187-2203`; `programs.ts#parseAcreageReportKey` (`:950-985`) | source-verified |
| Duplicate enrollment | `ALREADY_ENROLLED` on an existing `crp:<parcelId>` | `leases.ts:2204-2214` | source-verified |
| Stacking conflict rules | `crp` conflicts with `eqip`, `arc` and `plc` (CSP does not actually conflict: the `conflictsWith: ['crp']` entry compares against the exact `crp:<parcelId>` id and never matches) | `programs.ts#programStackingConflict` (`:78-105`); `leases.ts:2215-2233`; `registry/programs.ts:140-169` | source-verified |
| Mutation | appends `crp:<parcelId>`; leased parcels gain a `CRP_COVER` conservation restriction | `leases.ts:2234-2265` | source-verified |
| Effects report | `annualPaymentCents`, `enrollmentEffects` (advisory output) | `leases.ts:2266-2273`; `programs.ts#crpEnrollmentEffects` (`:728-758`) | source-verified |
| `apply_grant` CRP route | `UNSUPPORTED` with `enrollingTool: enroll_crp` and eligible held parcels | `registry/programs.ts:517-541` | source-verified |
| Unenroll | removes the marker and any CRP restriction, no penalty | `leases.ts#unenroll_crp` (`:2277-2330`) | source-verified |
| AGI ceiling / payment limit applied to CRP | no | `enroll_crp` reads neither; `FSA_AGI_CEILING_CENTS` only in `fsaEligibility` | source-verified |

## Trace

`enroll_crp` is the live enrolment path. It first requires the parcel to be held
and catalog-marked `program_eligible`; an unknown or unheld parcel is rejected
with `PARCEL_NOT_PROGRAM_ELIGIBLE`, which is specific and non-destructive. A
leased parcel additionally needs an active `leaseId` bound to that parcel.

The second gate is a timely current-year acreage report, any crop: a
`acreage_report:<year>:<crop>:<acres>[:<day>]` entry for the current year with a
missing day (legacy, treated as timely) or a day <= 137. A missing report is
rejected with `MISSING_ACREAGE_REPORT` and `enablingTool: file_acreage_report`.

Enrolment then checks farm-wide stacking. Because `crp:arc` and `crp:plc` are
explicit conflicts, any active ARC/PLC election blocks CRP enrolment for the
whole farm, and CRP blocks a later ARC/PLC election - despite both being
parcel/base-acre scoped. In the standard scenario, an agent that elects ARC/PLC
first cannot enroll CRP at all (CR-04).

The `apply_grant` route is intentionally unsupported and redirects to
`enroll_crp`, listing eligible held parcels; it is not a dead capability
(prompt notes, `registry/programs.ts:517-541`).

No AGI ceiling or payment limit is applied to CRP, matching the prompt's
instruction and the source (`enroll_crp` never calls `fsaEligibility`).

## Gate classification

- **Exposed: partial** - `enroll_crp` is registered, but the provider schema does
  not list `leaseId` even though the description requires it for leased parcels
  (CR-05). The validation schema accepts it because the global key set includes
  it.
- **Reachable: pass with a state prerequisite** - the only program-eligible
  parcel must be bought at auction.
- **Executed: pass** - real mutation of applications and lease restriction.
- **Effective: partial** - enrolment and restriction are real; the effects
  report is not (CR-03).
- **Observable: partial** - specific rejection codes; eligibility only after
  purchase.
