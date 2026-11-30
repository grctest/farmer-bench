# Stage 12: Profit and repeatability — Union representative (paid specialist)

**Stage verdict: Not verifiable.** Code supports repeat; value unproven.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Second grievance consult next year with fresh 1-day lag. |
| Registration and availability predicate | Cap 6 leaves year-2 headroom. |
| Handler and validation/normalization | New id and fresh arrival. |
| Engine mutation | Advice re-derived from current state. |
| Scheduler / Night caller | Night continues across boundary. |
| Persisted state + invariants | Records retained; invariants hold. |
| Observation / alert / deadline | No runtime season replay. |
| Ledger / NAV settlement | Each engagement posts its own fee. |
| Exact source symbols | consultation.ts:96; #advanceConsultationNight |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

Runtime not re-probed.

## Scope note

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
