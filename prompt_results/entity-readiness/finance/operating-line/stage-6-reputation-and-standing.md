# Stage 6 — Reputation and standing

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.

## Standing authority

The lender is **not** in the `COUNTERPARTY` table (`reputation.ts` `:16-40`); it has its own key `LENDER_REPUTATION_KEY = 'lender'` (`:74`), deliberately not pre-seeded, so an untouched farm reads the neutral 50 (`defaultCounterpartyReputation`, `:124-133`).

| Element | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Score read/write | `getReputationScore(state,'lender')`, `adjustReputation` clamped 0..100 | `reputation.ts` (`:150-155`, `:196-249`) | source-verified |
| Terms multiplier | `reputationTermsMultiplier(score) = round((0.9 + score/500)×1000)/1000`, 0.9..1.1, neutral 1.0 at 50 | `reputation.ts` (`:109-111`) | source-verified |
| Line use of standing | `lenderStandingTermFactor = 2 − termsMultiplier` multiplies the **spread** (not prime) in `interestAccrualNight` | `credit.ts` (`:902-905`), `finance/lending-night.ts` (`:77-85`) | source-verified |
| Term-loan use of standing | `issueTermLoan` multiplies the whole `annualInterestBps` by the standing factor | `finance.ts#issueTermLoan` (`:434-496`) | source-verified |
| Default memory | `recordDefaultReputation` applies −25 (−30 if lost > 100,000¢), reason `'forward contract defaulted'`, and increments the `defaults` counter | `reputation.ts` (`:262-274`) | source-verified |
| Rating memory | `applyCreditRatingEvent` persists `credit_rating:<A|B|C|D>`; the line rate reads it each Night | `credit.ts` (`:637-658`) | source-verified |
| Positive lender event | **None** — `LENDER_REPUTATION_KEY` appears only in reads and default writes (`registry/finance.ts` `:143/:1472`, `credit.ts` `:13/:253/:670/:903`) | grep across `src/` | source-verified |
| Price multiplier (other counterparties) | `reputationPriceMultiplier(score) = round((0.95 + score/1000)×1000)/1000`; `reputationServiceFeeMultiplier = 2 − priceMultiplier` | `reputation.ts` (`:103-121`) | source-verified |
| Caller-supplied standing | Rejected: `borrow_operating_line` has no standing argument; `get_credit_status` publishes the engine-derived score/factor | `registry/finance.ts` (`:1470-1474`) | source-verified |

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| Standing changes line terms from persisted state | Yes, through the Night rate formula; pinned by `tests/standing-pricing.test.ts` (`:265-285`, committed test, not run here) | source-verified / committed-artifact |
| A default is remembered | Yes — score hit + `defaults` counter + rating marker | source-verified |
| Standing can recover | **No** positive event exists for the lender key | source-verified |
| The line and term loans apply standing identically | **No** — spread-only vs whole-rate | source-verified |
| A caller can set standing | No | source-verified |

## Findings

- **OLC-14** (Low) — lender standing has no positive recovery path.
- **OLC-03** (Medium) shares the same root: the standing-adjusted rate is not published.

## Stage verdict

**Partially functional.** Standing is persisted, bounded, applied to real terms and remembered after default; it is one-way and applied inconsistently between the line and term loans.
