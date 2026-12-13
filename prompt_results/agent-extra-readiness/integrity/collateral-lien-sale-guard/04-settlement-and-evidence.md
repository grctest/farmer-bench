# Stage 8 - Evidence and settlement

Lens: does a fixed-seed year plus the lender harnesses show blocked sales and cash-moving
remedies, or are they advisory-only?

## Evidence available (no runtime probe)

**Guard is live (source-verified).**
`src/farmbench/engine/lender.ts#lienSaleGuard` is called with real asset ids at the outlets
listed in `02-sale-probe-and-lien-guard.md`, including the finished-good lot branch
(`tools/registry/markets.ts:752`), the elevator path (`engine/market-system.ts:1562`) and
machinery sales (`machinery.ts:1506`). Refusals return `SALE_REQUIRES_LIEN_RELEASE` instead of
settling.

**Remedy moves cash (source-verified).**
`engine/lender.ts:1113-1136` posts a balanced fee and syncs cash; the spread step-up is read at
`engine/finance/lending-night.ts:74-88`.

**Pledge/release pair is real.** `pledge_collateral` writes the marker; `release_lien` requires
a payoff and `pay_off_lien` posts a balanced repayment and syncs debt
(`finance-credit.ts:778-876`, `895-954`, `995-...`).

**Pending pledges settle.** `engine/finance.ts:859-875` turns a pending pledge into a real one
at disbursement.

## What the evidence does not settle

- Whether a pledged product lot can be sold (CL-01 - source says yes through the
  product-id guard).
- Whether the covenant fee actually fires in a season (CL-06 - only from day 306).
- Whether the covenant input reflects an actual sale (CL-03).
- The stale `LIEN_LOCK_MODE` readout (CL-04) and the machinery-only capex input (CL-05).

## Settlement

The lens's two core guarantees - pledged assets cannot be sold, covenant remedies change cash -
hold at the main outlets and in the Night remedy. The exceptions are a guard keyed to the wrong
id in one tool, and inputs that under- or mis-report.

**Runtime not re-probed.** No fixed-seed season was run in this re-run; the `--seed 1` evidence
stage is answered from source only.
