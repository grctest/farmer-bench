# Stage 6 — Reputation and standing

## Scope

Verify `COUNTERPARTY`, `reputationPriceMultiplier`/`reputationTermsMultiplier`/
`reputationServiceFeeMultiplier` and `recordDefaultReputation` change the terms from
persisted standing rather than a caller label, and that a default is remembered.

## What the source does

| Element | Symbol | Effect on the term loan |
|---|---|---|
| Standing key | `src/farmbench/engine/reputation.ts#LENDER_REPUTATION_KEY` (`'lender'`) | read by `get_credit_status.lenderStandingScore` and `lenderStandingTermFactor` |
| Terms multiplier | `#reputationTermsMultiplier(score)` = `round(0.9 + score/500, 3)` | neutral 50 → 1.0; 0 → 0.9; 100 → 1.1 |
| Term factor | `src/farmbench/engine/credit.ts#lenderStandingTermFactor(state)` = `round(2 − termsMultiplier, 3)` | neutral 1.0; 0 → 1.1; 100 → 0.9 |
| Application | `src/farmbench/engine/finance.ts#issueTermLoan` | scale `annualInterestBps` by `lenderStandingTermFactor` at issue, persisted on the loan |
| Default memory | `recordLoanDefaultConsequences` → `applyCreditRatingEvent('defaulted_loan')` + `recordDefaultReputation(state, 'lender', lostCents)` | rating +1 tier (C→D), lender score −25 (or −30 if `lostCents > 100_000`), persisted in `programsState.applications` and `reputation.counterparties` |
| Price / service multipliers | `reputationPriceMultiplier`, `reputationServiceFeeMultiplier` | used by sale/service pricing, not by the term loan |

Caller-supplied scores are not accepted; `get_credit_status` only computes the reading.
`recordDefaultReputation` is called from `serviceDueTermLoans` and from the covenant
default branch, so a default is remembered across the run and across a save/load
(standing round-trip is pinned by `assertStandingReloadRoundTrip`).

`applyCreditRatingEvent('defaulted_loan')` moves the rating one tier down; a `D` rating
then makes `creditProductAvailable` return `NO_NEW_CREDIT` and `creditDecision` is not
reached, so the default is genuinely carried into the next request.

### Gaps

- **TL-16 (Low)** — `COUNTERPARTY` (`src/farmbench/engine/reputation.ts`) has no `lender`
  member, even though `LENDER_REPUTATION_KEY = 'lender'` and `createReputationState`
  seeds `Object.values(COUNTERPARTY)`. The lender record is created lazily by
  `getCounterpartyReputation` with the neutral default, so behaviour is currently
  correct but the key is outside the single registry.
- **TL-11 (Medium)** — the persisted standing factor is applied at issuance, but
  `get_credit_status.rateBps` does not display it, so the only quote the agent sees is
  not the rate it will be charged.
- **TL-17 (Low)** — standing multiplies the base rate; the calibrated equipment-term
  band that is supposed to bound it is never applied.

## Complete trace

| Element | Detail |
|---|---|
| Public tool | `get_credit_status` (reads score/factor), `request_credit` (uses standing at issue) |
| Registration / availability | `financeToolEntries` / `financeCreditToolEntries` |
| Handler | `get_credit_status` reads `getReputationScore(state, LENDER_REPUTATION_KEY)`; `issueTermLoan` reads it via `lenderStandingTermFactor` |
| Engine mutation | `issueTermLoan` rewrites the loan bps; `serviceDueTermLoans`/covenant default call `recordLoanDefaultConsequences` |
| Night caller | `serviceDueTermLoans` (loan default), `checkLenderCovenants` (covenant default) |
| Persisted state | `reputation.counterparties.lender`, `programsState.applications` (`credit_rating:<band>`), `finance.defaultedLoanId`, `funds['term_loan_default_settled:<id>']` |
| Observation / alert | `get_credit_status.lenderStandingScore/lenderStandingFactor`; `defaultedLoanId`; `COVENANT_DEFAULT` |
| Ledger / NAV | no ledger entry for reputation; ratings do not enter NAV |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | standing fields on `get_credit_status`; default marker visible |
| Reachable | pass | default occurs whenever a due term loan cannot be covered |
| Executed | pass (source) | `lenderStandingTermFactor` used in `issueTermLoan`; `recordDefaultReputation` called |
| Effective | pass | score 0 vs 100 changes issued `annualInterestBps` by ±10%; default drops rating and lender score |
| Observable | partial | score/factor published, but the quoted rate omits it (`TL-11`) |
| Settled / durable | pass | reputation and rating survive state round-trip (invariant) |
| Repeatable | pass | default is one-shot per loan via marker; second default cannot double-charge |

## What this stage cannot claim

No run was executed, so the personality outcome ("better standing earns better terms")
is proven only algebraically from the multipliers and their call sites.
