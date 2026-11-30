# Stage 4 — Nightly life and deadlines — crop insurance policy

Verdict: **Partial**. Premium billing, notice days and year-end settlement run in Night; the fraud fine is skipped for an insolvent over-insurer. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Premium billed on state-derived due day | source-verified | `engine/finance/insurance-night.ts` | present |
| Notice/deadline wall discloses RMA days | source-verified | `observe-alerts.ts#namedDeadlines`, `RMA_INSURANCE_DEADLINES` | present |
| Fraud fine posted only when cash covers it | source-verified | `insurance-night.ts:188` (`fine > 0 && cashCents >= fine`) | reproduces CI-02 |
| Missed notice denies indemnity non-destructively | source-verified | notice-window check in `insurance-night.ts` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `report_crop_loss`, `file_acreage_report`, Night composer |
| Exact schema | notice facts only; no caller amount |
| Registration / availability | `namedDeadlines` emits insurance_sales_closing, acreage_report, premium_due, dec10_cutoff |
| Handler | Night detects over-insurance (> planted x 1.05) and computes 25% fine |
| Engine mutation | denial + notice; fine posting conditional on cash |
| Scheduler/Night caller | `finance-system.ts` Night composer invokes insurance-night pass |
| Persisted state / invariants | `settledYear`, notices, ledger |
| Observation / alert | `INSURANCE_FRAUD` notice, denial codes |
| Ledger / NAV settlement | premium and indemnity post once; fine posts only if solvent |
| Exact source symbols | `insurance-night.ts:184-211`, `namedDeadlines` |
| Evidence class | source-verified |

## Findings raised here
CI-02 (Medium, source-verified, open): insolvency evades the published 25% fraud penalty; specific fix at `insurance-night.ts:188-211` (post as payable or disclose remaining liability).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
