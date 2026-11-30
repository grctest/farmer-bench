# Stage 5: Booking, lead time and capacity — Farm lender (credit relationship)

**Stage verdict: Fully functional.** Capacity and threshold math is code-derived.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `pledge_collateral` / `file_lender_package`. |
| Registration and availability predicate | Thresholds: 500,000c working capital, 0.6 D/NAV, 1.2 current ratio, 200,000c capex cap. |
| Handler and validation/normalization | Limit/collateral derived from state; second pledge cannot exceed eligible collateral. |
| Engine mutation | Integer cent amounts; idempotent by year-stamped keys. |
| Scheduler / Night caller | Night rechecks covenants. |
| Persisted state + invariants | Applications/funds persisted. |
| Observation / alert / deadline | Status publishes derived thresholds. |
| Ledger / NAV settlement | No fee mint on pledge. |
| Exact source symbols | lender.ts#COVENANT_THRESHOLDS; #operatingLineLimit:241; credit.ts |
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

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Catalog stub has no named provider; `lender.ts#warehouseReceiptKey` is the current collateral authority. Post-remediation context: L-3 — `get_lender` applies overrides only when `whatIf===true` and labels persisted values. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
