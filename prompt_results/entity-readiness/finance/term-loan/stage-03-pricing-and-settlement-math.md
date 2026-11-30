# Stage 3 — Pricing and settlement math

**Entity:** `term loan` · **Verdict: Partial (TL-03 resolved; TL-06 open)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `borrow_operating_line` (`tools/registry/finance.ts:265`), `refinance_loan` (`:451`) | source-verified |
| Handler | integer check (`:270-277`), refinance fee (`:472-488`) | source-verified |
| Engine mutation | `finance.ts#borrowOperatingLine:233-269` cash/debt pair | source-verified |
| Engine validation | `ToolInputError` for non-integer (`finance.ts:238-240`) | source-verified |
| Ledger / invariant | `ledger.ts#validateEntries:416`; refinance interest/term_loan pair (`tools/finance.ts:512-528`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Principal/rate/repayment from state | `credit.ts#creditRateBps:677`; `finance.ts#issueTermLoan` | source-verified | Effective | PASS |
| Fractional amount cannot reach ledger as TypeError | `finance.ts:238`; `tools/finance.ts:271` | source-verified | Executed | PASS (TL-03 resolved) |
| Refinance fee capitalised once, no cash leg | `tools/finance.ts:472-528` | source-verified | Settled | PARTIAL (TL-06) |

**Gates:** Exposed/Reachable/Executed/Effective PASS; Settled PARTIAL.

**Findings:** TL-06 (Low) open; TL-03 (was Medium) **resolved**.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: TL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance.ts#issueTermLoan` and `finance/lending-night.ts#interestAccrualNight`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
