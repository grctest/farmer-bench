# Stage 1: Policy authority

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `enroll_insurance` accepts `action=cancel|renew`; `get_insurance_status` reads policies | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Reachable | Active policy for the crop and year | `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor` (`:36`) |
| Executed | APH, price, premium, subsidy and deadlines derive from `RMA_CROP_PROFILES` | `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` |
| Effective | `indemnityCentsFromPolicy` reads the persisted policy | `insurance-engine.ts:371` |
| Observable | Policy status, totals and decoded non-crop policies reported | `lat.md/information-programs.md#Insurance` |
| Settled | Premium billed once per coverage year | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` |
| Repeatable | Year-scoped policy; renewal stamps coverage day | `insurance-engine.ts#cropPolicyCoversDay` |

## Trace and notes

- Caller amounts/dates are ignored at the claim tools (`lat.md/information-programs.md#Insurance`).
- Cancellation is refused once a current-year claim is filed and does not refund the premium.

Findings: none.
