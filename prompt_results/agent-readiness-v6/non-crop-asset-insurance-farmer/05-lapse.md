# Stage 5 - Lapse

A lapsed policy pays nothing on a claim, the lapse is persisted per policy-year, and the denial is observable. Re-enrolment restores coverage - but without collecting the missed premium (INS-04).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lapse record | Night | - | `settleDueNonCropPremiums` | When `policyActive` is false, appends `noncrop_lapsed:<policy>:<year>` once | Lending Night pass | `nonCropLapsedYear` reads the latest marker | `NON_CROP_LAPSED` notice names re-enrolment | No premium posted | `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums:784-812`, `#nonCropLapsedYear` | source-verified |
| Claim block | `claim_non_crop_loss` | Order 32.3 | Claim handler | `policyActive` with year context false -> `CLAIM_DENIED` reason "policy lapsed; re-enrol before claiming" | - | Year-boundary aware (`lapsedYearIndex < yearIndex` requires re-enrolment this year) | Denial data | Zero payout | `src/farmbench/engine/non-crop-insurance.ts#policyActive:166-195`; `src/farmbench/tools/registry/insurance.ts:1571-1610` | source-verified |
| Re-enrol | `renew_non_crop_policy` (`policyId`) | Order 32.2 | Renew handler | Appends `noncrop_reenroll:<policy>:<year>:<day>`; no cash, no premium collection | - | Marker read by `policyActive` and the status readout | - | No ledger posting | `src/farmbench/tools/registry/insurance.ts:1405-1440` | source-verified |
| Missed premium | Night | - | `settleDueNonCropPremiums` | Billing only when `policy.renewalDay === clock.day`; after a lapse and re-enrol the past renewal day is never billed again | Lending Night pass | The year's `noncrop_premium_paid` marker stays absent | - | Premium skipped | `src/farmbench/engine/non-crop-insurance.ts:813` | source-verified |
| Observability | `get_non_crop_insurance`, observation alerts | Order 32.0 / views | Read handlers | Publishes `lapsedYearIndex`, active flag and exclusions | - | - | `lapsedYearIndex` in status and alerts | - | `src/farmbench/tools/registry/insurance.ts:1174,1577`; `src/farmbench/engine/observe-alerts.ts:754-760` | source-verified |

## Walk decision

- `nonCropLapsedYear` blocks a claim in a lapsed year and the denial is
  observable: **present**.
- Fully functional: **yes** for the lapse gate; the free re-enrol premium gap is
  INS-04.
