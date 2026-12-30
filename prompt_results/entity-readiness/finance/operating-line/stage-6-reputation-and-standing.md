# Stage 6 — Reputation and standing

## Scope

Verify `COUNTERPARTY`, `reputationPriceMultiplier`/`reputationTermsMultiplier`/
`reputationServiceFeeMultiplier` and `recordDefaultReputation` change the terms from
persisted standing rather than a caller label, and that a default is remembered. Seed `1`,
ruleset `realism_v1`, opening `standard`, horizon 365 days. Evidence class:
`source-verified` only.

## Standing wiring

- Lender standing key is `LENDER_REPUTATION_KEY = 'lender'`
  (`src/farmbench/engine/reputation.ts`); it is not inside `COUNTERPARTY`, so it is created
  on first write (default score 50). `COUNTERPARTY` carries the other buyer/lessor/regulator
  keys.
- `reputationTermsMultiplier(score) = round((0.9 + score/500) * 1000) / 1000` (neutral 50
  → 1.0, range 0.9–1.1). `reputationPriceMultiplier` is `0.95 + score/1000` (0.95–1.05).
  `reputationServiceFeeMultiplier = 2 - reputationPriceMultiplier`.
- `lenderStandingTermFactor(state) = round((2 - reputationTermsMultiplier(score)) * 1000) /
  1000` → 1.0 at neutral, 1.1 at score 0, 0.9 at score 100. It reads persisted reputation
  only; no caller label.
- The factor is consumed in:
  - `operatingLineRateBps` (spread scaling) — **inert because of the band clamp (`OL-11`)**
  - `issueTermLoan` (`annualInterestBps × factor`) — live for term loans
  - `get_credit_status.lenderStandingFactor` (published)
- Default memory: `recordLoanDefaultConsequences` → `applyCreditRatingEvent('defaulted_loan')`
  + `recordDefaultReputation` (`-25` or `-30` points on `'lender'`, reason includes
  `'default'` so `defaults` increments) → `adjustReputation` bounded to 0..100. Called from
  term-loan default servicing and from `checkLenderCovenants`' cure-day default.
- Positive memory: full operating-line payoff adds +3 once per crop year
  (`recordOperatingLinePayoffCredit`, key `lender_repaid_full:<year>`).
- Note: the market/hedge counterparty hits (`reputationPriceMultiplier`) and fixture
  `reputationServiceFeeMultiplier` are not wired into the operating line; the line uses the
  terms multiplier only.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_credit_status` publishes `lenderStandingScore` and `lenderStandingFactor` |
| Reachable | pass | `recordLoanDefaultConsequences` reachable through term-loan default and covenant default |
| Executed | pass (source) | `adjustReputation` writes persisted `reputation.counterparties.lender` |
| Effective | **fail (line)** | the applied factor is clamped out of the charged rate (`OL-11`); it is effective on term loans |
| Observable | partial | factor/score published; effect not reflected in `lineRateBps` |
| Settled / durable | pass | reputation state persists; year-boundary independent; quotas once per year |
| Repeatable | pass | bounded scoring; +3 payoff credit keyed per year |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `get_credit_status`, `get_lender_status` (reads); `repay_term_loan`/covenant default path (writes) |
| Engine | `src/farmbench/engine/reputation.ts#adjustReputation`, `#recordDefaultReputation`, `#reputationTermsMultiplier`, `#REPUTATION_TRUSTED_MIN_SCORE`; `src/farmbench/engine/credit.ts#lenderStandingTermFactor` |
| Night caller | `checkLenderCovenants` default branch; `serviceDueTermLoans` inside `interestAccrualNight` |
| Persisted state | `reputation.counterparties.lender = { score, defaults, violations, lastUpdateYearIndex, lastUpdateDay, lastReason }` |
| Invariants | reputation score bounded 0..100 by `adjustReputation`; `assertStateInvariants` validates reputation shape |
| Observation / alert | factor and score in `get_credit_status`; notices `COVENANT_DEFAULT` |
| Ledger / NAV | reputation is not valued into NAV (documented); no posting |
| Evidence class | `source-verified` |

## Findings

- **OL-11 (High, cross-ref)** — since `operatingLineRateBps` is clamped to 875 bps,
  `lenderStandingTermFactor` does not change the operating line's charged interest. This
  partially re-opens the previously resolved `OL-02/TL-02` for the operating line.
- **OL-19 (Low, cross-ref)** — the what-if rate in `get_lender_status` ignores standing.

## What this stage cannot claim

No dispatcher probe was run. Reputation writes are source-traced only.
