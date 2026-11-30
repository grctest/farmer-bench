# Stage 3: Best time to engage — Farm lender (credit relationship)

**Stage verdict: Fully functional.** Windows are predictable and observable in source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request_credit` / `file_lender_package`. |
| Registration and availability predicate | Review window day 1-30; due day 275; check day 306 (`lender.ts:37,55`). |
| Handler and validation/normalization | `lenderReviewWindowOpen` is live in the package handler (`:586`). |
| Engine mutation | Complete package in window earns full terms. |
| Scheduler / Night caller | Night covenant check at day 306. |
| Persisted state + invariants | `lender_filed_day:<year>` persisted in funds. |
| Observation / alert / deadline | Six documents and deadlines published in tool description. |
| Ledger / NAV settlement | No charge for filing; fees from terms. |
| Exact source symbols | lender.ts#lenderReviewWindowOpen:110; finance-credit.ts:586 |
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

M-2 (sixth document is an artifact).

## Scope note

Lender relationship and credit systems only; full farm accounting, other specialists and general marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Catalog stub has no named provider; `lender.ts#warehouseReceiptKey` is the current collateral authority. Post-remediation context: L-3 — `get_lender` applies overrides only when `whatIf===true` and labels persisted values. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
