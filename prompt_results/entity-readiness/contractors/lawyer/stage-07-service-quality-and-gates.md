# Stage 7: Service quality and gates — Lawyer (paid specialist)

**Stage verdict: Partially functional.** Poor draw changes real outcomes at several, not all, outlets.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` with contract topic. |
| Registration and availability predicate | Accuracy 0.84 / bias 0.03 published. |
| Handler and validation/normalization | Low confidence → `seek_second_opinion` → `blocked` verdict. |
| Engine mutation | `contractReviewBlock` returns `CONTRACT_REVIEW_REQUIRED`/`CONSULT_STALE`. |
| Scheduler / Night caller | Night persists verdict. |
| Persisted state + invariants | Verdict + confidence persisted. |
| Observation / alert / deadline | Status shows verdict; no resolved alert. |
| Ledger / NAV settlement | Blocked verdict halts sale at gated outlets. |
| Exact source symbols | consultation.ts#contractReviewVerdict:119; #contractReviewBlock:1169 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

LAW-06; S-03.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open. Post-remediation context: LAW-05 — `consultation.ts#contractReviewBlock` is consumed at `markets.ts` and `market-channels.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
