# Stage 4: Worst time to engage and lag/window consequences — Union representative (paid specialist)

**Stage verdict: Partially functional.** Late paths fail safely; horizon arithmetic is source-derived.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` same day as a pay decision. |
| Registration and availability predicate | Arrival outside horizon rejected. |
| Handler and validation/normalization | No caller-supplied ready day. |
| Engine mutation | A same-day pay decision can precede the single night; stale advice blocks payroll. |
| Scheduler / Night caller | Night runs on due records only. |
| Persisted state + invariants | Guards leave state intact. |
| Observation / alert / deadline | Expiry alert exists; no dedicated late-request alert. |
| Ledger / NAV settlement | No fee on rejected request. |
| Exact source symbols | consultation.ts:408-420,528-534,1107-1132 |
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

L-1 (legacy stamps never expire).

## Scope note

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
