# Stage 4 — Nightly life and deadlines (crop insurance)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Premium billing | `insuranceBillingNight` on `premiumDueDay`, current coverage year, once via `premiumBilledYearIndex` | Pass |
| Farmer-paid share only | `insuranceSubsidyCents(premiumCents, subsidyPct)` posted debit `insurance` / credit `cash` | Pass |
| Settlement | `insuranceSettlementNight` only on day 365; skips settled or other-year policies | Pass |
| Notice | `INSURANCE_PREMIUM_DUE` notice with policy id | Pass |
| Missed deadline | Claim blocked → `INSURANCE_CLAIM_BLOCKED` + denial notice; policy settled at 0, non-destructive | Pass |
| Non-refundable cancellation | `action=cancel` refunds nothing and blocks later claims for the year | Pass |

Trace: `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`, `#insuranceSettlementNight`; deadlines from `#policyDeadlineDay`/`RMA_DEADLINES`.

Note: premium billing posts even when cash is short, which can drive cash negative and trigger the Night operating-line sweep; this is an obligation, not a mint, but the resulting auto-draw is silent (shared TERM-C seam).
