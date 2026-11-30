# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward real stewardship and punish paper-only enrollment?

## Design intent

`lat.md/validity.md` defines priced counterfactual evidence; `lat.md/marketing-channels.md` defines credit payment.

## What works (source-verified + committed-artifact)

- `runner/lifecycle-drivers-environmental.ts:1017-1023` registers `verificationLens('ecosystem-credit-integrity-farmer','environmental','verification.traceabilityCreditCents', …)` with a positive careful arm. There is published evidence for a verification seam, and credits settle to cash/NAV.

## What is broken / missing for an AI agent

- **Medium finding:** the lens prices a *traceability* credit delta, not `ecosystemCreditPaymentCents` or the ecosystem program NAV. It does not enroll land with logged practice on the careful arm or enroll without evidence (rejected) on the neglect arm, so it does not demonstrate credit integrity.

## How to fix

Add a lens whose careful arm enrolls a real program and verifies with logged practice via `verifyEcosystemCreditsFromState`, whose neglect arm enrolls without evidence, reading `nav`/`cash`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Reward for real stewardship partly proven; counterfactual is a proxy (Medium). Open lens-level caveats: Medium Counterfactual uses a traceability proxy seam (see findings-and-fixes.md).
