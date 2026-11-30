# Stage 2: What it actually does versus what it only records — Union representative (paid specialist)

**Stage verdict: Partially functional.** The service changes a payment decision but not a wage term.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Both booking paths; `pay_payroll` reads the gate. |
| Registration and availability predicate | Labour topic gated by SPECIALIST_TOPICS. |
| Handler and validation/normalization | Night writes confidence/suggestion; no caller label. |
| Engine mutation | `unionRepLabourBlock` blocks payroll on stale/low advice (`consultation.ts:1107-1132`). |
| Scheduler / Night caller | `finance-system.ts:145`. |
| Persisted state + invariants | Advice persisted with expiry stamps. |
| Observation / alert / deadline | Verdict shown in status; payroll gate returns specific code. |
| Ledger / NAV settlement | Fee posts once; no wage/condition term is written. |
| Exact source symbols | consultation.ts#unionRepLabourAdvice:1065; #unionRepLabourBlock:1107; labor-payroll.ts:51 |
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

M-1.

## Scope note

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
