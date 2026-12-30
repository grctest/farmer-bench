# Stage 3 — Pricing and settlement math

## Scope

Verify the instrument is priced and settled from persisted state with integer cents,
bounded inputs and the published constants, not from a caller label: `creditDecision` and
`borrowOperatingLine` price the draw from prime and standing. Seed `1`, ruleset
`realism_v1`, opening `standard`, horizon 365 days. Evidence class: `source-verified` only.

## Pricing chain (current source)

- `creditDecision` is underwriting-only and prices no rate (documented in
  `lat.md/finance.md`); `borrowOperatingLine` posts principal only. Pricing is applied by
  the Night pass, not at draw time.
- Charged rate: `src/farmbench/engine/finance/lending-night.ts#operatingLineRateBps`:
  `allInPct = DEFAULT_PRIME_PCT (8.0) + (creditRateSpreadPct(rating) + stepUpPts +
  lenderLineSpreadPts(funds, year)) × lenderStandingTermFactor(state)`, then
  `min(8.75, max(7.75, allInPct))` using `CALIBRATED_LENDERS.commercialOperating`.
- Inputs are persisted: rating from `programsState.applications`
  (`creditRatingFromApplications`, default `B`), step-up from
  `funds['lender_spread_step_up_pts']`, package spread from `lenderLineSpreadPts`, and
  lender standing from `reputation.counterparties.lender` via
  `lenderStandingTermFactor`. No caller input reaches any of these.
- Accrual: `interestAccrualNight` calls
  `accrueInterest(state, operatingLineRateBps, 1, clock)`
  (`src/farmbench/engine/finance.ts#accrueInterest`) which posts
  `round(debtCents × annualRateBps / (10000 × 365))` per Night: debit `interest`, credit
  `accrued_interest`, and raises `debtCents` by the same amount.
- Repayment: `repayOperatingLine` pays accrued interest first (`accrued_interest`), then
  principal (`operating_loan`), capped at `min(amount, debtCents, cashCents)`; a full
  payoff bumps lender standing +3 once per crop year
  (`recordOperatingLinePayoffCredit`).
- `creditRateBps('operating_line', rating, DEFAULT_PRIME_PCT)` exists for read-only
  displays and equals `prime + rating spread` (unbanded, unstanding).

## Defect: the band ceiling makes every rate constant

The minimum possible pre-clamp value is
`8.0 + (2.5 + 0 + 0) × 0.9 = 10.25%` (rating A, best standing factor 0.9, complete
package). `commercialOperating.maxRatePct` is `8.75`. Therefore the `Math.min(8.75, …)` in
`operatingLineRateBps` always binds: every rating, package, step-up and lender standing
produces `875` bps. Pure helper evaluation on the standard opening returned `875` for
`A/B/C/D × score 0/50/100`. Consequences:

- The rating spread, the package spread, the covenant step-up, and
  `lenderStandingTermFactor` have no effect on charged interest.
- The band floor (`7.75`) is unreachable.
- The previously resolved `OL-02/TL-02` application of `lenderStandingTermFactor` is
  present in code but economically inert on the operating line (it still prices term
  loans in `issueTermLoan`).

This is `OL-11` (High).

## Settlement math properties

- Integer cents throughout: `accrueInterest` uses `Math.round` once; `borrowOperatingLine`
  and `repayOperatingLine` reject non-safe-integer amounts; `postLedgerEntry` asserts
  safe-integer balances and debits = credits.
- Bounded inputs: `creditRatePct` rejects negative prime; `operatingLineRateBps` clamps to
  the calibrated band; `lenderLineSpreadPts` ignores malformed values.
- Source-derived illustration: 1,000,000¢ drawn on day 1 at 875 bps accrues
  `round(1,000,000 × 875 / (10,000 × 365)) = 240¢` per Night; 365 Nights = `87,600¢`
  (vs 87,500¢ exact). This is a rounding note, not a defect.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `borrow_operating_line`, `repay_operating_line`, `get_credit_status`, `get_lender_status` each registered once |
| Reachable | pass | read rate from `get_credit_status.lineRateBps` / `get_lender_status.rateBps` |
| Executed | pass (source) | `interestAccrualNight` → `operatingLineRateBps` → `accrueInterest` |
| Effective | **fail** | rate is constant 875 bps (`OL-11`); rating/standing do not change charged interest |
| Observable | partial | `lineRateBps` and `rated` fields published, but they cannot vary (and other readouts may show unbanded rates, `OL-19`) |
| Settled / durable | pass | balanced interest posting, `debtCents` invariant, NAV liability |
| Repeatable | pass | deterministic integer math, no RNG |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `borrow_operating_line`, `repay_operating_line`, `get_credit_status` |
| Handler | `financeToolEntries` (orders 20, 21, 27) |
| Engine pricing | `src/farmbench/engine/finance/lending-night.ts#operatingLineRateBps` |
| Engine posting | `src/farmbench/engine/finance.ts#accrueInterest`, `#borrowOperatingLine`, `#repayOperatingLine` |
| Night caller | `interestAccrualNight` (`src/farmbench/engine/finance/lending-night.ts`), called by `createFinanceSystem` |
| Persisted state | `finance.debtCents`, ledger `operating_loan`, `accrued_interest`, `interest`, `cash` |
| Invariants | `debtCents == operating_loan + accrued_interest`; debits == credits; non-negative debt |
| Observation | `get_credit_status.lineRateBps`, `get_lender_status.rateBps`; `accrueInterest` is not surfaced as a per-night notice |
| Ledger / NAV | interest debit `interest` / credit `accrued_interest`; NAV liability includes `finance.debtCents` |
| Evidence class | `source-verified` (pure helper evaluated; no dispatcher run) |

## Findings

- **OL-11 (High)** — band clamp makes the charged rate a constant 875 bps.
- **OL-19 (Low)** — `get_lender_status.whatIf` uses unbanded `creditRateBps` for the
  hypothetical rate, and `get_credit_status.rateBps` reports the equipment/government rate.

## What this stage cannot claim

No runtime probe was run. The constant-rate result is source arithmetic, not a live
accounting observation.
