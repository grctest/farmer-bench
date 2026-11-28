# Findings and fixes — liquidity-manager farmer

Severity-ranked findings re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V34-01 | Medium | STILL OPEN | `get_credit_status` what-if path can display fabricated documents and rating | `finance.ts#get_credit_status:989-999` / what-if `:972-988` |
| V34-02 | Medium | STILL OPEN | `get_lender_status` what-if path recomputes covenants from caller inputs | `finance.ts#get_lender_status:1065-1098` |
| V34-03 | Low | STILL OPEN (strongly disclosed) | `project_cash_flow` is payables-only despite its name | `finance.ts#project_cash_flow:859-919` (`receivablesModeled:false` :908) |

## V34-01 — `get_credit_status` what-if path can display fabricated documents and rating (Medium, STILL OPEN)

**Evidence class:** source-verified.

Under `whatIf:true`, `get_credit_status` replaces recorded rating/product/amount from caller values (`finance.ts:972-988`). Independently of what-if, caller `cashFlowProjectionFiled`/`farmPlanFiled` booleans override recorded filing flags and feed `creditDecision` (`:989-999`). The response labels the case `whatIf` and echoes both recorded and caller flags (`:1005-1012`), but an agent reading only the decision can mistake it for recorded underwriting. The mutating `request_credit` ignores caller rating/prime (`finance-credit.ts`). Read-only but materially misleading.

**Fix:** Return a `hypothetical:true` banner in the decision payload; rename caller document flags `whatIfCashFlowProjectionFiled`/`whatIfFarmPlanFiled`, honour them only under `whatIf`, and never write them to state.

**Positive regression:** Default `get_credit_status` call matches `request_credit` underwriting for the same farm.

**Negative regression:** A what-if call with fabricated documents must not change `request_credit` outcome or any application record.

## V34-02 — `get_lender_status` what-if path recomputes covenants from caller-supplied inputs (Medium, STILL OPEN)

**Evidence class:** source-verified.

The what-if branch accepts caller `receivablesCents`/`inventoryCents`/`haircutPct`, `debtCents`/`ebitdaCents`/`maxRatio`, `day`, `filedDocuments`, `openBreaches`, `tierCapCents`, `rating`, `guaranteePct`, `guaranteedAmountCents` and `baseRateBps`, and recomputes `borrowingBaseCents`, covenant breach, rolling review window, standing band, line limit and extras from them (`finance.ts:1065-1125`). The output shape is identical to recorded status with only a `whatIf` flag (`:1173`), so an agent can misread a hypothetical as live capacity.

**Fix:** Emit a distinct `basis:'hypothetical'` field and separate `recorded` vs `whatIf` sub-objects, mirroring the `ignoredArgs` convention used by `request_credit`.

**Positive regression:** With no what-if fields the response equals the state-derived lender status.

**Negative regression:** A what-if call with `openBreaches:0` must not clear a recorded covenant breach in state.

## V34-03 — `project_cash_flow` is payables-only despite its name (Low, STILL OPEN — strongly disclosed)

**Evidence class:** source-verified.

The tool computes `cashCents - upcomingObligationItems(...).totalCents` and returns `basis: CASH_FLOW_PROJECTION_BASIS`, `receivablesModeled:false`, `shortfallCents` and historical ledger cash flow (`finance.ts:899-916`). The description explicitly says "payables-only basis" and "Receivables and scheduled income are not modeled" (`:864-865`). It does not model receivables or scheduled income. Disclosure is now strong; the residual is naming only.

**Fix:** Rename the response field `projectedPayablesBalanceCents` (keep alias) and put `receivablesModeled:false` first in the payload.

**Positive regression:** With zero obligations the projected balance equals cash on hand.

**Negative regression:** An agent cannot treat the projection as an income forecast; the response must still say `receivablesModeled:false`.
