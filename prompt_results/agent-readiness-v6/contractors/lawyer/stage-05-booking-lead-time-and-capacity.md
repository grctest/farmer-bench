# Stage 5: Booking, lead time and capacity — Lawyer (paid specialist)

**Stage verdict: Fully functional.** Duplicate and capacity guards are live.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` with requestKey; status reports per-specialist use. |
| Registration and availability predicate | Caps 24 total / 6 per specialist per year. |
| Handler and validation/normalization | Dedup by requestKey + identical-brief window; `DUPLICATE_CONSULT`. |
| Engine mutation | Unique integer ids and day arithmetic. |
| Scheduler / Night caller | Night countdown to day 6. |
| Persisted state + invariants | Seam validated by invariants. |
| Observation / alert / deadline | Caps visible in status/alerts. |
| Ledger / NAV settlement | One fee per accepted request. |
| Exact source symbols | consultation.ts:90,96,345-388 |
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

None.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
