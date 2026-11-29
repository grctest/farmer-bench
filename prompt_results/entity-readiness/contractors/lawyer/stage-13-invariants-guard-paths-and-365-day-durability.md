# Stage 13: Invariants, guard paths and 365-day durability — Lawyer (paid specialist)

**Stage verdict: Fully functional.** Guard paths fail safely.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Guards: funds, scope, duplicate, cap, horizon. |
| Registration and availability predicate | Codes `INSUFFICIENT_FUNDS`/`VALIDATION_ERROR`/`DUPLICATE_CONSULT`/`RECORD_CAP_EXCEEDED`. |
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

None from source.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
