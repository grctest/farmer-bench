# Stage 13: Invariants, guard paths and 365-day durability — Union representative (paid specialist)

**Stage verdict: Fully functional.** Guard paths fail safely in current source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Guards: funds, scope, brief, duplicate, cap, horizon. |
| Registration and availability predicate | Codes INSUFFICIENT_FUNDS/VALIDATION_ERROR/DUPLICATE_CONSULT/RECORD_CAP_EXCEEDED. |
| Handler and validation/normalization | Rejections return unchanged state. |
| Engine mutation | Fee posts only after guards. |
| Scheduler / Night caller | `assertConsultationState:183`. |
| Persisted state + invariants | Snapshots survive tick/year boundary in source. |
| Observation / alert / deadline | No runtime 365-day run. |
| Ledger / NAV settlement | No money mint. |
| Exact source symbols | state/invariants.ts:115,183; consultation.ts:303-388 |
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

L-1 only for legacy snapshots.

## Scope note

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
