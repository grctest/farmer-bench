# Stage 3 — Pricing and settlement math

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.

## Where the price is actually computed

The prompt cites `creditDecision` and `borrowOperatingLine` as pricing the draw from prime and standing. **Neither does.** `creditDecision(rating, amountCents, product, prerequisites)` is an underwriting decision returning `{approved, product, amountCents, lagDays, reason?}` with no rate input or output (`credit.ts` `:385-484`). `borrowOperatingLine(state, amountCents, clock)` moves principal only (`finance.ts` `:274-312`). The only operating-line rate computation is in `interestAccrualNight`:

```ts
// src/farmbench/engine/finance/lending-night.ts:71-86
const stepUpPts = state.programsState?.funds?.['lender_spread_step_up_pts'] ?? 0;
const packageSpreadPts = lenderLineSpreadPts(state.programsState?.funds ?? {}, clock.yearIndex);
const standingFactor = lenderStandingTermFactor(state);
const lineRateBps = Math.round(
  (DEFAULT_PRIME_PCT +
    (creditRateSpreadPct(rating === 'D' ? 'C' : rating) +
      stepUpPts + packageSpreadPts) * standingFactor) * 100,
);
let next = accrueInterest(state, lineRateBps, 1, clock);
```

## Trace

| Element | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Rate inputs | persisted rating marker (`credit_rating:<x>`), `lender_spread_step_up_pts`, `lender_line_spread:<year>:pts`, lender reputation score | `credit.ts#creditRatingFromApplications` (`:583-601`), `lender.ts#lenderLineSpreadPts` (`:433-441`), `reputation.ts#getReputationScore` (`:150-155`) | source-verified |
| Rate formula | prime 8.0 + (rating spread + step-up + package spread) × standing factor, in bps | `finance/lending-night.ts#interestAccrualNight` (`:63-103`) | source-verified |
| Accrual | `interestCents = round(debtCents × annualRateBps × days / (10000 × 365))`, integer cents; posts `interest` debit / `accrued_interest` credit and `debtCents += interest` | `finance.ts#accrueInterest` (`:389-432`) | source-verified |
| Compounding | Interest is capitalized into `debtCents`, so each night's charge compounds | `finance.ts` (`:405-431`) | source-verified |
| Draw price | Draw itself has no rate/fee; interest begins the next Night on the outstanding balance | `finance.ts#borrowOperatingLine` (`:274-312`) | source-verified |
| Repayment | Pays min(request, debt, max(0,cash)); clears `accrued_interest` first, then `operating_loan` | `finance.ts#repayOperatingLine` (`:320-386`) | source-verified |
| Settlement at lien payoff | Pays only the `operating_loan` principal, leaves `accrued_interest`; `debtCents` reduced by the principal | `registry/finance-credit.ts#pay_off_lien` (`:1039-1100`), `finance.ts#syncDebt` (`:315-317`) | source-verified |
| Readout rate | `get_lender_status.recorded.rateBps = creditRateBps('operating_line', rating, 8)`; `get_credit_status.rateBps = creditRateBps(authoritativeProduct, …)` where `authoritativeProduct` is `equipment_term` or `government_direct` | `registry/finance.ts` (`:1424-1429`, `:1712-1716`) | source-verified |
| Bounded inputs | `creditRatePct` rejects non-finite/negative prime; `accrueInterest` returns unchanged at `debtCents <= 0` or rounded interest 0; product caps are finite | `credit.ts` (`:357-375`), `finance.ts` (`:395-403`), `credit.ts#CREDIT_PRODUCT_CAPS_CENTS` (`:97-109`) | source-verified |

## Worked source-derived arithmetic (no runtime)

At the neutral lender score 50 (`standingFactor = 1`, no step-up, no package spread) and rating B, the Night rate is `round((8.0 + 4.0) × 100) = 1200 bps`. On a fully drawn 5,000,000¢ line, the unrounded daily charge is `5,000,000 × 0.12 / 365 ≈ 1,643.84¢`; daily rounding plus capitalization over 365 days compounds to about `5,000,000 × ((1 + 0.12/365)^365 − 1) ≈ 637,000¢` of interest. This is arithmetic on published constants, not a measured season outcome.

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| The charged rate is persisted-state-derived | rating, step-up, package spread and reputation are all fields of `FarmState` | source-verified |
| The readout rate equals the charged rate | **No** — the readout omits step-up, package spread and standing factor; `get_credit_status` doesn't publish a line rate at all | source-verified |
| A caller can set the rate | **No** — `rateBps`/`primePct`/`baseRateBps` are echoed as ignored on the line tools; the borrow schema does not admit them | source-verified |
| The calibrated commercial operating band prices the line | **No** — `CALIBRATED_LENDERS.commercialOperating` has no caller | source-verified |
| Settlement posts exactly once | Repayment is a single posting; `pay_off_lien` is idempotent per collateral id via the payoff artifact | source-verified |

## Findings

- **OLC-03** (Medium) — published line rate ≠ charged line rate.
- **OLC-07** (Medium) — calibrated commercial operating lender table is dead; charged spread exceeds the published band.
- **OLC-13** (Low) — prompt-cited pricing symbols do not price.

## Stage verdict

**Partially functional.** The charge itself is live, integer-cent and state-derived; the disclosed price and the calibrated price authority diverge from it.
