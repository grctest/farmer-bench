# Stage 2: Eligibility and enrolment

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `enroll_crp` and `unenroll_crp` are leases-domain tools; `apply_grant` redirects `crp` to `enroll_crp` | `src/farmbench/tools/registry/leases.ts:2125`, `:2267`; `programs.ts:529-546` |
| Reachable | Requires catalog `program_eligible` feature, held parcel, active lease for leased land, and a timely acreage report | `leases.ts:2144-2192` |
| Executed | Appends `crp:<parcelId>`, attaches a `CRP_COVER` conservation restriction to a leased parcel | `leases.ts:2193-2247` |
| Effective | `crpEnrollmentEffects` returned to caller; planting on the parcel records a `crp_planting` violation | `leases.ts:2253-2258`; `src/farmbench/tools/registry-work-order-planting.ts:845-860` |
| Observable | `enrollmentEffects`, `annualPaymentCents`; `get_programs` lists parcels | `leases.ts:2249-2259`; `observe.ts:1369` |
| Settled | No cash at enrollment | `leases.ts:2125` |
| Repeatable | `ALREADY_ENROLLED`; stacking conflicts checked against all non-receipt applications | `leases.ts:2195-2220` |

## Trace and notes

- `crpReadyStrip35` is a catalog parcel with `features: ["program_eligible"]` (`src/farmbench/catalog/data/parcels.json:52-56`) and an auction lot (`land-auctions/auctions.json:18`); eligibility is feature-based, so any catalog-eligible held parcel works, not one hardcoded id.
- Unknown parcel: `catalogParcel === undefined` makes `featureGate` false, so it is refused `PARCEL_NOT_PROGRAM_ELIGIBLE` with no state change (`leases.ts:2147-2168`). Fail-closed.
- **F-01 (Medium):** `enroll_crp` never checks the signup window. `crpEnrollmentGateCode` supports `SIGNUP_WINDOW_CLOSED` (`programs.ts:718-726`) but the handler passes no gates, so the gate is dead at enrollment. A parcel can be enrolled any day.
- **F-03 (Low):** the `enroll_crp` description says enrollment "blocks cash-crop planting", but planting is allowed and punished (`registry-work-order-planting.ts:845-860`). The violation also feeds conservation-noncompliance reads.

Findings: F-01, F-03.
