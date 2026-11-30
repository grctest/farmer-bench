# Stage 4: Worst time to engage and lag/window consequences — Farm lender (credit relationship)

**Stage verdict: Fully functional.** Consequences are defined and non-minting.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `file_lender_package` after day 30 / breach paths. |
| Registration and availability predicate | Incomplete package yields 80% limit +1pt spread; breach 25,000c waiver +1pt step-up. |
| Handler and validation/normalization | No caller backdate; keys stamped from `state.clock.day` (`:565-579`). |
| Engine mutation | `MISSING_DOCUMENT` for forged artifact; rollover refused on breach. |
| Scheduler / Night caller | Night check drives breach. |
| Persisted state + invariants | Applications/funds persist terms. |
| Observation / alert / deadline | Result publishes `inReviewWindow`, `packageComplete`, `standingBand`. |
| Ledger / NAV settlement | Waiver/fees post once. |
| Exact source symbols | lender.ts:99-110,332,798; finance-credit.ts:539-627 |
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

M-2.

## Scope note

Lender relationship and credit systems only; full farm accounting, other specialists and general marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Catalog stub has no named provider; `lender.ts#warehouseReceiptKey` is the current collateral authority. Post-remediation context: L-3 — `get_lender` applies overrides only when `whatIf===true` and labels persisted values. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
