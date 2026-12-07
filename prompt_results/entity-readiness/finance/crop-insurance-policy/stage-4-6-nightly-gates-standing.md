# Crop insurance policy — Stages 4–6: Nightly life/deadlines, cross-instrument gates, reputation

Overall for this group: **Partially functional**. Billing and settlement are live; the covenant's activity test is too strict; the adjuster has no standing effect.

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 Nightly life/deadlines | none direct; notices | Night composer | `insuranceBillingNight`, `insuranceSettlementNight` | bills farmer-paid premium on `premiumDueDay` once per coverage year (`insurance-night.ts:66-126`); settles day 365 | `finance-system.ts#createFinanceSystem` | `premiumBilledYearIndex`, `settledYear`, `settledCents` | `INSURANCE_PREMIUM_DUE` notice (`insurance-night.ts:114-124`) | insurance debit / cash credit; cash debit / other_income credit | `insurance-night.ts:56-376` | source-verified |
| 5 Cross-instrument gates | `enroll_insurance`, lender covenant | `insurance_maintained` in `LENDER_COVENANTS` (`lender.ts:76-84`) | `cropPolicyActiveFor` | active only if coverage day, not settled, and `day <= premiumDueDay` (`insurance-engine.ts:31-48`) | `covenantsNight` (`lending-night.ts:178`) | policy `status`, `coverageYearIndex`, `coverageStartDay` | breach surfaces through covenant markers | n/a | `insurance-engine.ts:31-48,151-162`, `lender.ts:972` | source-verified |
| 6 Reputation/standing | none for insurance | n/a | `INSURANCE_ADJUSTER_SERVICE` | no standing change | n/a | `standingNeutral: true` (`insurance-engine.ts:76`) | status only | n/a | `insurance-engine.ts:66-89` | source-verified |

## Trace
- **Nightly life:** billing is idempotent via `premiumBilledYearIndex`; settlement is idempotent via `settledYear`. A cancelled policy still owes the enrolled-year premium (non-refundable, `insurance.ts:171-175`).
- **Cross-instrument:** the only real gate is the lender `insurance_maintained` covenant, which reads `cropPolicyActiveFor`. That helper requires `state.clock.day <= policy.premiumDueDay` (`insurance-engine.ts:40`), so from day 228 onward an otherwise in-force policy looks inactive to the covenant even though `cropPolicyCoversDay` still covers the year. That can manufacture a covenant breach after the premium is due.
- **Reputation:** the adjuster is deliberately standing-neutral; there is no reputation consequence for a fraudulent claim beyond the fine/denial.
- **Not verified:** inspection of the actual covenant input mapping in `covenantInputsFromState` (`lender.ts:928`).
