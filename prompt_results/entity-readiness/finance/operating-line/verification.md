# Verification — `operating line` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Every material claim carries an evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Prime 8.0 / micro cap 500,000¢ | `credit.ts:686`, `credit.ts:78` | source-verified | PASS |
| Eligibility and underwriting | `credit.ts#creditDecision:215-273` | source-verified | PASS |
| State-derived quote; forged flags ignored | `tools/registry/finance.ts:950-1051` (`whatIf`, `ignoredArgs`) | source-verified | PASS (OL-01 resolved) |
| Integer draw gate | `finance.ts#borrowOperatingLine:238-240`; `tools/registry/finance.ts:271-277` | source-verified | PASS (OL-03 resolved) |
| Disbursement horizon guard | `finance-credit.ts:308-325` `LEAD_TIME_EXCEEDS_HORIZON` | source-verified | PASS (OL-04 resolved) |
| Nightly accrual / rollover | `finance/lending-night.ts#interestAccrualNight:64-102` | source-verified | PASS |
| Covenant day 306 / thresholds / lien | `lender.ts` (`COVENANT_CHECK_DAY`, `LENDER_COVENANTS`, lien gate) | source-verified | PASS |
| Default memory | `credit.ts:490-500` (`recordDefaultReputation`) | source-verified | PASS |
| Lender-standing rate wiring | `credit.ts#creditRateBps:677`; `lending-night.ts:78-84` | source-verified | PARTIAL (OL-02) |
| Ledger / NAV / invariants / tick | `ledger.ts`, `scoring.ts#computeNav`, `invariants.ts#assertStateInvariants`, `tick.ts#runTick` | source-verified | PASS |
| Per-entity economics | `README.md:3-5` | committed-artifact | NOT VERIFIABLE (OL-05) |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only, not proof of today's runtime.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no instrument profit claim; no runtime measurement of rate changes from standing; no reference/seed inference.

## Resolved-claim diff (stale → current)
1. OL-01 "filing flags read from args outside whatIf" → false: gated + `ignoredArgs` echo.
2. OL-03 "fractional draw → HARNESS_ERROR" → false: `VALIDATION_ERROR` at the tool boundary.
3. OL-04 "fee charged for post-year disbursement" → false: horizon check precedes fee.

## Still-open claims (re-verified, not inherited)
OL-02 (reputation terms not wired to rate) and OL-05 (economics not evidenced) reproduce against current source.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/finance.ts#issueTermLoan`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — OL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard.
