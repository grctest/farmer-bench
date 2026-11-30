# Stage 12: Profit and repeatability — Field verification inspector

**Stage verdict: Not verifiable.** Code supports repeat; credit-vs-effort value unproven.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Second inspection cycle with new work-order effects. |
| Registration and availability predicate | Check kinds reusable across cycles. |
| Handler and validation/normalization | Rework substantiation required each cycle. |
| Engine mutation | Effect comparisons re-derived from current records. |
| Scheduler / Night caller | No Night dependence. |
| Persisted state + invariants | Verification state retained; invariants hold. |
| Observation / alert / deadline | No runtime season replay. |
| Ledger / NAV settlement | Credit posts per earned clean audit. |
| Exact source symbols | verification.ts#verificationFieldsFor:787; #evaluateVerificationCheck:253 |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

Runtime not re-probed.

## Scope note

Inspector and check systems; full machinery calibration, precision-agronomy math and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
