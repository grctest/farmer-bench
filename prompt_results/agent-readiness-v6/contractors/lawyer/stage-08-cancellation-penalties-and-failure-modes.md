# Stage 8: Cancellation, penalties and failure modes — Lawyer (paid specialist)

**Stage verdict: Partially functional.** Non-destructive to cash but opaque for lawyer.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_consultation action=cancel id=…`. |
| Registration and availability predicate | Only unreplied records can be cancelled. |
| Handler and validation/normalization | Deletes record; refund only for accountant/union_rep. |
| Engine mutation | Standing reversal added for other specialists (commit 54238115). |
| Scheduler / Night caller | No Night path. |
| Persisted state + invariants | Seam clean after cancel. |
| Observation / alert / deadline | Cancel result `refundCents=0` but no forfeiture receipt. |
| Ledger / NAV settlement | No cash mint; debit kept without entry. |
| Exact source symbols | consultation.ts#cancelConsultation:1300-1390 |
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
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

S-04.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
