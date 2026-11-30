# Stage 3 — Periodic interest — emergency microloan

Verdict: **Partial**. Night accrues a flat charge once per 10-day period using a persisted `microInterestChargedThroughDay`; the rate is provisional and the loan readout reports `annualInterestBps: 0`. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Accrual once per 10 days | source-verified | `finance.ts#accrueEmergencyMicroInterest:479-535` (`absoluteDay < chargedThrough + 10`) | present |
| Night caller live | source-verified | `finance/lending-night.ts:87` | present |
| Rate from persisted constant | source-verified | `credit.ts#EMERGENCY_MICRO_PERIOD_PCT:116` | EM-02 |
| Readout reports 0 bps | source-verified | `tools/registry/finance.ts:1208` (`annualInterestBps: loan.annualInterestBps`) | EM-03 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | Night composer (no caller rate) |
| Exact schema | n/a |
| Registration / availability | finance Night pass |
| Handler | `emergencyMicroLoanInterestCents(balanceCents, 1)` |
| Engine mutation | increases balance, advances charged-through day, posts interest/term_loan |
| Scheduler/Night caller | `lending-night.ts:87`, after term-loan interest, before servicing |
| Persisted state / invariants | `microInterestChargedThroughDay` prevents intra-period compounding |
| Observation / alert | period charge posted with memo |
| Ledger / NAV settlement | one balanced interest posting per period |
| Exact source symbols | `accrueEmergencyMicroInterest`, `emergencyMicroLoanInterestCents` |
| Evidence class | source-verified |

## Findings raised here
EM-02 (Medium, rate reported not adjusted) and EM-03 (Medium, readout understates the obligation).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields. Post-remediation context: EM-01 — draw handler calls `credit.ts#emergencyMicroDistressReason` and returns `NOT_ELIGIBLE` with `enablingTool:'get_insolvency_status'`. Current authoritative symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
