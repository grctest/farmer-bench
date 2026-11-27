# Stage 2 — Opening and eligibility (crop insurance)

Verdict: **pass** — enrollment checks crop/coverage/deadline/uniqueness, stores a unique policy id, and never posts cash at opening (premium bills once at night). Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Crop must be in `RMA_CROP_PROFILES` | source-verified | `insurance.ts:71-77` | pass |
| Coverage limited to 65/75/80/85 | source-verified | `insurance.ts:79-87` | pass |
| Sales-closing deadline gate | source-verified | `insurance.ts:89-97` (`DEADLINE_PASSED`) | pass |
| Unique `policyId`, `ALREADY_FILED` on duplicate | source-verified | `insurance.ts:103-110` | pass |
| Premium from catalog, not caller | source-verified | `insurance.ts:127-143` (`rmaInsurancePremiumCents`) | pass |
| Rejected opening posts nothing | source-verified | all rejection arms return unchanged `state` | pass |

## Full trace

- **Public tool/action + schema:** `enroll_insurance` / `enroll`; phase M/A/E; generated schema.
- **Registration/availability:** one entry, order 23.
- **Handler:** `insurance.ts#enroll_insurance:66-165` — `createInsurancePolicy` with catalog APH/price/premium and `RMA_INSURANCE_DEADLINES`.
- **Engine mutation:** `state.insurance.policies` append only; no cash at open.
- **Scheduler/Night:** `insuranceBillingNight` posts farmer-paid premium on `premiumDueDay` (day 200).
- **Persisted state/invariants:** policy id uniqueness; `settledYear`/`settledCents` guard double pay.
- **Observation/alert:** `DEADLINE_PASSED` is specific and non-destructive.
- **Ledger/NAV:** premium posted once at night (`insurance-night.ts:79-100`), not at enrollment.
- **Fix refs:** none blocking.
