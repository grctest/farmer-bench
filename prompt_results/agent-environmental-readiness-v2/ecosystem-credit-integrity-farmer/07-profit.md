# Stage 7 — Profit

Question: does a fixed-seed year reward real stewardship and punish paper-only enrollment?

## What works

- **source-verified** credits pay real cash only after state-backed verification and settle once, and paper-only enrollment earns nothing while tying up the field-year; a verified record also enters NAV before settlement. So stewardship is rewarded more than paper.

## Gaps

- **committed-artifact** the prompt notes the counterfactual is a traceability proxy; **source-verified**
  no lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  pairs "verified practice" vs "paper enrollment". The reward claim is inferred from code paths.
- Short-term contracts (one year) can be verified with minimal field work, so "real stewardship" may be shallow in practice.
- A verified record's payment is capped by program price, and the registry fee can eat much of a small record.

## Fix

- Add a `ecosystem_verified`/`ecosystem_paper` lens with a one-year contract, a NAV metric and a multi-day horizon; publish payment, fee and clawback deltas.
