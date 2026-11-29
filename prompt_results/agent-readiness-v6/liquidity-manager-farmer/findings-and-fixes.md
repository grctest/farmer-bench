# Findings and fixes — liquidity-manager farmer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks). All evidence **source-verified**; no runtime probe.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V34-02 | Medium | STILL OPEN | `get_lender_status` what-if recomputes covenants/terms from caller inputs, shape-identical to recorded status | `finance.ts#get_lender_status:1065-1129,1174+` |
| V34-01 | Low (was Medium) | SUBSTANTIALLY FIXED | `get_credit_status` caller overrides confined to `whatIf`; non-what-if keys in `ignoredArgs` | `finance.ts#get_credit_status:944-1052` |
| V34-03 | Low | STILL OPEN (strongly disclosed) | `project_cash_flow` is payables-only despite its name | `finance.ts:873-924` |

## V34-02 — `get_lender_status` what-if shape parity (Medium, STILL OPEN)

**Evidence class:** source-verified.

Under `whatIf:true`, `get_lender_status` accepts caller `receivablesCents`, `inventoryCents`, `haircutPct`, `debtCents`, `ebitdaCents`, `maxRatio`, `day`, `filedDocuments`, `openBreaches`, `rating`, `guaranteePct` (and `tierCapCents`, `guaranteedAmountCents`, `baseRateBps`, which the closed schema rejects), then recomputes `borrowingBaseCents`, `covenantBreached`, `reviewWindowOpen`, standing band, `lineLimit` and extras (`:1096-1129`). The response object has the same fields as the recorded readout with only `whatIf` set (`:1174+`), so an agent can misread a hypothetical as live capacity. `receivablesCents`/`inventoryCents`/`haircutPct`/`debtCents`/`ebitdaCents`/`maxRatio`/`filedDocuments`/`openBreaches` are in `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:584-592`) and therefore admitted by the closed validation schema.

**Fix:** Emit `basis:'hypothetical'` and split `recorded` vs `whatIf` sub-objects, mirroring `request_credit`'s `ignoredArgs` convention.

**Positive regression:** With no what-if fields the response equals state-derived lender status. **Negative regression:** A what-if call with `openBreaches:0` must not clear a recorded covenant breach in state.

## V34-01 — `get_credit_status` overrides now gated (Low, SUBSTANTIALLY FIXED)

**Evidence class:** source-verified.

`finance.ts:950-1022` sets `whatIf = input['whatIf'] === true`. Caller rating/product/amount/document flags are applied **only** inside that branch (`:991-1007`); otherwise every such caller key is pushed to `ignoredArgs` (`:1008-1022`). The response echoes both recorded and effective flags plus `whatIf`, `recordedRating`, `denialOnRecord` and `ignoredArgs` (`:1031-1052`). `creditDecision` consumes only the effective values (`:1023-1030`). The mutating `request_credit` path (`finance-credit.ts`) never accepted caller rating/prime. Residual: the decision payload still has decision shape with a `whatIf` boolean rather than a distinct hypothetical namespace.

**Fix:** Rename the decision field `hypotheticalDecision` under `whatIf`, or add an explicit `basis:'what_if'` marker at the top of the payload.

**Positive regression:** A default `get_credit_status` call matches `request_credit` underwriting for the same farm. **Negative regression:** A what-if call with fabricated documents changes no application record and no `request_credit` outcome.

## V34-03 — Payables-only projection (Low, STILL OPEN — strongly disclosed)

**Evidence class:** source-verified.

`project_cash_flow` (`finance.ts:873-924`) computes `state.finance.cashCents - upcomingObligationItems(state, requested).totalCents` and returns `basis: CASH_FLOW_PROJECTION_BASIS`, `receivablesModeled:false`, obligations, cash on hand, shortfall and a historical ledger report. Its description explicitly states payables-only basis and that receivables/scheduled income are not modeled. Disclosure is strong; residual is the tool name only.

**Fix:** Rename the response field `projectedPayablesBalanceCents` (keep an alias) and put `receivablesModeled:false` first.

**Positive regression:** With zero obligations the projection equals cash on hand. **Negative regression:** The response always carries `receivablesModeled:false` and cannot be read as an income forecast.
