# Stage 8: Cancellation, penalties and failure modes — Farm lender (credit relationship)

**Stage verdict: Fully functional.** Failure modes are non-destructive.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | denial / returned payment / hold / lien release tools. |
| Registration and availability predicate | Specific rejection codes for each path. |
| Handler and validation/normalization | Denial and returned payment have defined consequences. |
| Engine mutation | `SALE_REQUIRES_LIEN_RELEASE` blocks sale of pledged collateral until release. |
| Scheduler / Night caller | Night check does not clear holds without cause. |
| Persisted state + invariants | Liens/holds persisted. |
| Observation / alert / deadline | Status publishes hold and lien reasons. |
| Ledger / NAV settlement | Failed paths do not mint cash or release liens wrongly. |
| Exact source symbols | lender.ts#lienSaleGuard:663; markets.ts:140 |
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
