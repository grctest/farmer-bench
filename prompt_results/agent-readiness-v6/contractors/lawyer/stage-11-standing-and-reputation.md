# Stage 11: Standing and reputation — Lawyer (paid specialist)

**Stage verdict: Fully functional.** No-conflict and standing-neutral posture is honest.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Status exposes no lawyer standing field. |
| Registration and availability predicate | Lawyer has no booking/settlement standing branch. |
| Handler and validation/normalization | `reputationBand` vocabulary is separate from lender bands. |
| Engine mutation | Consult is standing-neutral. |
| Scheduler / Night caller | Night moves no lawyer standing. |
| Persisted state + invariants | Standing unchanged. |
| Observation / alert / deadline | No consult standing field shown. |
| Ledger / NAV settlement | No standing-driven economics. |
| Exact source symbols | consultation.ts:466-498,646-667; reputation.ts:96; lender.ts:993 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

Documentation vocabulary drift only.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
