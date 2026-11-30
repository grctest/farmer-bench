# Stage 3 — Accrual

Question: do credits accrue and pay from real acres?

## Design intent

`lat.md/marketing-channels.md` defines the per-acre-year credit rate and payment.

## What works (source-verified)

- `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`ecosystem-markets.ts:26`) and `ecosystemCreditUnits` (`:111`) compute units from enrolled acres, program kind, contract years and measurement uncertainty; `ecosystemCreditPaymentCents` (`:567`) is the single payment authority. `settle_ecosystem_credits` (`advanced-systems.ts:1752`) books the payment as other income.

## What is broken / missing for an AI agent

- No accrual defect remains. The generic verify helper can use a multi-year base (stage 4), which changes the accrued amount before payment.

## How to fix

Align the verify base with the one-year horizon (finding 4); keep the single payment authority.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR (:33) and ecosystemCreditUnits (:118) accrue from real acres and pay.
