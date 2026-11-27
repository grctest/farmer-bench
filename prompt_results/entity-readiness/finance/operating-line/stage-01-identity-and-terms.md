# Stage 1 — Identity and terms (operating line)

Verdict: **partial** — terms are state-derived and caller-proof; the read tool under-discloses them. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `DEFAULT_PRIME_PCT = 8.0` exists | source-verified | `src/farmbench/engine/credit.ts:634` | pass |
| `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` exists | source-verified | `src/farmbench/engine/credit.ts:74` | pass |
| Draw rate derives from prime + rating spread | source-verified | `credit.ts#creditRatePct:183`, `credit.ts#creditRateSpreadPct:174` | pass |
| `get_credit_status` one registry entry, phase `*` | source-verified | `tools/registry/finance.ts:838` | pass |
| Caller `rating`/`product`/`amount` ignored unless `whatIf` | source-verified | `finance.ts:876-899` | pass |
| Cited `requestEmergencyMicro` symbol | source-verified | 0 hits in `src` | **fail (F-05)** |
| Status tool exposes prime/rate/collateral/next-due | source-verified | `finance.ts:911-925` | **fail (F-03)** |

## Full trace

- **Public tool/action + schema:** `get_credit_status` / `get_credit`; phase `*`; generated closed schema from `tools/registry.ts#fallbackInputSchema` via `input-schema-fallbacks.ts#fallbackArgKeysFor`. Schema admits `whatIf`, `product`, `amountCents`, `rating` (F-01: the mutation-side keys are thinner).
- **Registration/availability:** `financeToolEntries` in `tools/registry/finance.ts:161`, spread once into `TOOL_REGISTRY` (`tools/registry.ts:401`); no `available`/`prerequisite` predicate, so opening state can call it.
- **Handler:** `finance.ts:844-926` — reads `creditRatingFromApplications`, `commercialDenialOnRecord`, pending disbursements, `borrowingBaseFromState`, then `creditDecision(...)`.
- **Engine mutation:** none (read-only); `state` returned unchanged.
- **Scheduler/Night:** n/a for the read; the derived decision is used by `request_credit` and `interestAccrualNight`.
- **Persisted state/invariants:** reads `programsState.applications/funds`, `scheduled`, `finance`; `assertStateInvariants` (`engine/state/invariants.ts:...`) guards reads at commit.
- **Observation/alert:** result data carries `recordedRating`, `denialOnRecord`, filings, `ignoredArgs`; no prime/rate or next-due (F-03).
- **Ledger/NAV:** none.
- **Fix refs:** F-03, F-05, F-01.
