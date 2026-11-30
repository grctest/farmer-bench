# Stage 7: Service quality and gates — Union representative (paid specialist)

**Stage verdict: Partially functional.** The draw changes a payment outcome, not a wage term.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` with labour topic; `pay_payroll` consumes gate. |
| Registration and availability predicate | Accuracy 0.80 / bias 0.06 published. |
| Handler and validation/normalization | Low confidence → `seek_second_opinion` → payroll block. |
| Engine mutation | `unionRepLabourBlock` returns ADVICE_EXPIRED/BELOW_ACTION_THRESHOLD. |
| Scheduler / Night caller | Night persists advice. |
| Persisted state + invariants | Advice + expiry persisted. |
| Observation / alert / deadline | Status shows suggestion; expiry alert names rebooking tool. |
| Ledger / NAV settlement | Poor draw blocks payment of accrued wages. |
| Exact source symbols | consultation.ts#unionRepLabourBlock:1107; #unionRepLabourAdvice:1065 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

M-1; L-1.

## Scope note

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
