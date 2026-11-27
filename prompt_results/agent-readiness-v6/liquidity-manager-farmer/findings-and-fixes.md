# Findings and fixes

Severity-ranked findings with exact fixes and regression scenarios.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V34-01 | Medium | get_credit_status what-if path can display fabricated documents and rating | tools/registry/finance.ts#get_credit_status:927-1022 (whatIf override :972-998); tools/registry/finance-credit.ts:178-181 |
| V34-02 | Medium | get_lender_status what-if path recomputes covenants from caller-supplied inputs | tools/registry/finance.ts#get_lender_status:1029-1195 (whatIf inputs :1070-1098) |
| V34-03 | Low | project_cash_flow is payables-only despite "cash flow" name | tools/registry/finance.ts#project_cash_flow:877-919 (receivablesModeled:false :908) |

## V34-01 — get_credit_status what-if path can display fabricated documents and rating (Medium)

**Evidence class:** source-verified

Under `whatIf:true`, `get_credit_status` replaces the recorded rating, product and amount and accepts caller `cashFlowProjectionFiled`/`farmPlanFiled` booleans that feed `creditDecision` (finance.ts:972-998). The response labels the case `whatIf` but an agent reading only the decision could mistake it for recorded underwriting. By contrast the mutating `request_credit` ignores caller rating and prime (finance-credit.ts:178-181). Read-only but materially misleading (source-verified).

**Fix:** Return a `hypothetical:true` banner in the decision payload and rename caller document flags `whatIfCashFlowProjectionFiled`/`whatIfFarmPlanFiled`; never write them to state.

**Positive regression:** Default `get_credit_status` call matches `request_credit` underwriting for the same farm.

**Negative regression:** A what-if call with fabricated documents must not change `request_credit` outcome or any application record.

## V34-02 — get_lender_status what-if path recomputes covenants from caller-supplied inputs (Medium)

**Evidence class:** source-verified

The what-if branch accepts caller `rating`, filed document list, `openBreaches`, `tierCapCents`, `baseRateBps`, `guaranteePct` and `guaranteedAmountCents` and recomputes borrowing base, covenant results and rollover from them (finance.ts:1070-1115). This is a read-only scenario tool, but the output shape is identical to the recorded status, so an agent can misread a hypothetical as live capacity (source-verified).

**Fix:** Emit a distinct `basis: "hypothetical"` field and separate `recorded` vs `whatIf` sub-objects, mirroring the `ignoredArgs` convention used by `request_credit`.

**Positive regression:** With no what-if fields the response equals the state-derived lender status.

**Negative regression:** A what-if call with `openBreaches:0` must not clear a recorded covenant breach in state.

## V34-03 — project_cash_flow is payables-only despite "cash flow" name (Low)

**Evidence class:** source-verified

The tool computes `cashCents - upcomingObligationItems(...).totalCents` and explicitly returns `receivablesModeled:false` plus a basis string (finance.ts:899-916). It does not model receivables or scheduled income. This is disclosed, but the tool name invites over-reading as a full forecast (source-verified).

**Fix:** Rename the response field `projectedPayablesBalanceCents` (keep the alias) and put `receivablesModeled:false` first in the payload.

**Positive regression:** With zero obligations the projected balance equals cash on hand.

**Negative regression:** An agent cannot treat the projection as income forecast; the response must still say `receivablesModeled:false`.
