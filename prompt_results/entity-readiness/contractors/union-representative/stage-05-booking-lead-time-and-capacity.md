# Stage 5: Booking, lead time and capacity — Union representative (paid specialist)

**Stage verdict: Fully functional.** Double-booking/double-charge paths are closed.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `consult_union_rep` or `manage_consultation request`; letters route. |
| Registration and availability predicate | Caps 24 / 6; dedup by requestKey in both paths. |
| Handler and validation/normalization | One consult per grievance; `DUPLICATE_CONSULT` on repeat. |
| Engine mutation | Integer day arithmetic; unique ids. |
| Scheduler / Night caller | Night countdown to day 1. |
| Persisted state + invariants | Seam validated by invariants. |
| Observation / alert / deadline | Caps visible in status. |
| Ledger / NAV settlement | One 5,000c debit per accepted consult. |
| Exact source symbols | consultation.ts:345-388; letters.ts:49-59; registry/consultation.ts:330,337 |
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

M-2 (route path uses engine directly, but dedup is correct).

## Scope note

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
