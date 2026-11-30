# Stage 6: Pricing and reputation — Union representative (paid specialist)

**Stage verdict: Fully functional.** Pricing is honest and non-adjustable.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `status` lists fee/accuracy/bias/conflict. |
| Registration and availability predicate | 5,000c from SPECIALISTS; no fee argument. |
| Handler and validation/normalization | Fee multiplier 1; draw shapes confidence (`:537-564`). |
| Engine mutation | No-conflict posture honest; cancellation refunds union_rep (`:1312-1348`). |
| Scheduler / Night caller | Advice gates payroll. |
| Persisted state + invariants | Fee debited/refunded once. |
| Observation / alert / deadline | Fee and refundCents visible. |
| Ledger / NAV settlement | Balanced entries; no mint. |
| Exact source symbols | consultation.ts:389-400,537-564,1312-1348 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

None.

## Scope note

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
