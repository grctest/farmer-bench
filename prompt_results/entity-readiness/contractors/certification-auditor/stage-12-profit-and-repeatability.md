# Stage 12: Profit and repeatability — Certification auditor (program relationship)

**Stage verdict: Not verifiable.** Code supports repeat; cost-vs-premium value unproven.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Second season carries organic/pollinator transition memory. |
| Registration and availability predicate | Transition years persisted on application. |
| Handler and validation/normalization | Renewal/re-enrollment required for new season. |
| Engine mutation | Audit/sale re-derived from current state. |
| Scheduler / Night caller | Night continues across boundary. |
| Persisted state + invariants | Certification state retained; invariants hold. |
| Observation / alert / deadline | No runtime season replay. |
| Ledger / NAV settlement | Costs/premiums post each season. |
| Exact source symbols | certifications.ts#activeCertifications; #certificationAuditFires |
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

Auditor relationship and program systems; full marketing, other specialists and general compliance regimes are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
