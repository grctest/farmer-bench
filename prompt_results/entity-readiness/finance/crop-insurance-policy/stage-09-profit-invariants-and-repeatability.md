# Stage 9 — Profit, invariants and repeatability — crop insurance policy

Verdict: **Not evidenced**. Source reading confirms balanced postings and persisted `settledYear`, but there is no fixed-seed insurance-specific driver publishing premium-minus-indemnity cash or two-year claim continuity. Runtime is not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Balanced ledger postings | source-verified | `engine/ledger.ts#postLedgerEntry` | present |
| Settlement survives tick/year boundary | source-verified | `settledYear`, `assertStateInvariants` | present |
| No insurance economics driver | source-verified | grep of `runner/lifecycle-drivers*.ts` for insurance lens | reproduces CI-03 |
| Scripted artifact limited to reproducibility | committed-artifact | deliverable `README.md` scope note | dated evidence only |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | full-season replay (not run) |
| Exact schema | n/a — source-only stage |
| Registration / availability | n/a |
| Handler | n/a |
| Engine mutation | n/a |
| Scheduler/Night caller | Night settlement verified by source read only |
| Persisted state / invariants | ledger/NAV invariants source-verified |
| Observation / alert | n/a |
| Ledger / NAV settlement | postLedgerEntry balanced by construction |
| Exact source symbols | `postLedgerEntry`, `assertStateInvariants`, `computeNav` |
| Evidence class | source-verified / committed-artifact |

## Findings raised here
CI-03 (Medium, source-verified/committed-artifact, open): add an insurance driver/lens publishing recomputed cash and two-year claim/hold continuity.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
