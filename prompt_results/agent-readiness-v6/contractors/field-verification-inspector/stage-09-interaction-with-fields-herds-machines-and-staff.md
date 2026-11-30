# Stage 9: Interaction with fields, herds, machines and staff — Field verification inspector

**Stage verdict: Partially functional.** Read-only effect gate is sound; the synthetic order is the gap.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `verify_field` reads field/herd/machine effects. |
| Registration and availability predicate | Binds no new work order capacity in effect calculation. |
| Handler and validation/normalization | Cannot mutate crop/livestock state directly. |
| Engine mutation | Bin-probe reads real moisture; spray-card/feed-audit read records. |
| Scheduler / Night caller | Synthetic work order bypasses capacity (M-1). |
| Persisted state + invariants | Verification + work-order state. |
| Observation / alert / deadline | Effects/evidence observable. |
| Ledger / NAV settlement | Credit is the only money effect. |
| Exact source symbols | scheduler.ts:773-798; verification.ts:253-560 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PARTIAL | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

M-1.

## Scope note

Inspector and check systems; full machinery calibration, precision-agronomy math and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
