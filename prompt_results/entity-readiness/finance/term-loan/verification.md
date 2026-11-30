# Verification — `term loan` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Every material claim carries an evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Term terms validation / balanced posting | `finance.ts#issueTermLoan` | source-verified | PASS |
| Underwriting | `credit.ts#creditDecision:215-273` | source-verified | PASS |
| State-derived quote; forged flags ignored | `tools/registry/finance.ts:950-1051` (`ignoredArgs`) | source-verified | PASS (TL-01 resolved) |
| Integer amount gate | `finance.ts:238-240`; `tools/registry/finance.ts:271-277` | source-verified | PASS (TL-03 resolved) |
| Disbursement horizon guard | `finance-credit.ts:308-325` | source-verified | PASS (TL-04 resolved) |
| Nightly accrual / service / rollover | `finance/lending-night.ts#interestAccrualNight:64-102` | source-verified | PASS |
| Covenant constants / lien gate | `lender.ts` (`LENDER_COVENANTS`, `COVENANT_CHECK_DAY`, lien) | source-verified | PASS |
| Default memory | `credit.ts:490-500` | source-verified | PASS |
| Lender-standing rate wiring | `credit.ts#creditRateBps:677`; `lending-night.ts:78-84` | source-verified | PARTIAL (TL-02) |
| Refinance id/duplicate guard | `tools/registry/finance.ts:478-511` | source-verified | PARTIAL (TL-06) |
| Ledger / NAV / invariants / tick | `ledger.ts`, `scoring.ts#computeNav`, `invariants.ts#assertStateInvariants`, `tick.ts#runTick` | source-verified | PASS |
| Per-entity economics | `README.md:3-5` | committed-artifact | NOT VERIFIABLE (TL-05) |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no instrument profit claim; no runtime rate-change measurement; no reference/seed inference.

## Resolved-claim diff (stale → current)
1. TL-01 "filing flags read from args outside whatIf" → false: gated + `ignoredArgs` echo.
2. TL-03 "fractional amount → HARNESS_ERROR" → false: `VALIDATION_ERROR` at tool boundary.
3. TL-04 "fee charged for post-year disbursement" → false: horizon check precedes fee.

## Still-open claims (re-verified, not inherited)
TL-02 (reputation not wired to rate), TL-05 (economics not evidenced), TL-06 (refinance duplicate/fee capitalisation) reproduce against current source.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard.
