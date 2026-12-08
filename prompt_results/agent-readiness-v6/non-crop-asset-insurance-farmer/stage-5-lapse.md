# Stage 5 - Lapse

`nonCropLapsedYear` must block a claim in a lapsed year and the denial must be observable.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `renew_non_crop_policy`, `claim_non_crop_loss` and `get_non_crop_insurance` are registered (`insurance.ts:1104`, `:1145`, `:904`). | source-verified |
| Reachable | Pass | Lapse is written by the Night premium pass when `policyActive` is false (`non-crop-insurance.ts:750-777`). | source-verified |
| Executed | Pass | `nonCropLapsedYear` reads persisted lapse markers (`non-crop-insurance.ts:198-214`); `policyActive` applies year context (`:166-195`). | source-verified |
| Effective | **Fail (partial)** | A lapsed claim is denied, but `renew_non_crop_policy` only appends a re-enrol marker (`insurance.ts:1123-1141`) without collecting premium; `policyActive` then treats the policy active and the claim can pay. | source-verified |
| Observable/recoverable | Pass | Lapse notice `NON_CROP_LAPSED` (`non-crop-insurance.ts:764-775`); `CLAIM_DENIED` reason says re-enrol (`insurance.ts:1300-1302`). | source-verified |
| Settled/durable | **Fail (partial)** | Premium-paid key is only written on the renewal-day pass (`non-crop-insurance.ts:748-814`); re-enrol writes no paid marker. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/action: `renew_non_crop_policy` (`insurance.ts:1104`), `claim_non_crop_loss` (`:1145`).
- Registration/availability: insurance domain, phase `M/A/E`.
- Handler: re-enrol appends `noncrop_reenroll:<policy>:<year>:<day>` (`insurance.ts:1129`).
- Engine mutation: lapse marker in `settleDueNonCropPremiums` (`non-crop-insurance.ts:758-775`).
- Scheduler/Night caller: `settleDueNonCropPremiums` via `lending-night.ts:127` (imported at `:52`).
- Persisted state/invariants: `noncrop_lapsed:*`, `noncrop_reenroll:*`, `noncrop_premium_paid:*` in applications.
- Observation/alert: lapse notice; claim denial data.
- Ledger/NAV: no premium post on re-enrol.
- Source symbol: `src/farmbench/engine/non-crop-insurance.ts#nonCropLapsedYear`.
- Evidence class: source-verified.

## Stage verdict

**Partially functional.** Lapse blocks a claim until re-enrol, but re-enrol is free. See INS-04. Runtime not re-probed.
