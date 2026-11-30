# Stage 1: Identity, service ID and discovery — Farm lender (credit relationship)

**Stage verdict: Partially functional.** The stub-versus-code gap is disclosed but no named provider row exists.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Seven tools: request_credit, file_lender_package, pledge_collateral, release_lien, record_credit_denial, record_returned_payment, clear_supplier_hold. |
| Registration and availability predicate | Each registered exactly once in `finance-credit.ts`, phase M/A/E, provider-visible. |
| Handler and validation/normalization | Handlers validate package docs, collateral ids and alternatives. |
| Engine mutation | Credit limit/spread/lien state derived from code, not caller. |
| Scheduler / Night caller | Night covenant check via `lending-night.ts`. |
| Persisted state + invariants | `programsState` applications/funds; invariants cover lender state. |
| Observation / alert / deadline | `get_lender`/`get_credit_status` publish terms, deadlines and stub notice. |
| Ledger / NAV settlement | Fees/waivers/guarantee post through `postLedgerEntry`. |
| Exact source symbols | finance-credit.ts; finance.ts#get_lender; lender.ts |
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

H-1.

## Scope note

Lender relationship and credit systems only; full farm accounting, other specialists and general marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
