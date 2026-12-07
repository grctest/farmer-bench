# Stages 7-8: Live path, observation, invariants and repeatability

Observation must disclose eligibility, enrolled acres, report/payment deadlines and the next enabling tool; a second season must prove persistence; technical and economic results are separate.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Observation | `get_programs` CRP block | `tools/registry/observe.ts:1376-1408` | source-verified |
| CRP disclosure | parcels, contract length 10-15, payment month, payment day, annual cap, deadlines, `enablingTool: enroll_crp` | `tools/registry/observe.ts:1386-1406` | source-verified |
| Alerts | CRP rental deadline, enabling tool `enroll_crp` | `engine/observe-alerts.ts:909-911` | source-verified |
| Invariants | `assertStateInvariants` has no `programsState` assertion | `engine/state/invariants.ts:117-205` | source-verified |
| Persistence | `crp:<parcelId>` in `programsState.applications`; `crp_paid:<year>` in funds | `tools/registry/leases.ts:2057-2063`; `transfers-night.ts:448-454` | source-verified |
| Unenrolment | `unenroll_crp` removes key and lease restriction | `tools/registry/leases.ts:2103-2144` | source-verified |
| Second season | payment guard is year-keyed, so a new year can pay again | `engine/programs.ts:250-261` | source-verified |

## Trace
`get_programs` reports enrolled CRP parcels with the calibrated contract term, payment month/day, cap and deadline. It does not report per-parcel acres, expected payment, or the eligibility of un-enrolled parcels. Alerts point at `enroll_crp` for the rental deadline even though the parcel is already enrolled.

Enrolment persists across ticks in `programsState.applications` and the annual payment marker is year-scoped, so a second season can pay again. `programsState` itself is not covered by `assertStateInvariants`, so corrupt application keys or negative fund values are not caught by the invariant pass. A full 365-day run is **not re-probed**.

## Results
- **Technical:** Partially functional - the payment loop is live and once-guarded, but the contract term, signup window and owned-parcel planting restriction are missing at the state layer, and observation is thin.
- **Economic:** Not established. Rental is bounded by the calibrated band and annual cap; no seed-level profitability claim is made.
