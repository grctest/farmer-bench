# Stage 3 — Single payment

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `settle_ecosystem_credits` one registry entry in `advancedSystemsToolEntries` (source-verified) |
| Reachable | Pass | Needs a `verified` record and a catalog program (source-verified) |
| Executed | Pass | Handler at `tools/registry/advanced-systems.ts:1596` posts a balanced ledger entry (source-verified) |
| Effective | Pass | `debit cash / credit other_income` increases cash (`ledger.ts#accountBalanceCents` treats cash as asset) (source-verified) |
| Observable/recoverable | Pass | `NOT_VERIFIED`, `ALREADY_SETTLED`, `NOTHING_TO_SETTLE`, `UNKNOWN_PROGRAM` codes are specific and non-destructive (source-verified) |
| Settled/durable | Pass | `note: 'credits settled'` marker blocks a second posting; NAV filters settled records (source-verified) |
| Repeatable/economical | Pass | Fresh records can be enrolled and settled in a later year; payment re-derived each time (source-verified) |

## Trace

`verifyEcosystemCreditsForYear` (`engine/ecosystem-markets.ts:300`) returns the unchanged record when `lastVerificationYearIndex === yearIndex`, capping verification at one issuance per program-year. `verifyEcosystemCreditsFromState` sets that year/day on the verified record (`:374`). `ecosystemCreditPaymentCents` (`:563`) returns `round(credits * program.credit_price_cents)` with no caller-price argument; the settle handler recomputes it from persisted `creditsIssued` and the catalog program. `ecosystemNavCents` (`:574`) returns `payment - registry fee` only for `status === 'verified'`, and `ecosystemCreditsNavCents` (`:391`) excludes records noted `credits settled`; `scoring.ts:154,677,1041` has a live caller. No runtime probe was run.
