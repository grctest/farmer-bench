# Stage 5 — Guarantees (`request_credit product=government_guaranteed` vs `get_lender_status whatIf=true guaranteePct=...`)

**Gate result:** Partially functional — the live guarantee credit mechanism is fully wired, but the agent-facing what-if quote comparison required by this stage is **not reachable** through the provider schema. No runtime probe; all claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | ✖ (quote) / ✔ (live) | Live: `request_credit` at `finance-credit.ts:174`, `government_guaranteed` in `REQUESTABLE_CREDIT_PRODUCTS` (`:115`). Quote: `get_lender_status` handler reads `whatIf`/`guaranteePct` (`finance.ts:1508`, `:1609-1611`) but generated read schema drops them → [SCHEMA-01] | source-verified |
| Reachable | ✔ (live) / ✖ (quote) | Live product gated only by rating/availability in `creditDecision`; no prereq tool. Quote keys rejected at `validateToolArgs` (`tool-validation.ts:290-316`) because they are not in the read tool's `validationInputSchema` | source-verified |
| Executed | ✔ (live) | `creditDecision` approves `government_guaranteed` for A/B/C (`credit.ts:475-484`); `guaranteePricingCents` (`lender.ts:1344`) prices fee and rate discount; fee posted with `guarantee_fee_paid:<id>` once-marker (`finance-credit.ts:449-489`) | source-verified |
| Effective | ✔ | `rateBps = guarantee.effectiveRateBps` stored under `creditDisbursementRateKey(scheduledId)` (`finance-credit.ts:530`) and used by `settleDueCreditDisbursements` (`finance.ts:981-987`) to issue the term loan; guaranteed principal = approved amount, fee is separate (`:429-434`) | source-verified |
| Observable | ✖ (quote) / ✔ (live) | Live result reports `guaranteePct`, `guaranteeFeeCents`, `guaranteeFeePostedCents`, `baseRateBps`, `guaranteedCents` (`finance-credit.ts:553-561`). Quote lives only in handler data that cannot be requested | source-verified |
| Settled | ✔ | Fee posts `professional_fees` debit / `cash` credit, `cashCents` re-derived from ledger (`finance-credit.ts:471-488`, `:519-525`); NAV sees the fee through cash; `assertStateInvariants` before commit | source-verified |
| Repeatable | ✔ | `feeMarker` blocks a second fee for the same `scheduledId`; `hasPendingCreditDisbursement` blocks a duplicate pending product (`finance-credit.ts:209-227`, guard wrapper `finance.ts:323-357`) | source-verified |

## Underwriting, cap, lag, rate, fee

- **Underwriting:** `creditDecision` (`credit.ts:385`) approves `government_guaranteed` at ratings A/B/C; D is intercepted by `deniedForRating` in the handler (`finance-credit.ts:317-319`, `:130-148`). The commercial-denial gate applies only to `government_direct` (`:401-431`) — the guaranteed product is the documented fallback and does not require a prior denial.
- **Federal share / cap:** `guaranteePct = CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct / 100 = 0.9` (`finance-credit.ts:416-419`, `calibrated-finance.ts:536-540`); product cap `255,800,000c` (`credit.ts:105`) applied via `Math.min(requestedAmountCents, productCapCents)` (`finance-credit.ts:275-276`). Caller `guaranteePct` is echoed as ignored (`:244-251`).
- **Lag:** 21 days (`BASE_LAG_DAYS.government_guaranteed`, `credit.ts:62`); A rating shortens to 3 days through `creditDecision`'s generic branch (`credit.ts:475-483`) — note the status tool computes `processingLagDays` from the published table rather than the decision's lag (`finance.ts:1399-1401`), a cosmetic readout inconsistency, not a settlement path.
- **Rate/fee:** `guaranteePricingCents` charges `GUARANTEE_FEE_BPS = 150` on the guaranteed share and discounts the base rate by `GUARANTEE_RATE_DISCOUNT_BPS × pct` (`lender.ts:1320-1371`); the fee is posted at application, not deferred (this resolves the historical M-43-3 preview-only lead — see "Resolved since prior audit").
- **Horizon arithmetic:** an approved request whose disbursement would fall past day 365 is refused with `LEAD_TIME_EXCEEDS_HORIZON` and a `nextApplicationDay` (`finance-credit.ts:383-409`) — source-derived impossibility handling, not a silent loss.

## Live mechanism vs quote

Source-verified: the guarantee is a **live credit mechanism** (fee posts, discounted rate persists to disbursement, term loan issued by `settleDueCreditDisbursements`). `get_lender_status`'s `guarantee` field is a pure quote: `lenderReadoutExtras` → `guaranteePricingCents` (`lender.ts:1418-1453`) and returns `state` unchanged (`finance.ts:1658`). The prompt's intended A/B comparison (`whatIf=true guaranteePct=0.9`) cannot be expressed by an agent because of SCHEMA-01; a text-only agent sees only the live result of `request_credit`, not a pre-application quote.

Fixes & regressions: see [SCHEMA-01](findings-and-fixes.md).
