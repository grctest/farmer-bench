# Stage 5 — Lapse

Gate: `nonCropLapsedYear` blocks a claim in a lapsed year, denial observable.
Verdict: **PARTIAL** (blocking works; recovery semantics trap the next year — INS-05).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `renew_non_crop_policy` (`insurance.ts:1106`) stamps `noncrop_reenroll:<id>:<year>:<day>`; claim/status tools surface `policyActive` |
| Registration / availability | Registry-visible `M/A/E`; renew refuses `UNKNOWN_POLICY` |
| Handler | Claim computes `policyActive(..., {lapsedYearIndex: nonCropLapsedYear(...), reEnrolledYearIndex: nonCropReEnrolledYear(...)})` (`insurance.ts:1272`); lapse → payout 0 → `CLAIM_DENIED` reason "policy lapsed; re-enrol before claiming" |
| Engine mutation | `nonCropLapsedYear` (`non-crop-insurance.ts:198`) scans `noncrop_lapsed:` markers; `policyActive` (`:166`): day rule + year rule — lapsed in an earlier year requires `reEnrolledYearIndex >= yearIndex` (`:191`) |
| Scheduler / Night caller | `settleDueNonCropPremiums` (`:751`): inactive → stamps `noncrop_lapsed:<id>:<year>` once + `NON_CROP_LAPSED` notice, premium not posted |
| Persisted state / invariants | Lapse/re-enrol markers in `programsState.applications`; premium markers per year |
| Observation | `NON_CROP_LAPSED` / `NON_CROP_PREMIUM_DUE` notices; `get_insurance_status.nonCropPolicies[].active`; claim denial code (not persisted — INS-07). Renewal alert suppressed when inactive (`observe-alerts.ts:725`) |
| Ledger / NAV | Lapsed year: no premium, no payout. Renewal premium (with claim uplift `renewalPremiumCents`) posts on renewal day |
| Exact symbols | `nonCropLapsedYear`, `nonCropReEnrolledYear`, `policyActive`, `settleDueNonCropPremiums` |

**Reality:** a lapsed-year claim is refused and the lapse is observable. But after a
lapse + same-year re-enrolment, the *next* year's renewal is blocked again:
`reEnrolledYearIndex (0) >= yearIndex (1)` is false, so the premium is never posted
and a fresh `renew_non_crop_policy` is silently required every year thereafter.
The condition should compare re-enrolment against the lapse year, not the current
year (INS-05).
