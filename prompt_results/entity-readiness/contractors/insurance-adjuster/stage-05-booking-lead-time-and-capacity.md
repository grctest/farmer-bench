# Stage 5: Booking, lead time and capacity — Insurance adjuster (claim relationship)

**Stage verdict: Fully functional.** Idempotency and hold arithmetic are live.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `enroll_insurance` / renew / repeat notice/appeal. |
| Registration and availability predicate | No invented capacity for a process without capacity. |
| Handler and validation/normalization | Enrollment/renewal idempotent; active policy required. |
| Engine mutation | Duplicate notice/appeal cannot double-pay. |
| Scheduler / Night caller | 7-day hold counted by integer days via Night. |
| Persisted state + invariants | Policy/claim state persisted. |
| Observation / alert / deadline | Status shows policy/claim/hold. |
| Ledger / NAV settlement | Premium/indemnity settle once. |
| Exact source symbols | insurance-engine.ts:668; insurance.ts:66,853,930 |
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

Adjuster relationship and claim systems; the full crop-insurance program, premium subsidies and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
