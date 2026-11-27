# Stage 5 — Ecosystem credits

Verdict: **Fully supported by source** (verified against current source; shared with the credit-stacking audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment` — one entry each (source-verified) |
| Reachable | Pass | Field/practice eligibility, catalog program, registry fee (source-verified) |
| Executed | Pass | `verifyEcosystemCreditsFromState` called at `advanced-systems.ts:1557`; settle at `:1596` (source-verified) |
| Effective | Pass | `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:563`) price from catalog; `debit cash / credit other_income` posting (source-verified) |
| Observable/recoverable | Pass | `get_ecosystem_markets` and `ecosystemPendingClawbackCents` (`advanced-systems.ts:254`) (source-verified) |
| Settled/durable | Pass | `note:'credits settled'` one-time guard; `ecosystemCreditsNavCents` in `scoring.ts` (source-verified) |
| Repeatable/economical | Pass | `enroll_ecosystem_market_season` gives a 1-year contract inside the horizon; expiry via `compliance.ts:250` (source-verified) |

## Trace

State-bound evidence gates the live verify handler; `verifyEcosystemCreditsForYear` dedupes once per program-year; `ecosystemPermanenceClawback` (`ecosystem-markets.ts:586`) charges double on an early permanence breach and the cancellation handler posts a real fine. `expireEcosystemRecordsForState` (`:477`) is called from `compliance.ts#sweepComplianceFilings`, and `ecosystemCreditsNavCents` (`:391`) has live scoring callers. The audit does not re-assert the credit-stacking integrity findings here; see `../ecosystem-credit-stacking-farmer/`. No runtime probe was run.
