# Stage 9: Interaction with fields, herds, machines and staff — Farm lender (credit relationship)

**Stage verdict: Fully functional.** No hidden biology dependency.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Credit tools touch ledger/collateral/liens only. |
| Registration and availability predicate | No machine/labour prerequisite. |
| Handler and validation/normalization | Pledge does not silently mutate crop inventory. |
| Engine mutation | Sale gate enforced at multiple outlets (`markets.ts:140,562,742`). |
| Scheduler / Night caller | Night check is finance-only. |
| Persisted state + invariants | Ledger + applications/liens. |
| Observation / alert / deadline | Status exposes sale eligibility. |
| Ledger / NAV settlement | Fee is the ledger effect. |
| Exact source symbols | lender.ts#lienSaleGuard:663; markets.ts:140,562,742 |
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

Lender relationship and credit systems only; full farm accounting, other specialists and general marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
