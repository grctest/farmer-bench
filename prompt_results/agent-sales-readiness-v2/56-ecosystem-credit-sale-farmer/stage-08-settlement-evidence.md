# Stage 8 - Settlement and evidence: does the value land?

## Source-traced value flow

1. Enrolment: `professional_fees` debit / `cash` credit for the registry fee (`advanced-systems.ts:1995-2020`).
2. Verification: record becomes `verified` with `creditsIssued` and `settlementQuoteCents` (`ecosystem-markets.ts:369-406`, `:501-579`).
3. Sale (manual or auto): `cash` debit / `other_income` credit for the payment (`advanced-systems.ts:2185-2200`; `ecosystem-markets.ts:697-710`; `financial-lifecycle.ts:264-285`).
4. NAV: verified unsettled credits enter the `ecosystemCredits` bucket (`scoring.ts:227`).
5. Expiry: record becomes `expired`; clawback remains preview-only.

The value lands in cash and NAV; it is not notice-only. Buyer standing is never touched because the ecosystem sale has no counterparty in state.

## Fixed-seed evidence

The prompt asks for a `--seed 1` 365-day probe. This batch is source-only, so no probe was run and no observed transcript is claimed; runtime is **not re-probed**. A reproducible probe would be: seed 1, enrol a short-term programme (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`), file the required operations, verify with evidence, then compare `settle_ecosystem_credits` against letting the record expire (both auto sweeps), checking the ledger for exactly one payment, and reading `get_ecosystem_markets` totals.

## Assessment

Payment and expiry are real and once-guarded by the `note`. The clawback leg is missing (F1), the settled-record re-verification case can lose later payments (F2), and the read tool overstates NAV after settlement (F4).
