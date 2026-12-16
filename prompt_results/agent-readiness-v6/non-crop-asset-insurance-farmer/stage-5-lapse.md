# Stage 5 - Lapse

Verdict: **Fully functional**.

Goal: `nonCropLapsedYear` blocks a claim in a lapsed year and the denial is observable.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `nonCropLapsedYear` (`src/farmbench/engine/non-crop-insurance.ts:196`), with `policyActive` (`:164`) and `nonCropReEnrolledYear` (`:215`) | source-verified |
| Claim consumer | `claim_non_crop_loss` publishes `lapsedYearIndex` on refusal (`src/farmbench/tools/registry/insurance.ts:1170` region; also status at 1573) | source-verified |
| Status consumer | `get_non_crop_insurance` (`insurance.ts:1109`) and `src/farmbench/tools/registry/observe.ts:1235` publish the lapsed year | source-verified |
| Alerts | `src/farmbench/engine/observe-alerts.ts:826` includes `lapsedYearIndex` | source-verified |
| Re-enrollment | `NON_CROP_REENROLL_PREFIX` (`:353`) and `nonCropReEnrolledYear` (`:215`) | source-verified |
| Payout | `claimPayoutCents` returns 0 when the policy is inactive/lapsed (via notice/policy checks) | source-verified |

## Gate results

- Exposed/reachable/executed: pass.
- Effective: pass - lapsed year zeroes the payout.
- Observable: pass - lapsed year published on claim, status and alerts.
- Recoverable: pass - re-enrollment path exists.
- Settled/durable: pass - lapsed year derives from persisted applications.
- Repeatable: pass - a lapsed year pays nothing and a second claim is refused.

No findings at this stage.
