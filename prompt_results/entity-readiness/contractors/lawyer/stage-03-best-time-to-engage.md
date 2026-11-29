# Stage 3: Best time to engage — Lawyer (paid specialist)

**Stage verdict: Partially functional.** The agent can see the lag; plan-around tooling is limited to status.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` then wait 6 nights; `status` shows arrivalDay. |
| Registration and availability predicate | Longest lag (6d) is published in status and description. |
| Handler and validation/normalization | Arrival via `addInfoDays`; no caller day. |
| Engine mutation | Freshness bounded by STALE_ADVICE_DAYS=90. |
| Scheduler / Night caller | Resolution on arrival day only. |
| Persisted state + invariants | Persisted arrival/expiry stamps. |
| Observation / alert / deadline | No deadline/expiry alert for lawyer (S-03). |
| Ledger / NAV settlement | Fee posts at request. |
| Exact source symbols | consultation.ts:404-407,424,528-534 |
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
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

S-03.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
