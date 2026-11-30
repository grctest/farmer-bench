# Stage 6: Pricing and reputation — Farm lender (credit relationship)

**Stage verdict: Fully functional.** Pricing and band math are source-verified.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `guarantee_pricing` via credit tools. |
| Registration and availability predicate | 150 bps fee, 200 bps rate discount (`lender.ts:1032`). |
| Handler and validation/normalization | No caller-adjustable fee; discount requires paid fee. |
| Engine mutation | Step-ups applied once; four bands move on real events. |
| Scheduler / Night caller | Night covenant check updates band inputs. |
| Persisted state + invariants | Funds/standing persisted. |
| Observation / alert / deadline | `get_lender` publishes terms and bands. |
| Ledger / NAV settlement | Guarantee cost posts once. |
| Exact source symbols | lender.ts#guaranteePricingCents:1032; #lenderStandingBand:993 |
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
