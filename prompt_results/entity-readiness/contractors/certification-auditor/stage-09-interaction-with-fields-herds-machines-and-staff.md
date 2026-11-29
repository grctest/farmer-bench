# Stage 9: Interaction with fields, herds, machines and staff — Certification auditor (program relationship)

**Stage verdict: Fully functional.** No hidden cross-domain gate blocks enrollment.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `apply_certification` / `log_certification_record` / certified sale. |
| Registration and availability predicate | No work-order/machine/labour prerequisite. |
| Handler and validation/normalization | Enrollment does not silently mutate inventory. |
| Engine mutation | Every sale outlet reads the same certification status. |
| Scheduler / Night caller | Night audit is records-only. |
| Persisted state + invariants | Certification seam + ledger. |
| Observation / alert / deadline | Status and sale result expose status. |
| Ledger / NAV settlement | Premium/cost are the only money effects. |
| Exact source symbols | certifications.ts:899-915; registry/certification.ts |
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

L-3 (outlet must declare program).

## Scope note

Auditor relationship and program systems; full marketing, other specialists and general compliance regimes are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
