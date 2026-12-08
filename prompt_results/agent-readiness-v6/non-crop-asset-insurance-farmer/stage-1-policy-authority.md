# Stage 1 - Policy authority

Coverage, premium and deductible must come from the catalog and state, never a caller rate.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `enroll_non_crop_policy` and `get_non_crop_insurance` are registered in `src/farmbench/tools/registry/insurance.ts:904` and `:1027`. | source-verified |
| Reachable | Pass | Requires a real machine/equipment/structure id; unknown ids return `UNKNOWN_ID` (`insurance.ts:1038-1049`). | source-verified |
| Executed | Pass | Enrollment encodes one policy record into `programsState.applications` (`insurance.ts:1056-1096`). | source-verified |
| Effective | Pass with caveat | Rate is derived from the asset class by `nonCropRateForAsset` (`src/farmbench/engine/non-crop-insurance.ts:556-562`); caller `rate` is reported ignored (`insurance.ts:1055`). Sum insured and deductible remain buyer elections. | source-verified |
| Observable/recoverable | Pass | `get_non_crop_insurance` decodes policy, premium, active status and payout readout (`insurance.ts:912-1022`). | source-verified |
| Settled/durable | Pass | Policy lives in persisted applications; Night premium posts on renewal day (`non-crop-insurance.ts:733-831`). | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `enroll_non_crop_policy { policyId, sumInsuredCents?, renewalDay?, deductibleCents?, carriedCents?, rate? }` (`insurance.ts:1027`).
- Registration/availability: insurance domain, phase `M/A/E`.
- Handler: inline registry handler (`insurance.ts:1035`).
- Engine mutation: `encodeNonCropPolicy` (`non-crop-insurance.ts:415-453`); rate from `nonCropRateForAsset`.
- Scheduler/Night caller: `settleDueNonCropPremiums` through `src/farmbench/engine/finance/lending-night.ts:127` (imported at `:52`).
- Persisted state/invariants: `programsState.applications` policy records.
- Observation/alert: `get_non_crop_insurance`; premium notice `NON_CROP_PREMIUM_DUE` (`non-crop-insurance.ts:820-826`).
- Ledger/NAV: premium debits `insurance`, credits `cash` (`non-crop-insurance.ts:787-811`).
- Source symbol: `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level for rate authority.** Coverage amount and deductible are agent elections rather than catalog constants; that is a design choice, not a caller rate override. Runtime not re-probed.
